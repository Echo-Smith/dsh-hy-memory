/**
 * Settings > Memory: the three-tier memory manager.
 *
 * The view is mounted by the Host's `settings.section` slot, so it may assume
 * the settings shell around it. Shape: one header (brain mark, title, master
 * switch), the paused/sidecar banners, a workspace bar (project pill, count,
 * file search), the tier tabs and one file list with rounded memory cards. Each
 * card opens a small action menu (copy / edit / delete); the whole surface is
 * read-only while the master switch is off.
 *
 * Every list has a loading, empty and error face; the sidecar's state is
 * surfaced as a banner with a start action instead of leaving the panel blank
 * when memory is not running.
 */
import * as React from 'react'
import { api } from './api.js'
import {
  h, ui, Icon, GitHubMark, useLocaleSubscription, errorMessage, asArray, asNumber, normalizeItem,
  shortId, stateLabel, dotState, timeText, memoryTitle, copyToClipboard, dataDirPath, dataDirSize,
  formatBytes, panelStyles,
} from './ui.js'
import { formatTokens } from '../src/usage.js'

const TIERS = ['personal', 'project', 'session']
const ACTIVITY_LIMIT = 60
const ACTIVITY_INTERVAL_MS = 3000
const PAGE_SIZES = [10, 20, 50]
const DEFAULT_PAGE_SIZE = 20
const PAGED_LISTS = ['personal', 'project', 'session']

/**
 * One automatic update check per page load. The host caches the answer for 12 h,
 * and the manual 检查更新 button is the force-refresh path; this guard keeps tab
 * switches and re-mounts from asking again.
 */
let autoUpdateChecked = false
const COPY_FEEDBACK_MS = 2000
const ACTION_FEEDBACK_MS = 2500

function emptyList() {
  return { loading: true, error: '', items: [], total: 0, allTotal: 0, tags: [], fallback: false }
}

function emptyLists() {
  return { personal: emptyList(), project: emptyList(), session: emptyList() }
}

function emptyPicker() {
  return { loading: true, error: '', items: [] }
}

/** One row of `POST /api/hy-memory/projects`: the key and the label it shows. */
function normalizeProject(item) {
  const source = item !== null && typeof item === 'object' ? item : {}
  return {
    key: typeof source.key === 'string' ? source.key : String(source.key ?? ''),
    title: typeof source.title === 'string' ? source.title : '',
  }
}

/** One row of `POST /api/hy-memory/sessions`: the id the tier is keyed by. */
function normalizeSession(item) {
  const source = item !== null && typeof item === 'object' ? item : {}
  return {
    sessionId: typeof source.sessionId === 'string' ? source.sessionId : String(source.sessionId ?? ''),
  }
}

function normalizeEvent(event) {
  const source = event !== null && typeof event === 'object' ? event : {}
  return {
    at: source.at ?? null,
    kind: typeof source.kind === 'string' ? source.kind : 'error',
    tier: typeof source.tier === 'string' ? source.tier : '',
    summary: typeof source.summary === 'string' ? source.summary : '',
    detail: typeof source.detail === 'string' ? source.detail : '',
    ok: source.ok !== false,
  }
}

function kindLabel(t, kind) {
  const key = `activity.kind.${kind}`
  const value = t(key)
  return value === key ? kind : value
}

function sidecarStateLabel(t, sidecar) {
  if (sidecar?.state === 'installing' && sidecar?.venvReady === true) {
    return t('state.upgrading')
  }
  return stateLabel(t, sidecar?.state)
}

function modelFailureMessage(t, health) {
  const count = asNumber(health?.consecutive)
  const code = String(health?.lastCode || '').trim()
  const lastError = String(health?.lastError || '').trim()
  const raw = code || lastError
  const upper = `${code} ${lastError}`.toUpperCase()
  const known = [
    ['OUTPUT_TRUNCATED', 'usage.modelFailing.outputTruncated'],
    ['EMPTY_RESPONSE', 'usage.modelFailing.emptyResponse'],
    ['EMBEDDING_FAILED', 'usage.modelFailing.embeddingFailed'],
    ['JSON_PARSE_FAILED', 'usage.modelFailing.reconcileFailed'],
    ['RECONCILE_FAILED', 'usage.modelFailing.reconcileFailed'],
    ['LLM_UNAVAILABLE', 'usage.modelFailing.llmUnavailable'],
    ['LLM_ERROR', 'usage.modelFailing.llmError'],
  ]
  let text = t('usage.modelFailing', { count, code: raw })
  for (const [token, key] of known) {
    if (upper.includes(token)) {
      text = t(key, { count, code: raw })
      break
    }
  }
  if (lastError && lastError !== code) {
    const brief = lastError.length > 160 ? `${lastError.slice(0, 160)}…` : lastError
    text = `${text} ${t('usage.modelFailing.detail', { detail: brief })}`
  }
  return text
}

function tierLabel(t, tier) {
  if (!TIERS.includes(tier)) return tier
  return t(`tabs.${tier}`)
}

function activityTierLabel(t, tier) {
  if (tier !== 'personal' && tier !== 'project' && tier !== 'session') return ''
  return t(`activity.tier.${tier}`)
}

function mergeNewEvents(current, incoming) {
  if (incoming.length === 0) return current
  const seen = new Set(current.map((event) => `${String(event.at)}|${event.kind}|${event.summary}`))
  const fresh = incoming.filter((event) => !seen.has(`${String(event.at)}|${event.kind}|${event.summary}`))
  return [...fresh, ...current].slice(0, ACTIVITY_LIMIT)
}

/**
 * The write-activity disclosure.
 *
 * It owns both its data and its 3 s poll. Keeping the poll here (instead of in
 * the section) means a tick re-renders this subtree only: the tier lists, the
 * search box, an open inline editor and the section's scroll position are never
 * touched by polling, so an in-progress edit cannot be lost to a tick.
 */
function ActivityPanel(props) {
  const t = props.t
  const [events, setEvents] = React.useState([])
  const [error, setError] = React.useState('')
  const [loading, setLoading] = React.useState(true)
  const [open, setOpen] = React.useState(false)
  const [tick, setTick] = React.useState(0)
  // The poll refreshes this clock too, so relative times in this list stay live
  // without re-rendering the rest of the section.
  const [now, setNow] = React.useState(() => Date.now())
  // The engine keeps its own event log (ADD/UPDATE/DELETE with before/after).
  // It answers a different question than the plugin's activity feed: "what did
  // the engine do", not "what did the plugin decide".
  const [source, setSource] = React.useState('plugin')
  const [engineEvents, setEngineEvents] = React.useState([])
  const [engineError, setEngineError] = React.useState('')
  const [injected, setInjected] = React.useState(null)
  const [injectedLoading, setInjectedLoading] = React.useState(false)
  const [injectedError, setInjectedError] = React.useState('')

  React.useEffect(() => {
    let cancelled = false
    let timer = null
    let cursor
    const poll = async () => {
      if (cancelled) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      try {
        const data = await api.activity(cursor)
        if (cancelled) return
        cursor = typeof data?.cursor === 'string' || typeof data?.cursor === 'number' ? data.cursor : cursor
        const incoming = asArray(data?.events).map(normalizeEvent)
        setEvents((prev) => mergeNewEvents(prev, incoming))
        setError('')
        setLoading(false)
        setNow(Date.now())
      } catch (pollError) {
        if (cancelled) return
        setError(errorMessage(pollError))
        setLoading(false)
      }
    }
    void poll()
    timer = setInterval(() => { void poll() }, ACTIVITY_INTERVAL_MS)
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') void poll()
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      if (timer !== null) clearInterval(timer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [tick])

  React.useEffect(() => {
    if (source !== 'engine') return undefined
    let cancelled = false
    const load = async () => {
      try {
        const data = await api.recentActivity(30)
        if (cancelled) return
        setEngineEvents(asArray(data?.events))
        setEngineError('')
      } catch (error) {
        if (cancelled) return
        setEngineError(errorMessage(error))
      }
    }
    void load()
    return () => { cancelled = true }
  }, [source, tick])

  /** The text the host injected for one recall entry (or "not in the log"). */
  const openInjected = async (event) => {
    setInjected({ at: event.at })
    setInjectedLoading(true)
    setInjectedError('')
    try {
      const data = await api.injected(event.at)
      setInjected((prev) => (prev !== null && prev.at === event.at
        ? { ...prev, result: data !== null && typeof data === 'object' ? data : { found: false } }
        : prev))
    } catch (injectedFailure) {
      setInjectedError(errorMessage(injectedFailure))
    } finally {
      setInjectedLoading(false)
    }
  }

  const closeInjected = () => {
    setInjected(null)
    setInjectedError('')
  }

  const renderInjectedModal = () => {
    const result = injected?.result ?? null
    const found = result !== null && result.found === true
    let body
    if (injectedLoading) {
      body = h('p', { className: 'hm-muted', role: 'status' }, t('common.loading'))
    } else if (injectedError !== '') {
      body = h('p', { className: 'hm-error', role: 'alert' }, t('why.failed', { message: injectedError }))
    } else if (!found) {
      body = h('p', { className: 'hm-muted' }, t('injected.missing'))
    } else {
      const sourceKey = `why.source.${String(result.source ?? '')}`
      const sourceText = t(sourceKey)
      body = h(React.Fragment, null,
        h('div', { className: 'hm-field' },
          h('span', { className: 'hm-fieldLabel' }, t('why.query')),
          h('span', { className: 'hm-fieldValue hm-mono' }, String(result.query ?? ''))),
        h('div', { className: 'hm-field' },
          h('span', { className: 'hm-fieldLabel' }, t('why.source')),
          h('span', { className: 'hm-fieldValue' }, sourceText === sourceKey ? String(result.source ?? '') : sourceText)),
        h('pre', { className: 'hm-pre hm-injectedText' }, String(result.text ?? '')))
    }
    return h(ui.Modal, {
      open: injected !== null,
      onClose: closeInjected,
      title: t('injected.title'),
      closeLabel: t('common.close'),
      footer: h('div', { className: 'hm-row' },
        h(ui.Button, {
          size: 'sm', variant: 'ghost', 'data-modal-autofocus': '',
          onClick: closeInjected,
        }, t('common.close'))),
    }, body)
  }

  const rows = events.map((event, index) => {
    const key = `${String(event.at)}|${event.kind}|${index}`
    const content = [
      h(ui.StateDot, {
        key: 'dot',
        state: event.ok ? dotState(event.kind === 'error' ? 'error' : 'done') : 'error',
      }),
      h('span', { key: 'body', className: 'hm-activityBody' },
        h('span', { className: 'hm-activitySummary' },
          h(ui.Tag, { tone: event.kind === 'error' || !event.ok ? 'danger' : 'outline' }, kindLabel(t, event.kind)),
          ' ',
          event.tier !== '' ? h(ui.Tag, { tone: 'quiet' }, activityTierLabel(t, event.tier)) : null,
          ' ',
          event.summary),
        event.detail !== '' ? h('span', { className: 'hm-activityDetail' }, event.detail) : null),
      h('span', { key: 'time', className: 'hm-activityTime' }, timeText(t, event.at, now)),
    ]
    // Recall entries open the text the host injected for that turn.
    if (event.kind === 'recall') {
      return h('button', {
        key,
        type: 'button',
        className: 'hm-activityRow hm-activityRowButton',
        'aria-label': t('injected.open'),
        onClick: () => { void openInjected(event) },
      }, content)
    }
    return h('div', { key, className: 'hm-activityRow' }, content)
  })

  // Engine events reuse the activity row layout so the two views read the same.
  const engineRows = engineEvents.map((event, index) => {
    const kind = String(event?.event ?? event?.kind ?? 'event')
    const at = Number(event?.at ?? event?.timestamp ?? 0) || 0
    const after = String(event?.new_memory ?? event?.after ?? '')
    const before = String(event?.old_memory ?? event?.before ?? '')
    return h('div', { key: `${kind}-${index}`, className: 'hm-activityRow' },
      h(ui.StateDot, { state: dotState(kind === 'DELETE' ? 'error' : 'done') }),
      h('span', { className: 'hm-activityBody' },
        h('span', { className: 'hm-activitySummary' },
          h(ui.Tag, { tone: kind === 'DELETE' ? 'danger' : 'outline' }, kind),
          ' ',
          after.slice(0, 90) || before.slice(0, 90))),
      at > 0 ? h('span', { className: 'hm-activityTime' }, timeText(t, at, now)) : null)
  })

  const renderSourceSwitch = () => h('div', { className: 'hm-activitySources' },
    h(ui.Button, {
      size: 'sm',
      variant: source === 'plugin' ? 'outline' : 'ghost',
      onClick: () => setSource('plugin'),
    }, t('activity.sourcePlugin')),
    h(ui.Button, {
      size: 'sm',
      variant: source === 'engine' ? 'outline' : 'ghost',
      onClick: () => setSource('engine'),
    }, t('activity.sourceEngine')))

  if (source === 'engine') {
    const engineBody = engineError !== ''
      ? h('div', { className: 'hm-empty', role: 'alert' }, h('p', { className: 'hm-error' }, engineError))
      : engineRows.length === 0
        ? h('div', { className: 'hm-empty' }, t('activity.empty'))
        : h('div', { className: 'hm-activity' }, engineRows)
    return h(React.Fragment, null, renderSourceSwitch(), engineBody)
  }

  let body
  if (loading) {
    body = h('div', { className: 'hm-state' }, h(ui.StateDot, { state: 'ongoing' }), t('common.loading'))
  } else if (error !== '') {
    body = h('div', { className: 'hm-empty', role: 'alert' },
      h('p', { className: 'hm-error' }, t('activity.error', { message: error })),
      h('div', { className: 'hm-row' },
        h(ui.Button, { size: 'sm', variant: 'outline', onClick: () => { setTick((value) => value + 1) } }, t('common.retry'))))
  } else if (rows.length === 0) {
    body = h('div', { className: 'hm-empty' }, t('activity.empty'))
  } else {
    body = h('div', { className: 'hm-activity' }, rows)
  }
  return h(React.Fragment, null,
    h(ui.DisclosureRow, {
      icon: h(ui.StateDot, { state: error !== '' ? 'error' : events.length > 0 ? 'done' : 'idle' }),
      title: events.length > 0 ? `${t('activity.title')} (${events.length})` : t('activity.title'),
      open,
      expandable: true,
      onToggle: () => { setOpen((value) => !value) },
      headerAccessory: h('span', { className: 'hm-meta' }, t('activity.hint')),
    }, body),
    renderInjectedModal())
}

/** `error.code` values the MemHub routes use for a user-facing explanation. */
const MEMHUB_ERROR_KEYS = Object.freeze({
  memhub_locked: 'memhub.error.memhub_locked',
  embedding_mismatch: 'memhub.error.embedding_mismatch',
  not_found: 'memhub.error.not_found',
  // The host's import/pull routes use these codes for the same two situations.
  import_missing: 'memhub.error.import_missing',
  memhub_not_detected: 'memhub.error.memhub_not_detected',
})

function isAbsolutePath(value) {
  if (typeof value !== 'string' || value === '') return false
  return value.startsWith('/') || /^[A-Za-z]:[\\/]/.test(value)
}

/** A known MemHub failure gets its own sentence; anything else keeps the host message. */
function memhubErrorText(t, error) {
  const code = typeof error?.code === 'string' ? error.code : ''
  const key = MEMHUB_ERROR_KEYS[code]
  if (key !== undefined) {
    const text = t(key)
    if (typeof text === 'string' && text !== key) return text
  }
  return t('memhub.error.generic', { message: errorMessage(error) })
}

/**
 * The MemHub link card.
 *
 * MemHub is a separate product: this card reads its detection state from the
 * status payload, exports our store to JSON, and imports (or pulls) MemHub's
 * memories into the personal tier. Nothing here writes into MemHub's directory.
 */
function MemhubCard(props) {
  const t = props.t
  const memhub = props.memhub ?? null
  const onImported = props.onImported
  const [busy, setBusy] = React.useState('')
  const [result, setResult] = React.useState(null)
  const [importOpen, setImportOpen] = React.useState(false)
  const [importPath, setImportPath] = React.useState('')
  const [pathError, setPathError] = React.useState(false)
  const [detailsOpen, setDetailsOpen] = React.useState(false)

  const detected = memhub !== null && memhub.detected === true
  const detectedPath = typeof memhub?.path === 'string' ? memhub.path : ''
  const detectedSize = formatBytes(memhub?.sizeBytes)

  // While status is still unknown, say nothing rather than claim "not installed".
  if (memhub === null) return null

  // MemHub is not installed: a dashed card with one short line and no controls.
  if (detected !== true) {
    return h('section', { className: 'hm-card hm-cardMissing' },
      h('div', { className: 'hm-cardHead' },
        h('h2', { className: 'hm-h2' }, t('memhub.title'))),
      h('p', { className: 'hm-muted' }, t('memhub.missing')))
  }

  const run = async (kind) => {
    if (busy !== '') return
    if (kind === 'import') {
      const target = importPath.trim()
      if (isAbsolutePath(target) === false) {
        setPathError(true)
        return
      }
      setPathError(false)
      setBusy(kind)
      setResult(null)
      try {
        const data = await api.memhubImport(target)
        setResult({ kind, data: data ?? {} })
        setImportOpen(false)
        setImportPath('')
        if (typeof onImported === 'function') onImported()
      } catch (error) {
        setResult({ kind, error })
      } finally {
        setBusy('')
      }
      return
    }
    setBusy(kind)
    setResult(null)
    try {
      const data = kind === 'export' ? await api.memhubExport() : await api.memhubPull()
      setResult({ kind, data: data ?? {} })
      if (kind === 'pull' && typeof onImported === 'function') onImported()
    } catch (error) {
      setResult({ kind, error })
    } finally {
      setBusy('')
    }
  }

  const renderResult = () => {
    if (result === null) return null
    if (result.error !== undefined) {
      return h('p', { className: 'hm-error', role: 'alert' }, memhubErrorText(t, result.error))
    }
    const data = result.data ?? {}
    if (result.kind === 'export') {
      const bytes = formatBytes(data.bytes)
      return h('div', { className: 'hm-memhubResult' },
        h('p', { className: 'hm-muted', role: 'status' }, t('memhub.result.export', {
          count: asNumber(data.count),
          path: typeof data.path === 'string' ? data.path : '',
        })),
        bytes !== '' ? h('span', { className: 'hm-meta' }, bytes) : null)
    }
    return h('div', { className: 'hm-memhubResult' },
      h('p', { className: 'hm-muted', role: 'status' }, t(
        result.kind === 'pull' ? 'memhub.result.pull' : 'memhub.result.import',
        {
          imported: asNumber(data.imported),
          skipped: asNumber(data.skipped),
          failed: asNumber(data.failed),
        },
      )),
      typeof data.path === 'string' && data.path !== ''
        ? h('span', { className: 'hm-meta hm-mono' }, t('memhub.result.path', { path: data.path }))
        : null)
  }

  const actionButton = (kind, label, busyLabel, onClick, variant) => h(ui.Button, {
    key: kind,
    size: 'sm',
    variant,
    disabled: busy !== '',
    onClick,
  }, busy === kind ? busyLabel : label)

  const actions = h('div', { className: 'hm-memhubActions' },
    actionButton('export', t('memhub.export'), t('memhub.exporting'), () => { void run('export') }, 'outline'),
    actionButton('pull', t('memhub.pull'), t('memhub.pulling'), () => { void run('pull') }, 'outline'),
    h(ui.Button, {
      key: 'import',
      size: 'sm',
      variant: importOpen ? 'ghost' : 'outline',
      disabled: busy !== '',
      onClick: () => {
        setPathError(false)
        setImportOpen((value) => !value)
      },
    }, t('memhub.import')))

  const importForm = importOpen
    ? h('div', { className: 'hm-memhubImport' },
      h('div', { className: 'hm-memhubImportField' },
        h('span', { className: 'hm-fieldLabel' }, t('memhub.importPath')),
        h(ui.Input, {
          type: 'text',
          value: importPath,
          placeholder: t('memhub.importPathPlaceholder'),
          'aria-label': t('memhub.importPath'),
          onChange: (event) => {
            setImportPath(event.target.value)
            setPathError(false)
          },
        })),
      h(ui.Button, {
        size: 'sm',
        variant: 'primary',
        disabled: busy !== '',
        onClick: () => { void run('import') },
      }, busy === 'import' ? t('memhub.importing') : t('memhub.importConfirm')),
      h(ui.Button, {
        size: 'sm',
        variant: 'ghost',
        onClick: () => {
          setImportOpen(false)
          setPathError(false)
        },
      }, t('memhub.importCancel')))
    : null

  // Status and the three controls stay visible; the store path, its size and
  // the explanatory prose are one disclosure away.
  const fields = [
    h('div', { key: 'state', className: 'hm-field' },
      h('span', { className: 'hm-fieldLabel' }, t('memhub.state')),
      h('span', { className: 'hm-fieldValue' },
        h(ui.StateDot, { state: 'done' }),
        t('memhub.detected'))),
  ]
  const details = []
  if (detectedPath !== '') {
    details.push(h('div', { key: 'path', className: 'hm-field' },
      h('span', { className: 'hm-fieldLabel' }, t('memhub.path')),
      h('span', { className: 'hm-fieldValue hm-mono' }, detectedPath)))
  }
  if (detectedSize !== '' && asNumber(memhub?.sizeBytes) > 0) {
    details.push(h('div', { key: 'size', className: 'hm-field' },
      h('span', { className: 'hm-fieldLabel' }, t('memhub.size')),
      h('span', { className: 'hm-fieldValue' }, detectedSize)))
  }

  return h('section', { className: 'hm-card' },
    h('div', { className: 'hm-cardHead' },
      h('h2', { className: 'hm-h2' }, t('memhub.title')),
      h(ui.Button, {
        size: 'sm',
        variant: 'ghost',
        onClick: () => { setDetailsOpen((value) => !value) },
      }, detailsOpen ? t('common.hideDetails') : t('common.details'))),
    memhub?.pairing?.paired === true
      ? h('p', { className: 'hm-muted' }, memhub?.pairing?.brokerRunning === true ? t('memhub.pairedBroker') : t('memhub.paired'))
      : null,
    h('dl', { className: 'hm-grid' }, fields),
    actions,
    importForm,
    pathError ? h('p', { className: 'hm-error', role: 'alert' }, t('memhub.pathRequired')) : null,
    renderResult(),
    detailsOpen
      ? h(React.Fragment, null,
        h('p', { className: 'hm-muted' }, t('memhub.explain')),
        details.length > 0 ? h('dl', { className: 'hm-grid' }, details) : null)
      : null)
}

/** Guard keyboard shortcuts so Chinese/CJK IME candidate confirmation never misfires. */
function isImeComposing(event) {
  return event?.isComposing === true || event?.nativeEvent?.isComposing === true || event?.keyCode === 229
}

const UNDO_DELETE_MS = 5000

/** Close an open popover on Escape; the guard keeps unit tests without a DOM safe. */
function useEscapeToClose(open, close) {
  React.useEffect(() => {
    if (open !== true) return undefined
    if (typeof document === 'undefined') return undefined
    const onKeyDown = (event) => {
      if (isImeComposing(event)) return
      if (event.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown) }
  }, [open, close])
}

/**
 * A pill that opens the one popover card used by both pickers (workspaces and
 * sessions): a title line, one row per item with a trailing check on the
 * selected one, and nothing else.
 */
function PickerPill(props) {
  const [open, setOpen] = React.useState(false)
  const close = React.useCallback(() => { setOpen(false) }, [])
  useEscapeToClose(open, close)

  const rows = props.items.map((item) => {
    const selected = item.key === props.selected
    return h('button', {
      key: item.key,
      type: 'button',
      role: 'menuitemradio',
      'aria-checked': selected ? 'true' : 'false',
      className: 'hm-menuItem',
      onClick: () => {
        setOpen(false)
        props.onSelect(item.key)
      },
    },
    h('span', { className: 'hm-menuItemIcon' }, h(Icon, { name: props.icon, size: 15 })),
    h('span', {
      className: item.wrap ? 'hm-menuItemLabel hm-menuItemLabelWrap' : 'hm-menuItemLabel',
      title: item.title,
    }, item.title),
    selected ? h('span', { className: 'hm-menuItemCheck' }, h(Icon, { name: 'check', size: 14 })) : null)
  })

  const pillClass = props.fixedScroll === true ? 'hm-pill hm-pillFixed' : 'hm-pill'
  const labelClass = props.fixedScroll === true ? 'hm-pillLabel hm-pillLabelScroll' : 'hm-pillLabel'
  const pickerClass = props.align === 'right' ? 'hm-picker hm-pickerRight' : 'hm-picker'
  const onLabelWheel = props.fixedScroll === true
    ? (event) => {
      const el = event.currentTarget
      if (el && el.scrollWidth > el.clientWidth && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        el.scrollLeft += event.deltaY
      }
    }
    : undefined

  return h('div', { className: pickerClass },
    h('button', {
      type: 'button',
      className: pillClass,
      'aria-haspopup': 'menu',
      'aria-expanded': open ? 'true' : 'false',
      'aria-label': props.ariaLabel,
      title: props.label,
      onClick: () => { setOpen((value) => !value) },
    },
    h('span', { className: 'hm-pillIcon' }, h(Icon, { name: props.icon, size: 15 })),
    h('span', { className: labelClass, onWheel: onLabelWheel }, props.label),
    h('span', { className: 'hm-pillChevron' }, h(Icon, { name: 'chevronDown', size: 14 }))),
    open
      ? h('div', { className: 'hm-menuCard', role: 'menu', 'aria-label': props.title },
        h('div', { className: 'hm-menuTitle' }, props.title),
        rows.length > 0 ? rows : h('div', { className: 'hm-menuEmpty' }, props.emptyText))
      : null)
}

function personalLayerLabel(t, layer) {
  if (!layer || layer === 'l2_fact') return ''
  const key = `personal.layer.${layer}`
  const label = t(key)
  return label === key ? layer : label
}

/**
 * Scheme A personal memory card: direct 3-line readable preview (no fake file
 * icon), clickable tag pills, non-default layer badge, front-row "why recalled"
 * chip, relative timestamp, and a compact top-right action menu.
 */
function PersonalCard(props) {
  const t = props.t
  const item = props.item
  const [open, setOpen] = React.useState(false)
  const close = React.useCallback(() => { setOpen(false) }, [])
  useEscapeToClose(open, close)

  const expanded = props.expanded === true
  const bodyText = item.content !== '' ? item.content : t('row.noContent')
  const tags = asArray(item.tags).slice(0, 4)
  const layerBadge = personalLayerLabel(t, item.layer)
  const activeTag = typeof props.activeTag === 'string' ? props.activeTag.toLowerCase() : ''

  return h('li', { className: `hm-pCard${expanded ? ' hm-pCard-open' : ''}` },
    h('div', { className: 'hm-pCardHead' },
      h('div', {
        className: 'hm-pCardMain',
        role: 'button',
        tabIndex: 0,
        'aria-expanded': expanded ? 'true' : 'false',
        'aria-label': t('row.expand'),
        onClick: () => { if (typeof props.onToggle === 'function') props.onToggle() },
        onKeyDown: (event) => {
          if (isImeComposing(event)) return
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          if (typeof props.onToggle === 'function') props.onToggle()
        },
      },
      h('p', { className: `hm-pCardText${expanded ? '' : ' hm-pCardText-clamp'}` }, bodyText)),
      h('div', { className: 'hm-fileActions' },
        h('button', {
          type: 'button',
          className: 'hm-fileAction',
          'aria-label': t('row.actions'),
          'aria-haspopup': 'menu',
          'aria-expanded': open ? 'true' : 'false',
          onClick: () => { setOpen((value) => !value) },
        }, h(Icon, { name: 'chevronDown', size: 16 })),
        open
          ? h('div', { className: 'hm-menuCard', role: 'menu' },
            props.actions.map((action) => h('button', {
              key: action.key,
              type: 'button',
              role: 'menuitem',
              className: `hm-actionItem${action.danger === true ? ' hm-actionItem-danger' : ''}`,
              onClick: () => {
                setOpen(false)
                action.onSelect()
              },
            }, action.label)))
          : null)),
    h('div', { className: 'hm-pCardFoot' },
      h('div', { className: 'hm-pCardTags' },
        tags.map((tag) => h('button', {
          key: tag,
          type: 'button',
          className: 'hm-pTag',
          'data-active': activeTag === tag.toLowerCase() ? 'true' : 'false',
          onClick: () => { if (typeof props.onSelectTag === 'function') props.onSelectTag(tag) },
        }, tag)),
        layerBadge !== '' ? h('span', { className: 'hm-pLayerTag' }, layerBadge) : null,
        props.explained === true
          ? h('button', {
            type: 'button',
            className: 'hm-whyChip',
            title: t('personal.recalledWhy'),
            onClick: () => { if (typeof props.onWhy === 'function') props.onWhy() },
          }, t('personal.recalledBadge'))
          : null),
      h('div', { className: 'hm-pCardMeta' },
        props.date !== '' ? h('span', null, props.date) : null,
        props.status !== '' ? h('span', { className: 'hm-fileStatus', role: 'status' }, props.status) : null)))
}

/** The settings section body. Stable module-level component: never recreate the type. */
export function SettingsSection(props) {
  const t = typeof props.t === 'function' ? props.t : typeof props.translate === 'function' ? props.translate : (key) => key
  useLocaleSubscription(props)

  const [tab, setTab] = React.useState('personal')
  const [workspaceView, setWorkspaceView] = React.useState('project')
  const [bridgeTab, setBridgeTab] = React.useState('bridge')
  const [personalTag, setPersonalTag] = React.useState('')
  const [personalRecalledOnly, setPersonalRecalledOnly] = React.useState(false)
  const [profileExpanded, setProfileExpanded] = React.useState(false)
  const [addOpen, setAddOpen] = React.useState(false)
  const [addDraft, setAddDraft] = React.useState('')
  const [addBusy, setAddBusy] = React.useState(false)
  const [addError, setAddError] = React.useState('')
  const [addSuccess, setAddSuccess] = React.useState(false)
  const addSuccessTimer = React.useRef(null)
  const [status, setStatus] = React.useState(null)
  const [statusLoading, setStatusLoading] = React.useState(true)
  const [statusError, setStatusError] = React.useState('')
  const [starting, setStarting] = React.useState(false)
  const [startError, setStartError] = React.useState('')
  const [query, setQuery] = React.useState('')
  const [searchQuery, setSearchQuery] = React.useState('')
  const [lists, setLists] = React.useState(emptyLists)
  const [refreshTick, setRefreshTick] = React.useState(0)
  // Every list carries its own page window: changing one never moves another.
  const [paging, setPaging] = React.useState(() => ({
    personal: { page: 1, size: DEFAULT_PAGE_SIZE },
    project: { page: 1, size: DEFAULT_PAGE_SIZE },
    session: { page: 1, size: DEFAULT_PAGE_SIZE },
  }))
  const [editing, setEditing] = React.useState(null)
  // One expanded row at a time: opening another closes the previous one.
  const [expandedRow, setExpandedRow] = React.useState(null)
  const [savingId, setSavingId] = React.useState('')
  const [savedId, setSavedId] = React.useState('')
  const [rowError, setRowError] = React.useState(null)
  const [deleteTarget, setDeleteTarget] = React.useState(null)
  const [pendingDelete, setPendingDelete] = React.useState(null)
  const pendingDeleteRef = React.useRef(null)
  const [undoError, setUndoError] = React.useState('')
  const searchInputRef = React.useRef(null)
  const [forgetTarget, setForgetTarget] = React.useState(null)
  const [forgetting, setForgetting] = React.useState(false)
  const [forgetError, setForgetError] = React.useState('')
  const [dupeBusy, setDupeBusy] = React.useState('')
  const [dupeScan, setDupeScan] = React.useState(null)
  const [dupeNotice, setDupeNotice] = React.useState(false)
  const dupeNoticeTimer = React.useRef(null)
  const [dupeOpen, setDupeOpen] = React.useState(false)
  const [dupeDone, setDupeDone] = React.useState(null)
  const [dupeError, setDupeError] = React.useState('')
  const [permissions, setPermissions] = React.useState(null)
  const [captureBusy, setCaptureBusy] = React.useState(false)
  const [captureSaved, setCaptureSaved] = React.useState(false)
  const [captureError, setCaptureError] = React.useState('')
  const captureSavedTimer = React.useRef(null)
  const [purgeOpen, setPurgeOpen] = React.useState(false)
  // Erasing is stronger than purging: it removes the venv and every file the
  // plugin wrote, so it needs its own confirmation and its size on screen.
  const [eraseOpen, setEraseOpen] = React.useState(false)
  const [eraseText, setEraseText] = React.useState('')
  const [eraseBusy, setEraseBusy] = React.useState(false)
  const [eraseUsage, setEraseUsage] = React.useState(null)
  const [eraseError, setEraseError] = React.useState('')
  // SDK-native lossless snapshot backup/restore (preserves ids, layers and vectors).
  const [snapshotBusy, setSnapshotBusy] = React.useState('')
  const [snapshotSaved, setSnapshotSaved] = React.useState(false)
  const [snapshotNotice, setSnapshotNotice] = React.useState('')
  const [snapshotExportedPath, setSnapshotExportedPath] = React.useState('')
  const [snapshotPathCopied, setSnapshotPathCopied] = React.useState(false)
  const [snapshotError, setSnapshotError] = React.useState('')
  const [snapshotOpen, setSnapshotOpen] = React.useState(false)
  const [snapshotPath, setSnapshotPath] = React.useState('')
  const [snapshotMerge, setSnapshotMerge] = React.useState(false)
  const [snapshotItems, setSnapshotItems] = React.useState([])
  const [snapshotDir, setSnapshotDir] = React.useState('')
  const [snapshotLoading, setSnapshotLoading] = React.useState(false)
  const [snapshotRowCopied, setSnapshotRowCopied] = React.useState('')
  const [dataDirCopied, setDataDirCopied] = React.useState(false)
  const [selectedRecallDay, setSelectedRecallDay] = React.useState('')
  const [selectedWriteDay, setSelectedWriteDay] = React.useState('')
  const snapshotCopyTimer = React.useRef(null)
  const snapshotSavedTimer = React.useRef(null)
  const snapshotRowCopyTimer = React.useRef(null)
  const dataDirCopyTimer = React.useRef(null)
  // Session narratives, read from the engine rather than kept separately.
  const [narratives, setNarratives] = React.useState({ items: [], error: '' })
  const [profileState, setProfileState] = React.useState({ data: null, error: '' })
  const [purgeText, setPurgeText] = React.useState('')
  const [purgeBusy, setPurgeBusy] = React.useState('')
  const [purgeDone, setPurgeDone] = React.useState(null)
  const [purgeError, setPurgeError] = React.useState('')
  const [explainedIds, setExplainedIds] = React.useState(() => new Set())
  const [why, setWhy] = React.useState(null)
  const [whyLoading, setWhyLoading] = React.useState(false)
  const [whyError, setWhyError] = React.useState('')
  const [deleting, setDeleting] = React.useState(false)
  const [deleteError, setDeleteError] = React.useState('')
  const [diagOpen, setDiagOpen] = React.useState(false)
  const [diagRawOpen, setDiagRawOpen] = React.useState(false)
  const [diagCopied, setDiagCopied] = React.useState(false)
  const diagCopyTimer = React.useRef(null)
  const [engine, setEngine] = React.useState(null)
  const [engineBaseline, setEngineBaseline] = React.useState(null)
  const [engineAdvancedOpen, setEngineAdvancedOpen] = React.useState(false)
  const [engineBusy, setEngineBusy] = React.useState(false)
  const [engineError, setEngineError] = React.useState('')
  const [engineSaved, setEngineSaved] = React.useState(false)
  const engineSavedTimer = React.useRef(null)
  // Collapsed like the diagnostics card: the panel stays compact until asked.
  const [engineOpen, setEngineOpen] = React.useState(false)
  const [projects, setProjects] = React.useState(emptyPicker)
  const [projectChoice, setProjectChoice] = React.useState(null)
  const [sessions, setSessions] = React.useState(emptyPicker)
  const [sessionChoice, setSessionChoice] = React.useState(null)
  const [checking, setChecking] = React.useState(false)
  const [updateResult, setUpdateResult] = React.useState(null)
  const [autoUpdate, setAutoUpdate] = React.useState(null)
  const [masterBusy, setMasterBusy] = React.useState(false)
  // Installing writes into the profile, so it is a separate, explicit action from
  // checking, and it never restarts DSH on its own.
  const [installing, setInstalling] = React.useState(false)
  const [installResult, setInstallResult] = React.useState(null)
  const [masterError, setMasterError] = React.useState('')
  const [backendBusy, setBackendBusy] = React.useState(false)
  const [backendSavedMode, setBackendSavedMode] = React.useState('')
  const [backendError, setBackendError] = React.useState('')
  const [rechecking, setRechecking] = React.useState(false)
  const [recheckDone, setRecheckDone] = React.useState(false)
  const [recheckNotice, setRecheckNotice] = React.useState(null)
  const [manualRefreshing, setManualRefreshing] = React.useState(false)
  const [refreshDone, setRefreshDone] = React.useState(false)
  const [bridgeCleanupOpen, setBridgeCleanupOpen] = React.useState(false)
  const backendSavedTimer = React.useRef(null)
  const recheckDoneTimer = React.useRef(null)
  const refreshDoneTimer = React.useRef(null)
  const [copiedId, setCopiedId] = React.useState('')
  const [copyFailedId, setCopyFailedId] = React.useState('')
  const savedTimer = React.useRef(null)
  const copyTimer = React.useRef(null)
  const now = Date.now()

  const refresh = React.useCallback(() => { setRefreshTick((value) => value + 1) }, [])

  const triggerManualRefresh = React.useCallback(async () => {
    if (manualRefreshing) return
    setManualRefreshing(true)
    setRefreshDone(false)
    if (refreshDoneTimer.current !== null) {
      clearTimeout(refreshDoneTimer.current)
      refreshDoneTimer.current = null
    }
    try {
      const data = await api.readStatus()
      if (data) setStatus(data)
      setStatusError('')
      setRefreshTick((value) => value + 1)
      setRefreshDone(true)
      refreshDoneTimer.current = setTimeout(() => {
        refreshDoneTimer.current = null
        setRefreshDone(false)
      }, 1800)
    } catch {
      setRefreshTick((value) => value + 1)
    } finally {
      setManualRefreshing(false)
    }
  }, [manualRefreshing])

  const patchEngine = (patch) => {
    if (engineSaved) {
      setEngineSaved(false)
      if (engineSavedTimer.current !== null) {
        clearTimeout(engineSavedTimer.current)
        engineSavedTimer.current = null
      }
    }
    setEngine((prev) => (prev === null ? prev : { ...prev, ...patch }))
  }

  // Seed the engine form from the host once: later polls must not overwrite what
  // the user is typing.
  React.useEffect(() => {
    if (engine !== null) return
    const model = status?.model
    if (!model) return
    const emb = status?.embedding ?? {}
    const embMode = emb.mode === 'remote' ? 'remote' : 'local'
    const seeded = {
      provider: model.provider ?? '',
      model: model.model ?? '',
      maxTokens: model.maxTokens ?? 4096,
      outputTokenParameter: model.outputTokenParameter === 'max_completion_tokens' ? 'max_completion_tokens' : 'max_tokens',
      timeoutMs: model.timeoutMs ?? 180000,
      halfLifeDays: status?.recall?.halfLifeDays ?? 30,
      concurrency: status?.captureSettings?.concurrency ?? 2,
      maxPerDrain: status?.captureSettings?.maxPerDrain ?? 8,
      maxAttempts: status?.captureSettings?.maxAttempts ?? 20,
      disableReasoning: model.disableReasoning !== false,
      embeddingMode: embMode,
      embeddingBaseURL: typeof emb.baseURL === 'string' ? emb.baseURL : '',
      embeddingModel: typeof emb.model === 'string' ? emb.model : '',
      embeddingDims: Number(emb.dims) > 0 ? Number(emb.dims) : (embMode === 'remote' ? 1536 : 384),
      embeddingApiKey: '',
      embeddingHasApiKey: emb.hasApiKey === true,
    }
    setEngine(seeded)
    setEngineBaseline(seeded)
  }, [engine, status])

  const saveEngine = async () => {
    if (engine === null || engineBusy) return
    const embMode = engine.embeddingMode === 'remote' ? 'remote' : 'local'
    const embBaseURL = String(engine.embeddingBaseURL ?? '').trim()
    const embModel = String(engine.embeddingModel ?? '').trim()
    const embApiKey = String(engine.embeddingApiKey ?? '').trim()
    const embDims = Math.max(64, Math.min(8192, Math.trunc(Number(engine.embeddingDims) || 1536)))
    if (embMode === 'remote' && (embBaseURL === '' || embModel === '')) {
      setEngineError(t('engine.embeddingRequired'))
      return
    }
    setEngineBusy(true)
    setEngineError('')
    setEngineSaved(false)
    try {
      const embeddingPatch = embMode === 'remote'
        ? {
          mode: 'remote',
          baseURL: embBaseURL,
          model: embModel,
          dims: embDims,
          ...(embApiKey !== '' ? { apiKey: embApiKey } : {}),
        }
        : { mode: 'local' }
      await api.setSettings({
        llm: {
          source: 'dsh',
          provider: engine.provider,
          model: engine.model,
          maxTokens: Number(engine.maxTokens) || 4096,
          outputTokenParameter: engine.outputTokenParameter === 'max_completion_tokens' ? 'max_completion_tokens' : 'max_tokens',
          timeoutMs: Number(engine.timeoutMs) || 180000,
          disableReasoning: engine.disableReasoning !== false,
        },
        embedding: embeddingPatch,
        recall: { halfLifeDays: Number(engine.halfLifeDays) || 30 },
        capture: {
          concurrency: Number(engine.concurrency) || 1,
          maxPerDrain: Number(engine.maxPerDrain) || 8,
          maxAttempts: Number(engine.maxAttempts) || 20,
        },
      })
      const nextBaseline = {
        ...engine,
        embeddingBaseURL: embBaseURL,
        embeddingModel: embModel,
        embeddingDims: embDims,
        embeddingApiKey: '',
        embeddingHasApiKey: embApiKey !== '' ? true : engine.embeddingHasApiKey,
      }
      if (embApiKey !== '') {
        setEngine((prev) => (prev === null ? prev : { ...prev, embeddingApiKey: '', embeddingHasApiKey: true }))
      }
      setEngineBaseline(nextBaseline)
      setEngineSaved(true)
      if (engineSavedTimer.current !== null) clearTimeout(engineSavedTimer.current)
      engineSavedTimer.current = setTimeout(() => {
        engineSavedTimer.current = null
        setEngineSaved(false)
      }, ACTION_FEEDBACK_MS)
      refresh()
    } catch (error) {
      setEngineError(String(error?.message ?? error))
    } finally {
      setEngineBusy(false)
    }
  }

  React.useEffect(() => () => {
    if (dupeNoticeTimer.current !== null) clearTimeout(dupeNoticeTimer.current)
    if (savedTimer.current !== null) clearTimeout(savedTimer.current)
    if (copyTimer.current !== null) clearTimeout(copyTimer.current)
    if (snapshotCopyTimer.current !== null) clearTimeout(snapshotCopyTimer.current)
    if (snapshotSavedTimer.current !== null) clearTimeout(snapshotSavedTimer.current)
    if (engineSavedTimer.current !== null) clearTimeout(engineSavedTimer.current)
    if (backendSavedTimer.current !== null) clearTimeout(backendSavedTimer.current)
    if (recheckDoneTimer.current !== null) clearTimeout(recheckDoneTimer.current)
    if (refreshDoneTimer.current !== null) clearTimeout(refreshDoneTimer.current)
    if (captureSavedTimer.current !== null) clearTimeout(captureSavedTimer.current)
    if (addSuccessTimer.current !== null) clearTimeout(addSuccessTimer.current)
    if (diagCopyTimer.current !== null) clearTimeout(diagCopyTimer.current)
    if (snapshotRowCopyTimer.current !== null) clearTimeout(snapshotRowCopyTimer.current)
    if (dataDirCopyTimer.current !== null) clearTimeout(dataDirCopyTimer.current)
    const pending = pendingDeleteRef.current
    if (pending !== null) {
      pendingDeleteRef.current = null
      if (pending.timer !== null) clearTimeout(pending.timer)
      void api.delete({ tier: pending.tier, id: pending.id }).catch(() => {})
    }
  }, [])

  React.useEffect(() => {
    let cancelled = false
    setStatusLoading(true)
    setStatusError('')
    const read = refreshTick === 0 ? api.loadStatus() : api.readStatus()
    read.then((data) => {
      if (cancelled) return
      setStatus(data ?? null)
      setStatusLoading(false)
    }).catch((error) => {
      if (cancelled) return
      setStatusError(errorMessage(error))
      setStatusLoading(false)
    })
    return () => { cancelled = true }
  }, [refreshTick])

  // Usage counters move while the panel is open, so the status is re-read on a
  // slow tick. Only the status is polled; the lists keep their own refresh.
  React.useEffect(() => {
    const timer = setInterval(() => {
      api.readStatus().then((data) => { if (data) setStatus(data) }).catch(() => {})
    }, 15_000)
    return () => clearInterval(timer)
  }, [])

  const statusProjectKey = typeof status?.project?.key === 'string' ? status.project.key : ''
  const statusProjectTitle = typeof status?.project?.title === 'string' ? status.project.title : ''
  const currentSessionId = typeof status?.session?.id === 'string' ? status.session.id : ''
  const projectKey = typeof projectChoice === 'string' && projectChoice !== '' ? projectChoice : statusProjectKey
  // '' means every session of the workspace; any other value filters the list.
  const sessionFilter = typeof sessionChoice === 'string' ? sessionChoice : ''
  const masterOff = status?.enabled === false
  const backend = status?.backend ?? null
  const bridgeMode = backend?.active === 'memhub'

  const changeBackendMode = async (mode) => {
    if (backendBusy) return
    setBackendBusy(true)
    setBackendError('')
    setBackendSavedMode('')
    setRecheckNotice(null)
    if (backendSavedTimer.current !== null) {
      clearTimeout(backendSavedTimer.current)
      backendSavedTimer.current = null
    }
    try {
      await api.setSettings({ backend: { mode } })
      setBackendSavedMode(mode)
      backendSavedTimer.current = setTimeout(() => {
        backendSavedTimer.current = null
        setBackendSavedMode('')
      }, ACTION_FEEDBACK_MS)
      refresh()
    } catch (error) {
      setBackendError(errorMessage(error))
    } finally {
      setBackendBusy(false)
    }
  }

  const recheckBridge = React.useCallback(async () => {
    if (rechecking) return
    setRechecking(true)
    setRecheckDone(false)
    setBackendError('')
    if (recheckDoneTimer.current !== null) {
      clearTimeout(recheckDoneTimer.current)
      recheckDoneTimer.current = null
    }
    try {
      const data = await api.readStatus()
      setStatus(data ?? null)
      setStatusError('')
      setStatusLoading(false)
      const nextBackend = data?.backend ?? null
      const nextBroker = nextBackend?.broker ?? null
      const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      if (nextBackend?.active !== 'memhub') {
        setRecheckNotice(null)
      } else if (nextBroker?.ok === true) {
        setRecheckNotice({
          ok: true,
          text: t('bridge.recheckedOk', {
            port: nextBroker?.port ? ` :${nextBroker.port}` : '',
            time: stamp,
          }),
        })
      } else {
        setRecheckNotice({
          ok: false,
          text: t('bridge.recheckedOffline', { time: stamp }),
        })
      }
      setRecheckDone(true)
      recheckDoneTimer.current = setTimeout(() => {
        recheckDoneTimer.current = null
        setRecheckDone(false)
      }, ACTION_FEEDBACK_MS)
    } catch (error) {
      setRecheckNotice({
        ok: false,
        text: t('bridge.recheckedError', { message: errorMessage(error) }),
      })
    } finally {
      setRechecking(false)
    }
  }, [rechecking, t])

  // The one automatic check: no force, so the host may answer from its cache.
  React.useEffect(() => {
    if (masterOff || autoUpdateChecked) return undefined
    autoUpdateChecked = true
    let cancelled = false
    void api.updateCheck(false).then((data) => {
      if (cancelled || data === null || typeof data !== 'object') return
      setAutoUpdate({
        latest: typeof data.latest === 'string' ? data.latest : '',
        behind: data.behind === true,
        url: typeof data.url === 'string' ? data.url : '',
        notes: typeof data.notes === 'string' ? data.notes : '',
        error: typeof data.error === 'string' ? data.error : '',
      })
    }).catch(() => {})
    return () => { cancelled = true }
  }, [masterOff])

  React.useEffect(() => {
    const timer = setTimeout(() => { setSearchQuery(query.trim()) }, 300)
    return () => { clearTimeout(timer) }
  }, [query])

  // Workspaces: read once per refresh, then keep the selection unless the user
  // already chose one. A failed read leaves the pill on the status project.
  React.useEffect(() => {
    if (masterOff || bridgeMode) return undefined
    let cancelled = false
    setProjects((prev) => ({ ...prev, loading: true, error: '' }))
    api.projects().then((data) => {
      if (cancelled) return
      const items = asArray(data?.items).map(normalizeProject).filter((item) => item.key !== '')
      const current = typeof data?.current === 'string' ? data.current : ''
      setProjects({ loading: false, error: '', items })
      setProjectChoice((prev) => (typeof prev === 'string' && prev !== '' ? prev : current))
    }).catch((error) => {
      if (cancelled) return
      setProjects({ loading: false, error: errorMessage(error), items: [] })
    })
    return () => { cancelled = true }
  }, [refreshTick, masterOff, bridgeMode])

  // Sessions of the selected workspace, read while the workspace tab is open:
  // they feed the picker and the group headers of the session list.
  React.useEffect(() => {
    if (masterOff || bridgeMode || tab !== 'personal') return undefined
    let cancelled = false
    void api.profile()
      .then((data) => { if (!cancelled) setProfileState({ data: data?.profile ?? null, error: '' }) })
      .catch((error) => { if (!cancelled) setProfileState({ data: null, error: errorMessage(error) }) })
    return () => { cancelled = true }
  }, [tab, masterOff, bridgeMode, refreshTick])

  React.useEffect(() => {
    if (masterOff || bridgeMode || tab !== 'project') return undefined
    if (projectKey === '') {
      setSessions({ loading: false, error: '', items: [] })
      return undefined
    }
    let cancelled = false
    setSessions((prev) => ({ ...prev, loading: true, error: '' }))
    api.sessions(projectKey).then((data) => {
      if (cancelled) return
      const items = asArray(data?.items).map(normalizeSession).filter((item) => item.sessionId !== '')
      setSessions({ loading: false, error: '', items })
    }).catch((error) => {
      if (cancelled) return
      setSessions({ loading: false, error: errorMessage(error), items: [] })
    })
    return () => { cancelled = true }
  }, [tab, projectKey, refreshTick, masterOff, bridgeMode])

  /** One page of one list: the page window plus the shared search query. */
  const listRequest = (key, extra) => {
    const { page, size } = paging[key]
    const request = { limit: size, offset: (page - 1) * size, ...extra }
    return searchQuery === '' ? api.list(request) : api.list({ ...request, query: searchQuery })
  }

  React.useEffect(() => {
    if (masterOff || bridgeMode || tab !== 'personal') return undefined
    let cancelled = false
    setLists((prev) => ({ ...prev, personal: { ...prev.personal, loading: true, error: '', fallback: false } }))
    void (async () => {
      try {
        const extra = personalTag !== '' ? { tier: 'personal', tag: personalTag } : { tier: 'personal' }
        const data = await listRequest('personal', extra)
        if (cancelled) return
        const items = asArray(data?.items).map(normalizeItem)
        const tags = asArray(data?.tags)
          .filter((entry) => entry && typeof entry.tag === 'string' && entry.tag.trim() !== '')
          .map((entry) => ({ tag: entry.tag.trim(), count: asNumber(entry.count, 1) }))
        const total = asNumber(data?.total, items.length)
        const allTotal = asNumber(data?.allTotal, total)
        setLists((prev) => ({
          ...prev,
          personal: { loading: false, error: '', items, total, allTotal, tags, fallback: false },
        }))
      } catch (error) {
        if (cancelled) return
        setLists((prev) => ({
          ...prev,
          personal: { loading: false, error: errorMessage(error), items: [], total: 0, allTotal: 0, tags: [], fallback: false },
        }))
      }
    })()
    return () => { cancelled = true }
  }, [tab, masterOff, bridgeMode, searchQuery, personalTag, refreshTick, paging.personal])

  React.useEffect(() => {
    if (masterOff || bridgeMode || tab !== 'project') return undefined
    let cancelled = false
    const scope = projectKey === '' ? {} : { projectKey }
    setLists((prev) => ({ ...prev, project: { ...prev.project, loading: true, error: '', fallback: false } }))
    void (async () => {
      try {
        const data = await listRequest('project', { tier: 'project', ...scope })
        if (cancelled) return
        const items = asArray(data?.items).map(normalizeItem)
        setLists((prev) => ({
          ...prev,
          project: { loading: false, error: '', items, total: asNumber(data?.total, items.length), fallback: false },
        }))
      } catch (error) {
        if (cancelled) return
        setLists((prev) => ({
          ...prev,
          project: { loading: false, error: errorMessage(error), items: [], total: 0, fallback: false },
        }))
      }
    })()
    return () => { cancelled = true }
  }, [tab, masterOff, bridgeMode, searchQuery, refreshTick, projectKey, paging.project])

  React.useEffect(() => {
    if (masterOff || bridgeMode || tab !== 'project') return undefined
    let cancelled = false
    const scope = projectKey === '' ? {} : { projectKey }
    setLists((prev) => ({ ...prev, session: { ...prev.session, loading: true, error: '', fallback: false } }))
    void (async () => {
      try {
        // sessionFilter '' spans the workspace; any other value scopes the read
        // to that session, so its pagination stays exact.
        const data = await listRequest('session', { tier: 'session', sessionId: sessionFilter, ...scope })
        if (cancelled) return
        const items = asArray(data?.items).map(normalizeItem)
        setLists((prev) => ({
          ...prev,
          session: { loading: false, error: '', items, total: asNumber(data?.total, items.length), fallback: false },
        }))
      } catch (error) {
        if (cancelled) return
        setLists((prev) => ({
          ...prev,
          session: { loading: false, error: errorMessage(error), items: [], total: 0, fallback: false },
        }))
      }
    })()
    return () => { cancelled = true }
  }, [tab, masterOff, bridgeMode, searchQuery, refreshTick, projectKey, sessionFilter, paging.session])

  // Which memories have ever been recalled: 为什么召回 is only offered for those.
  // Re-read whenever the lists are refreshed or the tab changes.
  React.useEffect(() => {
    if (masterOff) return undefined
    let cancelled = false
    api.explained().then((data) => {
      if (cancelled) return
      setExplainedIds(new Set(asArray(data?.ids).filter((id) => typeof id === 'string' && id !== '')))
    }).catch(() => {
      if (cancelled) return
      setExplainedIds(new Set())
    })
    return () => { cancelled = true }
  }, [tab, refreshTick, masterOff])

  // A shrinking page (delete, search, picker) falls back to the last real page.
  React.useEffect(() => {
    for (const key of PAGED_LISTS) {
      const pages = Math.max(1, Math.ceil(asNumber(lists[key].total) / paging[key].size))
      if (paging[key].page > pages) {
        setPaging((prev) => ({ ...prev, [key]: { ...prev[key], page: pages } }))
        return
      }
    }
  }, [lists, paging])

  // Switching the master switch off is documented as read-only: drop an open
  // editor so it cannot be saved behind the banner's back.
  React.useEffect(() => {
    if (masterOff) setEditing(null)
  }, [masterOff])

  const startSidecar = React.useCallback(async () => {
    if (starting) return
    setStarting(true)
    setStartError('')
    try {
      const data = await api.start()
      if (data !== null && typeof data === 'object') {
        setStatus(data)
        setStatusError('')
        setStatusLoading(false)
      }
      setRefreshTick((value) => value + 1)
    } catch (error) {
      setStartError(errorMessage(error))
    } finally {
      setStarting(false)
    }
  }, [starting])

  /**
   * Flip the master switch. The host merges `enabled` into the persisted
   * settings and recall/capture/tools read it on their next event, so no
   * restart is involved; the panel mirrors the returned value.
   */
  const setMaster = async (next) => {
    if (masterBusy) return
    const value = typeof next === 'boolean' ? next : !masterOff
    setMasterBusy(true)
    setMasterError('')
    try {
      const data = await api.setSettings({ enabled: value })
      const applied = data?.settings?.enabled
      setStatus((prev) => ({ ...(prev ?? {}), enabled: typeof applied === 'boolean' ? applied : value }))
    } catch (error) {
      setMasterError(errorMessage(error))
    } finally {
      setMasterBusy(false)
    }
  }

  const onMasterChange = (next) => { void setMaster(next) }
  const closeEditor = React.useCallback(() => {
    setEditing(null)
    setRowError(null)
  }, [])

  const startEditing = (item) => {
    if (masterOff) return
    setRowError(null)
    setEditing({ id: item.id, draft: item.content })
  }

  const saveEditing = async () => {
    if (editing === null || masterOff) return
    const content = editing.draft.trim()
    if (content === '') {
      setRowError({ id: editing.id, message: t('row.emptyContent') })
      return
    }
    const id = editing.id
    setSavingId(id)
    setRowError(null)
    try {
      const data = await api.update({ tier: 'personal', id, content })
      const updated = normalizeItem(data?.item ?? {})
      setLists((prev) => ({
        ...prev,
        personal: {
          ...prev.personal,
          items: prev.personal.items.map((item) => (
            item.id === id ? { ...item, ...updated, id, content } : item
          )),
        },
      }))
      setEditing(null)
      setSavedId(id)
      if (savedTimer.current !== null) clearTimeout(savedTimer.current)
      savedTimer.current = setTimeout(() => {
        savedTimer.current = null
        setSavedId('')
      }, 2000)
    } catch (error) {
      setRowError({ id, message: errorMessage(error) })
    } finally {
      setSavingId('')
    }
  }

  const commitPendingDelete = React.useCallback(async (pending) => {
    if (pending === null || pending === undefined) return
    if (pending.timer !== null) clearTimeout(pending.timer)
    if (pendingDeleteRef.current?.id === pending.id && pendingDeleteRef.current?.tier === pending.tier) {
      pendingDeleteRef.current = null
      setPendingDelete(null)
    }
    try {
      await api.delete({ tier: pending.tier, id: pending.id })
      setRefreshTick((value) => value + 1)
    } catch (error) {
      setLists((prev) => {
        const list = prev[pending.tier]
        if (!list || list.items.some((entry) => entry.id === pending.item.id)) return prev
        const nextItems = list.items.slice()
        const idx = Math.max(0, Math.min(pending.index, nextItems.length))
        nextItems.splice(idx, 0, pending.item)
        return {
          ...prev,
          [pending.tier]: {
            ...list,
            items: nextItems,
            total: list.total + 1,
            ...(pending.tier === 'personal' ? { allTotal: asNumber(list.allTotal, list.total) + 1 } : {}),
          },
        }
      })
      setUndoError(t('row.deleteFailed', { message: errorMessage(error) }))
    }
  }, [t])

  const queueDelete = (tier, item) => {
    if (masterOff || !item || item.id === '') return
    const existing = pendingDeleteRef.current
    if (existing !== null) {
      void commitPendingDelete(existing)
    }
    setUndoError('')
    const currentItems = lists[tier]?.items ?? []
    const index = Math.max(0, currentItems.findIndex((entry) => entry.id === item.id))
    setLists((prev) => {
      const list = prev[tier]
      if (!list) return prev
      const items = list.items.filter((entry) => entry.id !== item.id)
      return {
        ...prev,
        [tier]: {
          ...list,
          items,
          total: Math.max(0, list.total - 1),
          ...(tier === 'personal' ? { allTotal: Math.max(0, asNumber(list.allTotal, list.total) - 1) } : {}),
        },
      }
    })
    const entry = { tier, id: item.id, item, index, timer: null }
    entry.timer = setTimeout(() => {
      entry.timer = null
      void commitPendingDelete(entry)
    }, UNDO_DELETE_MS)
    pendingDeleteRef.current = entry
    setPendingDelete(entry)
  }

  const undoPendingDelete = () => {
    const pending = pendingDeleteRef.current
    if (pending === null) return
    pendingDeleteRef.current = null
    if (pending.timer !== null) clearTimeout(pending.timer)
    setPendingDelete(null)
    setUndoError('')
    setLists((prev) => {
      const list = prev[pending.tier]
      if (!list || list.items.some((entry) => entry.id === pending.item.id)) return prev
      const nextItems = list.items.slice()
      const idx = Math.max(0, Math.min(pending.index, nextItems.length))
      nextItems.splice(idx, 0, pending.item)
      return {
        ...prev,
        [pending.tier]: {
          ...list,
          items: nextItems,
          total: list.total + 1,
          ...(pending.tier === 'personal' ? { allTotal: asNumber(list.allTotal, list.total) + 1 } : {}),
        },
      }
    })
  }

  // Pressing '/' on a memory list tab jumps straight to the search box.
  React.useEffect(() => {
    if (typeof document === 'undefined') return undefined
    if (masterOff || bridgeMode || (tab !== 'personal' && tab !== 'project')) return undefined
    const onKeyDown = (event) => {
      if (isImeComposing(event)) return
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      const active = document.activeElement
      const tag = active?.tagName ? String(active.tagName).toUpperCase() : ''
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active?.isContentEditable === true) return
      if (forgetTarget !== null || dupeOpen || why !== null || purgeOpen || eraseOpen || snapshotOpen) return
      const input = searchInputRef.current
      if (input !== null && typeof input.focus === 'function') {
        event.preventDefault()
        input.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown) }
  }, [masterOff, bridgeMode, tab, forgetTarget, dupeOpen, why, purgeOpen, eraseOpen, snapshotOpen])

  const confirmDelete = async () => {
    if (deleteTarget === null || deleting || masterOff) return
    setDeleting(true)
    setDeleteError('')
    try {
      await api.delete({ tier: deleteTarget.tier, id: deleteTarget.id })
      setLists((prev) => {
        const list = prev[deleteTarget.tier]
        const items = list.items.filter((item) => item.id !== deleteTarget.id)
        return {
          ...prev,
          [deleteTarget.tier]: { ...list, items, total: Math.max(0, list.total - 1) },
        }
      })
      setDeleteTarget(null)
      setRefreshTick((value) => value + 1)
    } catch (error) {
      setDeleteError(errorMessage(error))
    } finally {
      setDeleting(false)
    }
  }

  const confirmForget = async () => {
    if (forgetTarget === null || forgetting || masterOff) return
    setForgetting(true)
    setForgetError('')
    try {
      await api.forget(forgetTarget.id)
      setLists((prev) => {
        const list = prev[forgetTarget.tier]
        const items = list.items.filter((item) => item.id !== forgetTarget.id)
        return {
          ...prev,
          [forgetTarget.tier]: { ...list, items, total: Math.max(0, list.total - 1) },
        }
      })
      setForgetTarget(null)
      setRefreshTick((value) => value + 1)
    } catch (error) {
      setForgetError(errorMessage(error))
    } finally {
      setForgetting(false)
    }
  }

  // The persisted settings carry the per-project capture switches and saved
  // page sizes; the session pane flag shares this one read (see api.loadSettings).
  React.useEffect(() => {
    let cancelled = false
    api.loadSettings().then((settings) => {
      if (cancelled) return
      setPermissions({
        disabledCaptureProjects: asArray(settings?.permissions?.disabledCaptureProjects)
          .filter((key) => typeof key === 'string' && key !== ''),
      })
      const savedSizes = settings?.ui?.pageSizes
      if (savedSizes && typeof savedSizes === 'object') {
        const validSize = (val) => (PAGE_SIZES.includes(Number(val)) ? Number(val) : null)
        setPaging((prev) => ({
          personal: { ...prev.personal, size: validSize(savedSizes.personal) ?? prev.personal.size },
          project: { ...prev.project, size: validSize(savedSizes.project) ?? prev.project.size },
          session: { ...prev.session, size: validSize(savedSizes.session) ?? prev.session.size },
        }))
      }
    }).catch(() => {
      if (cancelled) return
      setPermissions({ disabledCaptureProjects: [] })
    })
    return () => { cancelled = true }
  }, [])

  const captureKeys = permissions?.disabledCaptureProjects ?? []
  const captureDisabled = projectKey !== '' && captureKeys.includes(projectKey)

  /** Flip 不捕获此项目 for the active project and persist the whole array. */
  const toggleCapture = async (next) => {
    if (captureBusy || projectKey === '') return
    const updated = next
      ? (captureKeys.includes(projectKey) ? captureKeys : [...captureKeys, projectKey])
      : captureKeys.filter((key) => key !== projectKey)
    setCaptureBusy(true)
    setCaptureSaved(false)
    setCaptureError('')
    if (captureSavedTimer.current !== null) {
      clearTimeout(captureSavedTimer.current)
      captureSavedTimer.current = null
    }
    try {
      const data = await api.setSettings({ permissions: { disabledCaptureProjects: updated } })
      const saved = data?.settings?.permissions?.disabledCaptureProjects
      setPermissions({
        disabledCaptureProjects: Array.isArray(saved)
          ? saved.filter((key) => typeof key === 'string' && key !== '')
          : updated,
      })
      setCaptureSaved(true)
      captureSavedTimer.current = setTimeout(() => {
        captureSavedTimer.current = null
        setCaptureSaved(false)
      }, COPY_FEEDBACK_MS)
    } catch (error) {
      setCaptureError(errorMessage(error))
    } finally {
      setCaptureBusy(false)
    }
  }

  /** Total memories the host reports, for the purge warning. */
  const memoryTotal = () => {
    const counts = status?.counts ?? null
    if (counts === null) return null
    return asNumber(counts.personal) + asNumber(counts.project) + asNumber(counts.session)
  }

  const confirmPurge = async () => {
    if (purgeBusy !== '' || purgeText.trim() !== 'PURGE') return
    setPurgeBusy('purge')
    setPurgeError('')
    try {
      const data = await api.purge('PURGE')
      setPurgeOpen(false)
      setPurgeText('')
      setPurgeDone(asNumber(data?.purged))
      refresh()
    } catch (error) {
      setPurgeError(errorMessage(error))
    } finally {
      setPurgeBusy('')
    }
  }

  const purgeHint = () => {
    if (purgeError !== '') return t('purge.failed', { message: purgeError })
    if (purgeDone !== null) return t('purge.done', { n: purgeDone })
    return ''
  }

  /** Open the recall explanation for one row: the host answers from its log. */
  const openWhy = async (item) => {
    setWhy({ id: item.id, title: memoryTitle(item.content, t('row.untitled')), result: null })
    setWhyLoading(true)
    setWhyError('')
    try {
      const data = await api.explain(item.id)
      setWhy((prev) => (prev !== null && prev.id === item.id
        ? { ...prev, result: data !== null && typeof data === 'object' ? data : { found: false } }
        : prev))
    } catch (error) {
      setWhyError(errorMessage(error))
    } finally {
      setWhyLoading(false)
    }
  }

  /** Scan for duplicate groups, then either report "none" or ask to merge. */
  const scanDuplicates = async () => {
    if (dupeBusy !== '') return
    setDupeBusy('scan')
    setDupeError('')
    setDupeDone(null)
    try {
      const data = await api.duplicates()
      const groups = asArray(data?.groups).filter((group) => (
        group !== null && typeof group === 'object' && typeof group.tier === 'string' && Array.isArray(group.drop) && group.drop.length > 0
      ))
      const total = asNumber(data?.total, groups.reduce((sum, group) => sum + asNumber(group.count, group.drop.length), 0))
      setDupeScan({ groups, total })
      setDupeOpen(total > 0)
      if (total === 0) {
        setDupeNotice(true)
        if (dupeNoticeTimer.current !== null) clearTimeout(dupeNoticeTimer.current)
        dupeNoticeTimer.current = setTimeout(() => {
          dupeNoticeTimer.current = null
          setDupeNotice(false)
        }, 2000)
      } else {
        setDupeNotice(false)
      }
    } catch (error) {
      setDupeScan(null)
      setDupeError(errorMessage(error))
    } finally {
      setDupeBusy('')
    }
  }

  /** One merge call per duplicate group, then refresh every list. */
  const applyMerge = async () => {
    if (dupeScan === null || dupeBusy !== '' || dupeOpen !== true) return
    setDupeBusy('merge')
    setDupeError('')
    let removed = 0
    try {
      for (const group of dupeScan.groups) {
        await api.merge({ tier: group.tier, keep: group.keep, drop: group.drop })
        removed += asNumber(group.count, group.drop.length)
      }
      setDupeOpen(false)
      setDupeScan(null)
      setDupeDone(removed)
      refresh()
    } catch (error) {
      setDupeError(errorMessage(error))
    } finally {
      setDupeBusy('')
    }
  }

  const copyItem = async (item) => {
    const ok = await copyToClipboard(item.content)
    if (copyTimer.current !== null) {
      clearTimeout(copyTimer.current)
      copyTimer.current = null
    }
    setCopiedId(ok ? item.id : '')
    setCopyFailedId(ok ? '' : item.id)
    copyTimer.current = setTimeout(() => {
      copyTimer.current = null
      setCopiedId('')
      setCopyFailedId('')
    }, COPY_FEEDBACK_MS)
  }

  /**
   * Ask the host to compare the installed version with the published one. The
   * request is raised by the button only: no effect re-checks on a re-render.
   */
  const checkUpdate = async () => {
    if (checking) return
    setChecking(true)
    try {
      const data = await api.updateCheck(true)
      // The manual result line takes over from the quiet auto notice.
      setAutoUpdate(null)
      setUpdateResult({
        current: typeof data?.current === 'string' ? data.current : '',
        latest: typeof data?.latest === 'string' ? data.latest : '',
        behind: data?.behind === true,
        url: typeof data?.url === 'string' ? data.url : '',
        notes: typeof data?.notes === 'string' ? data.notes : '',
        error: typeof data?.error === 'string' ? data.error : '',
      })
    } catch (error) {
      setUpdateResult({ current: '', latest: '', behind: false, url: '', notes: '', error: errorMessage(error) })
    } finally {
      setChecking(false)
    }
  }

  const installUpdate = async () => {
    const version = updateResult?.latest ?? ''
    if (installing || version === '') return
    setInstalling(true)
    try {
      const data = await api.updateInstall(version)
      setInstallResult({ version: typeof data?.version === 'string' ? data.version : version, error: '' })
    } catch (error) {
      setInstallResult({ version: '', error: errorMessage(error) })
    } finally {
      setInstalling(false)
    }
  }

  const sidecar = status?.sidecar ?? null
  const sidecarReady = sidecar?.state === 'ready'
  const workspaceCount = asNumber(lists.project.total) + asNumber(lists.session.total)

  const memoryDate = (item) => {
    const at = item.updatedAt ?? item.createdAt
    const text = timeText(t, at, now)
    return text === '' ? '' : t('row.updatedAt', { time: text })
  }

  const rowActions = (tier, item) => {
    const actions = [{ key: 'copy', label: t('row.copy'), onSelect: () => { void copyItem(item) } }]
    // Edit is personal-only; every tier can be deleted once the host allows it.
    if (!masterOff && tier === 'personal') {
      actions.push({ key: 'edit', label: t('row.edit'), onSelect: () => { startEditing(item) } })
    }
    // Only rows the host has actually injected can explain a recall.
    if (!masterOff && item.id !== '' && explainedIds.has(item.id)) {
      actions.push({ key: 'why', label: t('row.why'), onSelect: () => { void openWhy(item) } })
    }
    if (!masterOff) {
      actions.push({
        key: 'delete',
        label: t('row.delete'),
        danger: true,
        onSelect: () => {
          queueDelete(tier, item)
        },
      })
      // Forget is the stronger option: the text is blocked from promotion, so it
      // needs its own confirmation rather than sharing the delete dialog.
      actions.push({
        key: 'forget',
        label: t('row.forget'),
        danger: true,
        onSelect: () => {
          setForgetError('')
          setForgetTarget({ tier, id: item.id })
        },
      })
    }
    return actions
  }

  // Title + description on the left, the master switch on the right edge of the
  // same block, vertically centred (the 通用 settings row layout).
  // One short line under the cleanup button: result, "none", or the failure.
  const dupeHint = () => {
    if (dupeError !== '') return t('dupes.failed', { message: dupeError })
    if (dupeDone !== null) return t('dupes.done', { n: dupeDone })
    if (dupeNotice && dupeScan !== null && dupeScan.total === 0) return t('dupes.none')
    return ''
  }

  const renderHeaderMeta = () => {
    if (masterOff) {
      return h('div', { className: 'hm-headerMeta' },
        h(ui.StateDot, { state: 'idle' }),
        h('span', null, t('header.paused')))
    }
    if (bridgeMode) {
      const broker = backend?.broker ?? null
      const ok = broker?.ok === true
      const port = broker?.port ? ` :${broker.port}` : ''
      return h('div', { className: 'hm-headerMeta' },
        h(ui.StateDot, { state: ok ? 'done' : broker?.running === true ? 'warning' : 'error' }),
        h('span', null, t('backend.active.memhub')),
        h('span', { className: 'hm-headerSep', 'aria-hidden': 'true' }, '·'),
        h('span', null, ok ? `${t('diag.ready')}${port}` : t('bridge.offline')))
    }
    const modelName = status?.model?.model || status?.model?.dshDefault?.model || ''
    const parts = [
      h(ui.StateDot, { key: 'dot', state: dotState(sidecar?.state) }),
      h('span', { key: 'state' }, sidecarStateLabel(t, sidecar)),
      h('span', { key: 'sep1', className: 'hm-headerSep', 'aria-hidden': 'true' }, '·'),
      h('span', { key: 'mode' }, t('backend.active.local')),
    ]
    if (modelName !== '') {
      parts.push(
        h('span', { key: 'sep2', className: 'hm-headerSep', 'aria-hidden': 'true' }, '·'),
        h('span', { key: 'model', className: 'hm-mono' }, modelName),
      )
    }
    return h('div', { className: 'hm-headerMeta' }, parts)
  }

  const renderHeader = () => h('header', { className: 'hm-header' },
    h('div', { className: 'hm-headerMain' },
      h('div', null,
        h('h1', { className: 'hm-title' }, t('section.title')),
        renderHeaderMeta())),
    h('div', { className: 'hm-headerSwitch' },
      h(ui.Switch, {
        checked: !masterOff,
        label: t('master.label'),
        disabled: masterBusy,
        onChange: onMasterChange,
      }),
      masterError !== ''
        ? h('p', { className: 'hm-error', role: 'alert' }, t('master.error', { message: masterError }))
        : null))

  const renderSidecarBanner = () => {
    if (masterOff) return null
    // Keep the last known banner visible across a refresh instead of flickering
    // away while the status read is in flight.
    if (statusLoading && status === null) return null
    if (bridgeMode) {
      const broker = backend?.broker ?? null
      if (broker?.ok === true && statusError === '') return null
      const code = broker?.errorCode || 'broker_unavailable'
      const body = statusError !== ''
        ? t('banner.error', { message: statusError })
        : code === 'host_credential_unavailable' || code === 'host_authorization_required'
          ? t('bridge.banner.authBody')
          : t('bridge.banner.offlineBody')
      return h('section', { className: 'hm-banner', role: 'status' },
        h('div', { key: 'text', className: 'hm-bannerText' },
          h('strong', null, t('bridge.banner.title')),
          h('p', null, body)),
        h('div', { key: 'actions', className: 'hm-bannerActions' },
          h(ui.Button, {
            key: 'recheck',
            size: 'sm',
            variant: 'primary',
            disabled: rechecking || backendBusy,
            onClick: () => { void recheckBridge() },
          }, rechecking ? t('bridge.rechecking') : t('bridge.recheck')),
          h(ui.Button, {
            key: 'local',
            size: 'sm',
            variant: 'outline',
            disabled: backendBusy,
            onClick: () => { void changeBackendMode('local') },
          }, t('bridge.switchLocal'))))
    }
    if (sidecarReady && statusError === '') return null
    const isUpgrading = sidecar?.state === 'installing' && sidecar?.venvReady === true
    const isStarting = starting || sidecar?.state === 'starting'
    const isError = statusError !== '' || sidecar?.state === 'error'
    const title = isUpgrading
      ? t('banner.upgrading.title')
      : isStarting
        ? t('banner.startingTitle')
        : isError
          ? t('banner.errorTitle')
          : t('banner.notReady.title')
    const body = statusError !== ''
      ? t('banner.error', { message: statusError })
      : isUpgrading
        ? t('banner.upgrading.body', { target: sidecar?.targetSdkVersion || '' })
        : isStarting
          ? t('banner.startingBody')
          : t('banner.notReady.body', { state: sidecarStateLabel(t, sidecar) })
    const bannerClass = `hm-banner hm-bannerInline${isError ? ' hm-bannerError' : isStarting || isUpgrading ? ' hm-bannerCalm' : ''}`
    const actions = [h(ui.Button, {
      key: 'start',
      size: 'sm',
      variant: isError ? 'primary' : 'outline',
      disabled: isStarting || isUpgrading,
      onClick: startSidecar,
    }, isStarting ? t('banner.starting') : isError ? t('banner.restart') : t('banner.start'))]
    if (statusError !== '') {
      actions.push(h(ui.Button, { key: 'retry', size: 'sm', variant: 'outline', onClick: refresh }, t('common.retry')))
    }
    return h('section', { className: bannerClass, role: 'status' },
      h('div', { key: 'text', className: 'hm-bannerText' },
        h('div', { className: 'hm-bannerTitleRow' },
          h(ui.StateDot, { state: isError ? 'error' : isStarting || isUpgrading ? 'ongoing' : 'idle' }),
          h('strong', null, title)),
        h('p', null, body),
        sidecar?.lastError ? h('p', { className: 'hm-error' }, t('banner.lastError', { message: sidecar.lastError })) : null,
        startError !== '' ? h('p', { className: 'hm-error' }, startError) : null),
      h('div', { key: 'actions', className: 'hm-bannerActions' }, actions))
  }

  const workspaceLabel = () => {
    const active = projects.items.find((item) => item.key === projectKey) ?? null
    // While the project list is still loading its fallback is the key, so
    // rendering it made the title visibly jump from hash to name. Show the
    // status title (already resolved) or the key until the list arrives.
    if (active?.title && active.title !== projectKey) return active.title
    const settled = statusProjectTitle !== '' && statusProjectTitle !== projectKey
    if (settled) return statusProjectTitle
    if (projects.loading) return statusProjectTitle || t('project.loading')
    return projectKey !== '' ? shortId(projectKey) : t('project.none')
  }

  // Keep the whole workspace bar on one line: fixed-width scrollable project
  // selector, count, per-project capture switch, flexible search, and refresh.
  const renderWorkspaceBar = () => h(React.Fragment, null,
    h('div', { className: 'hm-projectBar' },
      h(PickerPill, {
        t,
        icon: 'folder',
        fixedScroll: true,
        label: workspaceLabel(),
        title: t('project.workspace'),
        ariaLabel: t('project.select'),
        emptyText: t('project.empty'),
        items: projects.items.map((project) => ({
          key: project.key,
          title: project.title !== '' ? project.title : shortId(project.key),
        })),
        selected: projectKey,
        onSelect: (key) => {
          setProjectChoice(key)
          setSessionChoice(null)
          setLists(emptyLists())
          setPaging((prev) => ({
            ...prev,
            project: { ...prev.project, page: 1 },
            session: { ...prev.session, page: 1 },
          }))
        },
      }),
      h('span', { className: 'hm-divider', 'aria-hidden': 'true' }),
      h('span', { className: 'hm-projectCount' }, t('count.memories', { n: workspaceCount })),
      h('label', { className: 'hm-captureToggle', title: t('capture.disabledHint') },
        h('input', {
          type: 'checkbox',
          className: 'hm-captureCheck',
          checked: captureDisabled,
          disabled: captureBusy || projectKey === '' || permissions === null,
          'aria-label': t('capture.disabled'),
          onChange: (event) => { void toggleCapture(event.target.checked) },
        }),
        h('span', { className: 'hm-captureLabel' }, captureSaved ? `✓ ${t('capture.disabled')}` : t('capture.disabled'))),
      renderSearchField(),
      renderRefreshButton()),
    captureError !== '' ? h('p', { className: 'hm-error', role: 'alert' }, t('capture.failed', { message: captureError })) : null)

  const renderBlockHead = (title, count) => h('div', { className: 'hm-blockHead' },
    h('h3', { className: 'hm-blockTitle' }, title),
    h('span', { className: 'hm-meta' }, t('count.items', { n: count })))

  /** One list's footer: total, page navigation and the page-size selector. */
  const renderPager = (key, list) => {
    const { page, size } = paging[key]
    const total = asNumber(list.total)
    if (total <= 0) return null
    const pages = Math.max(1, Math.ceil(total / size))
    const changePage = (next) => {
      setPaging((prev) => ({ ...prev, [key]: { ...prev[key], page: next } }))
    }
    return h('div', { className: 'hm-pager' },
      h('span', { className: 'hm-pagerTotal' }, t('pager.total', { n: total })),
      h('div', { className: 'hm-pagerNav' },
        h('button', {
          type: 'button',
          className: 'hm-pageButton',
          'aria-label': t('pager.prev'),
          title: t('pager.prev'),
          disabled: page <= 1,
          onClick: () => { changePage(page - 1) },
        }, h(Icon, { name: 'chevronLeft', size: 14 })),
        h('span', { className: 'hm-pagerStatus' }, t('pager.page', { page, pages })),
        h('button', {
          type: 'button',
          className: 'hm-pageButton',
          'aria-label': t('pager.next'),
          title: t('pager.next'),
          disabled: page >= pages,
          onClick: () => { changePage(page + 1) },
        }, h(Icon, { name: 'chevronRight', size: 14 }))),
      h('label', { className: 'hm-pagerSize' },
        h('span', null, t('pager.size')),
        h('select', {
          className: 'hm-select',
          value: String(size),
          'aria-label': t('pager.size'),
          onChange: (event) => {
            const raw = Number(event.target.value)
            const next = PAGE_SIZES.includes(raw) ? raw : DEFAULT_PAGE_SIZE
            setPaging((prev) => ({
              ...prev,
              [key]: { page: 1, size: next },
            }))
            void api.setSettings({ ui: { pageSizes: { [key]: next } } }).catch(() => {})
          },
        }, PAGE_SIZES.map((value) => h('option', { key: value, value: String(value) }, String(value))))))
  }

  // 项目记忆: the project tier on its own, no merge, no badge.
  const renderProjectBlock = () => h('section', { className: 'hm-block' },
    renderBlockHead(t('project.memories'), lists.project.total),
    renderListFace('project', (list) => h(React.Fragment, null,
      renderRows('project', list.items),
      renderPager('project', list)), 'empty.project'))

  // 会话记忆: the session tier grouped by session, with its own picker.
  const renderSessionBlock = () => h('section', { className: 'hm-block' },
    renderBlockHead(t('session.memories'), lists.session.total),
    renderNarratives(),
    renderSessionPicker(),
    renderSessionArea())

  /**
   * Session narratives the engine wrote (L3_SUMMARY). Shown above the turn list
   * because it is the summary of exactly the turns below it.
   */
  const renderNarratives = () => {
    const items = asArray(narratives.items)
    if (items.length === 0) return null
    return h('div', { className: 'hm-narratives' },
      items.map((item) => h('details', { key: item.id, className: 'hm-narrative' },
        h('summary', { className: 'hm-narrativeHead' },
          h(Icon, { name: 'brain', size: 14 }),
          h('span', null, t('narrative.title')),
          h('span', { className: 'hm-narrativeTime' }, timeText(t, item.at, Date.now()))),
        h('p', { className: 'hm-narrativeText' }, item.text))))
  }

  // The tab row carries only the tabs; the switch lives in the header.
  const renderTabsRow = () => h('div', { className: 'hm-tabsRow' }, renderTabs())

  const aboutHasUpdate = autoUpdate?.behind === true || updateResult?.behind === true

  const renderTabs = () => h(ui.SegmentedTabs, {
    items: [
      { value: 'personal', label: t('tabs.personal'), id: 'hy-memory-tab-personal', panelId: 'hy-memory-panel-personal' },
      { value: 'project', label: t('tabs.workspace'), id: 'hy-memory-tab-project', panelId: 'hy-memory-panel-project' },
      { value: 'engine', label: t('tabs.engine'), id: 'hy-memory-tab-engine', panelId: 'hy-memory-panel-engine' },
      { value: 'data', label: t('tabs.data'), id: 'hy-memory-tab-data', panelId: 'hy-memory-panel-data' },
      {
        value: 'about',
        label: aboutHasUpdate ? `${t('tabs.about')} •` : t('tabs.about'),
        id: 'hy-memory-tab-about',
        panelId: 'hy-memory-panel-about',
      },
    ],
    value: tab,
    onChange: (value) => { setTab(value) },
    label: t('tabs.label'),
    size: 'sm',
  })

  const renderBridgeTabs = () => h('div', { className: 'hm-tabsRow' },
    h(ui.SegmentedTabs, {
      items: [
        { value: 'bridge', label: t('tabs.bridge'), id: 'hy-memory-tab-bridge', panelId: 'hy-memory-panel-bridge' },
        {
          value: 'about',
          label: aboutHasUpdate ? `${t('tabs.about')} •` : t('tabs.about'),
          id: 'hy-memory-tab-about',
          panelId: 'hy-memory-panel-about',
        },
      ],
      value: bridgeTab,
      onChange: (value) => { setBridgeTab(value) },
      label: t('tabs.label'),
      size: 'sm',
    }))

  const searchPlaceholder = () => {
    if (tab === 'personal') return t('search.placeholderPersonal')
    if (tab === 'project') {
      return workspaceView === 'session' ? t('search.placeholderSession') : t('search.placeholderProject')
    }
    return t('search.placeholder')
  }

  const renderSearchField = () => {
    const label = searchPlaceholder()
    return h('label', { className: 'hm-searchField' },
      h(Icon, { name: 'search', size: 14 }),
      h('input', {
        ref: searchInputRef,
        type: 'search',
        className: 'hm-searchInput',
        value: query,
        placeholder: label,
        'aria-label': label,
        onChange: (event) => { setQuery(event.target.value) },
        onKeyDown: (event) => {
          if (isImeComposing(event)) return
          if (event.key === 'Escape') {
            if (query !== '') {
              setQuery('')
            } else if (typeof event.target?.blur === 'function') {
              event.target.blur()
            }
          }
        },
      }))
  }

  const renderRefreshButton = () => h('button', {
    type: 'button',
    className: `hm-iconButton${refreshDone ? ' hm-iconButton-done' : ''}${manualRefreshing ? ' hm-iconButton-spin' : ''}`,
    'aria-label': t('files.refresh'),
    'aria-busy': manualRefreshing ? 'true' : undefined,
    title: refreshDone ? `✓ ${t('common.refreshed')}` : t('files.refresh'),
    disabled: manualRefreshing,
    onClick: () => { void triggerManualRefresh() },
  }, h(Icon, { name: refreshDone ? 'check' : 'refresh', size: 14 }))

  const renderListFace = (tier, body, emptyKey) => {
    const list = lists[tier]
    if (list.loading && list.items.length === 0) {
      return h('div', { className: 'hm-state', role: 'status' },
        h(ui.StateDot, { state: 'ongoing' }),
        h('span', null, t('common.loading')))
    }
    if (list.error !== '') {
      return h('div', { className: 'hm-empty', role: 'alert' },
        h('p', { className: 'hm-error' }, t('list.error', { message: list.error })),
        h('div', { className: 'hm-row' },
          h(ui.Button, { size: 'sm', variant: 'outline', onClick: refresh }, t('common.retry'))))
    }
    if (list.items.length === 0) {
      return h('div', { className: 'hm-empty' },
        h('span', null, searchQuery !== ''
          ? t('empty.search', { query: searchQuery })
          : t(emptyKey ?? `empty.${tier}`)),
        searchQuery === '' ? h('span', { className: 'hm-emptyHint' }, t('empty.hint')) : null)
    }
    return h(React.Fragment, null,
      list.fallback ? h('p', { className: 'hm-muted' }, t('list.fallback')) : null,
      body(list))
  }

  const renderMemoryCard = (tier, item) => {
    const statusText = savedId === item.id
      ? t('row.saved')
      : copiedId === item.id
        ? t('row.copied')
        : copyFailedId === item.id ? t('row.copyFailed') : ''
    const explained = !masterOff && item.id !== '' && explainedIds.has(item.id)
    return h(PersonalCard, {
      key: item.id,
      t,
      item,
      date: memoryDate(item),
      status: statusText,
      expanded: expandedRow === item.id,
      onToggle: () => { setExpandedRow((current) => (current === item.id ? null : item.id)) },
      actions: rowActions(tier, item),
      activeTag: tier === 'personal' ? personalTag : '',
      onSelectTag: tier === 'personal' ? selectPersonalTag : undefined,
      explained,
      onWhy: () => { void openWhy(item) },
    })
  }

  const renderEditorRow = (item) => h('li', { key: item.id, className: 'hm-file hm-fileEditor' },
    h('textarea', {
      className: 'hm-textarea',
      rows: 3,
      value: editing.draft,
      'aria-label': t('row.edit'),
      onChange: (event) => { setEditing({ id: item.id, draft: event.target.value }) },
      onKeyDown: (event) => {
        if (isImeComposing(event)) return
        if (event.key === 'Escape') {
          event.preventDefault()
          closeEditor()
        } else if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
          event.preventDefault()
          void saveEditing()
        }
      },
    }),
    rowError !== null && rowError.id === item.id
      ? h('p', { className: 'hm-error' }, t('row.saveFailed', { message: rowError.message }))
      : null,
    h('div', { className: 'hm-fileEditorActions' },
      h(ui.Button, {
        size: 'sm', variant: 'primary', disabled: savingId === item.id, onClick: saveEditing,
      }, savingId === item.id ? t('row.saving') : t('row.save')),
      h(ui.Button, { size: 'sm', variant: 'ghost', onClick: closeEditor }, t('row.cancel'))))

  const renderRows = (tier, items) => h('ul', { className: 'hm-files' },
    items.map((item) => (
      editing !== null && editing.id === item.id && tier === 'personal'
        ? renderEditorRow(item)
        : renderMemoryCard(tier, item)
    )))

  const selectPersonalTag = (tag) => {
    const normalized = typeof tag === 'string' ? tag.trim() : ''
    setPersonalTag((prev) => (prev.toLowerCase() === normalized.toLowerCase() ? '' : normalized))
    setPaging((prev) => ({ ...prev, personal: { ...prev.personal, page: 1 } }))
  }

  const saveNewPersonal = async () => {
    if (addBusy || masterOff) return
    const content = addDraft.trim()
    if (content === '') {
      setAddError(t('row.emptyContent'))
      return
    }
    setAddBusy(true)
    setAddError('')
    try {
      await api.add({ tier: 'personal', content })
      setAddDraft('')
      setAddOpen(false)
      setPersonalTag('')
      setPersonalRecalledOnly(false)
      setAddSuccess(true)
      if (addSuccessTimer.current !== null) clearTimeout(addSuccessTimer.current)
      addSuccessTimer.current = setTimeout(() => {
        addSuccessTimer.current = null
        setAddSuccess(false)
      }, ACTION_FEEDBACK_MS)
      refresh()
    } catch (error) {
      setAddError(t('personal.addFailed', { message: errorMessage(error) }))
    } finally {
      setAddBusy(false)
    }
  }

  const renderPersonalToolbar = () => {
    const totalCount = asNumber(lists.personal.allTotal, asNumber(lists.personal.total))
    const hasRecalled = explainedIds.size > 0
    return h('div', { className: 'hm-personalHead' },
      h('h2', { className: 'hm-filesTitle' }, t('personal.title')),
      totalCount > 0 ? h('span', { className: 'hm-personalCount' }, t('count.items', { n: totalCount })) : null,
      hasRecalled
        ? h('button', {
          type: 'button',
          className: 'hm-filterChip',
          'data-active': personalRecalledOnly ? 'true' : 'false',
          onClick: () => { setPersonalRecalledOnly((value) => !value) },
        }, t('personal.filterRecalled'))
        : null,
      addSuccess ? h('span', { className: 'hm-dupeHint hm-fileStatus', role: 'status' }, `✓ ${t('personal.added')}`) : null,
      renderSearchField(),
      renderRefreshButton(),
      !masterOff
        ? h(ui.Button, {
          size: 'sm',
          variant: addOpen ? 'ghost' : 'outline',
          onClick: () => {
            setAddError('')
            setAddOpen((value) => !value)
          },
        }, addOpen ? t('row.cancel') : `+ ${t('personal.add')}`)
        : null)
  }

  const renderAddComposer = () => {
    if (!addOpen || masterOff) return null
    return h('div', { className: 'hm-addComposer' },
      h('textarea', {
        className: 'hm-textarea',
        rows: 3,
        value: addDraft,
        disabled: addBusy,
        placeholder: t('personal.addPlaceholder'),
        'aria-label': t('personal.add'),
        onChange: (event) => {
          setAddDraft(event.target.value)
          if (addError !== '') setAddError('')
        },
        onKeyDown: (event) => {
          if (isImeComposing(event)) return
          if (event.key === 'Escape') {
            event.preventDefault()
            setAddOpen(false)
            setAddError('')
          } else if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
            event.preventDefault()
            if (addDraft.trim() !== '') void saveNewPersonal()
          }
        },
      }),
      addError !== '' ? h('p', { className: 'hm-error', role: 'alert' }, addError) : null,
      h('div', { className: 'hm-fileEditorActions' },
        h(ui.Button, {
          size: 'sm',
          variant: 'primary',
          disabled: addBusy || addDraft.trim() === '',
          onClick: () => { void saveNewPersonal() },
        }, addBusy ? t('row.saving') : t('personal.addSave')),
        h(ui.Button, {
          size: 'sm',
          variant: 'ghost',
          disabled: addBusy,
          onClick: () => {
            setAddOpen(false)
            setAddError('')
          },
        }, t('row.cancel'))))
  }

  // Keep the header uncluttered: do not dump a noisy tag cloud above the list.
  // Only render a compact dismissible pill when the user actively clicked a tag
  // inside a memory card to filter by it.
  const renderPersonalFilters = () => {
    if (personalTag === '') return null
    return h('div', { className: 'hm-filterBar', role: 'status' },
      h('button', {
        type: 'button',
        className: 'hm-filterChip',
        'data-active': 'true',
        onClick: () => {
          setPersonalTag('')
          setPaging((prev) => ({ ...prev, personal: { ...prev.personal, page: 1 } }))
        },
      }, t('personal.activeTag', { tag: personalTag })))
  }

  const renderPersonalCard = (item) => {
    const statusText = savedId === item.id
      ? t('row.saved')
      : copiedId === item.id
        ? t('row.copied')
        : copyFailedId === item.id ? t('row.copyFailed') : ''
    const explained = !masterOff && item.id !== '' && explainedIds.has(item.id)
    return h(PersonalCard, {
      key: item.id,
      t,
      item,
      date: memoryDate(item),
      status: statusText,
      expanded: expandedRow === item.id,
      onToggle: () => { setExpandedRow((current) => (current === item.id ? null : item.id)) },
      actions: rowActions('personal', item),
      activeTag: personalTag,
      onSelectTag: selectPersonalTag,
      explained,
      onWhy: () => { void openWhy(item) },
    })
  }

  const renderPersonal = () => {
    const list = lists.personal
    if (list.loading && list.items.length === 0) {
      return h('div', { className: 'hm-state', role: 'status' },
        h(ui.StateDot, { state: 'ongoing' }),
        h('span', null, t('common.loading')))
    }
    if (list.error !== '') {
      return h('div', { className: 'hm-empty', role: 'alert' },
        h('p', { className: 'hm-error' }, t('list.error', { message: list.error })),
        h('div', { className: 'hm-row' },
          h(ui.Button, { size: 'sm', variant: 'outline', onClick: refresh }, t('common.retry'))))
    }
    const visibleItems = personalRecalledOnly
      ? list.items.filter((item) => item.id !== '' && explainedIds.has(item.id))
      : list.items
    const filteredActive = personalTag !== '' || personalRecalledOnly
    if (visibleItems.length === 0) {
      return h('div', { className: 'hm-empty' },
        h('span', null, searchQuery !== ''
          ? t('empty.search', { query: searchQuery })
          : filteredActive ? t('personal.emptyFiltered') : t('empty.personal')),
        filteredActive
          ? h('div', { className: 'hm-row', style: { justifyContent: 'center', marginTop: '6px' } },
            h(ui.Button, {
              size: 'sm',
              variant: 'outline',
              onClick: () => {
                setPersonalTag('')
                setPersonalRecalledOnly(false)
              },
            }, t('personal.clearFilter')))
          : searchQuery === '' ? h('span', { className: 'hm-emptyHint' }, t('empty.hint')) : null)
    }
    return h(React.Fragment, null,
      list.fallback ? h('p', { className: 'hm-muted' }, t('list.fallback')) : null,
      h('ul', { className: 'hm-files' },
        visibleItems.map((item) => (
          editing !== null && editing.id === item.id
            ? renderEditorRow(item)
            : renderPersonalCard(item)
        ))),
      !personalRecalledOnly ? renderPager('personal', list) : null)
  }

  // The session picker doubles as a filter: '' keeps every session group.
  const renderSessionPicker = () => {
    const items = [
      { key: '', title: t('session.all') },
      // Session ids are the only identifier a user can match against a log or a
      // URL; shortening them to "session-" made every row look identical.
      ...sessions.items.map((entry) => ({ key: entry.sessionId, title: entry.sessionId, wrap: true })),
    ]
    return h('div', { className: 'hm-sessionBar' },
      h(PickerPill, {
        t,
        icon: 'hash',
        label: sessionFilter === '' ? t('session.all') : sessionFilter,
        title: t('session.picker'),
        ariaLabel: t('session.select'),
        emptyText: t('session.emptyPicker'),
        items,
        selected: sessionFilter,
        onSelect: (key) => {
          setSessionChoice(key)
          setPaging((prev) => ({ ...prev, session: { ...prev.session, page: 1 } }))
        },
      }))
  }

  /** Session rows grouped by session id, current session first. */
  const sessionGroups = () => {
    const groups = new Map()
    for (const item of lists.session.items) {
      if (!groups.has(item.sessionId)) groups.set(item.sessionId, [])
      groups.get(item.sessionId).push(item)
    }
    return [...groups.entries()]
      .map(([key, rows]) => ({
        key,
        rows,
        updatedAt: rows.reduce((max, row) => Math.max(max, asNumber(row.updatedAt)), 0),
      }))
      .sort((left, right) => {
        if (left.key === currentSessionId) return -1
        if (right.key === currentSessionId) return 1
        return right.updatedAt - left.updatedAt
      })
  }

  const renderSessionArea = () => {
    const list = lists.session
    if (list.loading && list.items.length === 0) {
      return h('div', { className: 'hm-state', role: 'status' },
        h(ui.StateDot, { state: 'ongoing' }),
        h('span', null, t('common.loading')))
    }
    if (list.error !== '') {
      return h('div', { className: 'hm-empty', role: 'alert' },
        h('p', { className: 'hm-error' }, t('list.error', { message: list.error })),
        h('div', { className: 'hm-row' },
          h(ui.Button, { size: 'sm', variant: 'outline', onClick: refresh }, t('common.retry'))))
    }
    const groups = sessionGroups()
    if (groups.length === 0) {
      return h('div', { className: 'hm-empty' },
        h('span', null, searchQuery !== ''
          ? t('empty.search', { query: searchQuery })
          : sessionFilter !== '' ? t('empty.session') : t('empty.sessions')))
    }
    return h(React.Fragment, null,
      groups.map((group) => h('section', {
        key: group.key === '' ? '__ungrouped__' : group.key,
        className: 'hm-group',
      },
      h('div', { className: 'hm-groupHead' },
        h('h4', { className: 'hm-groupLabel' },
          h(Icon, { name: 'hash', size: 13 }),
          group.key === '' ? t('row.ungrouped') : group.key),
        h('span', { className: 'hm-meta' }, t('count.items', { n: group.rows.length }))),
      renderRows('session', group.rows))),
      renderPager('session', list))
  }

  // 个人 uses Scheme A: structured profile card, toolbar with "+ Add",
  // tag/recalled filter strip, and direct 3-line readable personal cards.
  const renderPersonalBody = () => h(React.Fragment, null,
    renderProfileCard(),
    renderPersonalToolbar(),
    renderAddComposer(),
    renderPersonalFilters(),
    renderPersonal())

  /**
   * The user profile the engine assembles while writing (L0). Short identity
   * attributes stay on one compact strip; multi-value fields render as chips
   * and collapse past three rows so the profile never crowds out the memories.
   */
  const PROFILE_IDENTITY_KEYS = new Set(['name', 'role', 'occupation', 'employer', 'location', 'age'])

  const profileValueChips = (value) => {
    if (Array.isArray(value)) {
      const items = value.map((v) => String(v ?? '').trim()).filter(Boolean)
      return items.length > 0 ? items : null
    }
    const text = String(value ?? '').trim()
    if (!text) return null
    const parts = text.split(/[,，、;；|]+/).map((p) => p.trim()).filter(Boolean)
    if (parts.length >= 2 && parts.every((p) => p.length <= 36)) return parts
    return null
  }

  const renderProfileCard = () => {
    const profile = profileState.data ?? null
    if (profileState.error !== '') return null
    const rawEntries = Object.entries(profile?.fields ?? {})
      .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '')
    if (profile === null || rawEntries.length === 0) return null
    const identity = rawEntries.filter(([key]) => PROFILE_IDENTITY_KEYS.has(key))
    const details = rawEntries.filter(([key]) => !PROFILE_IDENTITY_KEYS.has(key))
    const COLLAPSED_LIMIT = 3
    const hiddenCount = Math.max(0, details.length - COLLAPSED_LIMIT)
    const shownDetails = profileExpanded ? details : details.slice(0, COLLAPSED_LIMIT)
    return h('section', { className: 'hm-card hm-profileCard' },
      h('div', { className: 'hm-cardHead' },
        h('h2', { className: 'hm-h2' }, t('profile.title')),
        h('div', { className: 'hm-row' },
          profile.at > 0 ? h('span', { className: 'hm-muted' }, timeText(t, profile.at, Date.now())) : null,
          hiddenCount > 0
            ? h(ui.Button, {
              size: 'sm',
              variant: 'ghost',
              onClick: () => { setProfileExpanded((value) => !value) },
            }, profileExpanded ? t('profile.collapse') : t('profile.expandAll', { n: hiddenCount }))
            : null)),
      identity.length > 0
        ? h('div', { className: 'hm-profileIdentity' },
          identity.map(([key, value]) => h('div', { key, className: 'hm-profileField' },
            h('span', { className: 'hm-profileKey' }, profileFieldLabel(t, key)),
            h('span', { className: 'hm-profileValue' }, String(value)))))
        : null,
      shownDetails.length > 0
        ? h('div', { className: 'hm-profileDetails' },
          shownDetails.map(([key, value]) => {
            const chips = profileValueChips(value)
            return h('div', { key, className: 'hm-profileRow' },
              h('span', { className: 'hm-profileKey' }, profileFieldLabel(t, key)),
              chips !== null
                ? h('div', { className: 'hm-profileChips' },
                  chips.map((chip, idx) => h('span', { key: `${key}-${idx}`, className: 'hm-profileChip' }, chip)))
                : h('span', { className: 'hm-profileValue' }, String(value)))
          }))
        : null)
  }

  /** Known profile keys get a translated label; anything else shows as-is. */
  const profileFieldLabel = (t, key) => {
    const labelKey = `profile.field.${key}`
    const label = t(labelKey)
    return label === labelKey ? key : label
  }

  const renderWorkspaceSeg = () => h('div', { className: 'hm-workspaceSeg' },
    h(ui.SegmentedTabs, {
      items: [
        {
          value: 'project',
          label: `${t('project.memories')} (${asNumber(lists.project.total)})`,
          id: 'hy-memory-ws-project',
          panelId: 'hy-memory-ws-panel-project',
        },
        {
          value: 'session',
          label: `${t('session.memories')} (${asNumber(lists.session.total)})`,
          id: 'hy-memory-ws-session',
          panelId: 'hy-memory-ws-panel-session',
        },
      ],
      value: workspaceView,
      onChange: (value) => { setWorkspaceView(value === 'session' ? 'session' : 'project') },
      label: t('workspace.viewLabel'),
      size: 'sm',
    }))

  const renderWorkspaceBody = () => h(React.Fragment, null,
    renderWorkspaceBar(),
    renderWorkspaceSeg(),
    workspaceView === 'session' ? renderSessionBlock() : renderProjectBlock())

  /**
   * One section per tab. Reading memory is the main task, so the two list views
   * stay first; configuration, sync, and about/updates each live on their own
   * tab instead of duplicating a footer on every screen.
   */
  const renderTabBody = () => {
    if (tab === 'engine') return renderEngineBody()
    if (tab === 'data') return renderDataBody()
    if (tab === 'about') return renderAboutBody()
    return tab === 'personal' ? renderPersonalBody() : renderWorkspaceBody()
  }

  const renderBackendModeCard = () => {
    const configured = backend?.configured || 'auto'
    const broker = backend?.broker ?? null
    const modes = [
      { key: 'auto', title: t('backend.mode.auto') },
      { key: 'local', title: t('backend.mode.local') },
      { key: 'memhub', title: t('backend.mode.memhub') },
    ]
    const currentModeLabel = modes.find((option) => option.key === configured)?.title ?? t('backend.mode.auto')
    const granted = Array.isArray(broker?.grantedTools) && broker.grantedTools.length > 0
      ? broker.grantedTools.join(', ')
      : ''
    return h('section', { className: 'hm-card' },
      h('div', { className: 'hm-modeRow' },
        h('div', { className: 'hm-modeLeft' },
          h('h2', { className: 'hm-h2' }, t('backend.title')),
          h(ui.Tag, { tone: bridgeMode ? 'ok' : 'neutral' },
            bridgeMode ? t('backend.active.memhub') : t('backend.active.local')),
          backendSavedMode !== ''
            ? h('span', { className: 'hm-dupeHint hm-fileStatus', role: 'status' }, t('backend.switched'))
            : null),
        h('div', { className: 'hm-modeRight' },
          h(PickerPill, {
            t,
            icon: 'brain',
            align: 'right',
            label: backendSavedMode === configured ? `✓ ${currentModeLabel}` : currentModeLabel,
            title: t('backend.title'),
            ariaLabel: t('backend.title'),
            emptyText: '',
            items: modes,
            selected: configured,
            onSelect: (key) => { if (!backendBusy && configured !== key) void changeBackendMode(key) },
          }))),
      bridgeMode ? h('p', { className: 'hm-muted' }, t('backend.desc.memhub')) : null,
      bridgeMode
        ? h('div', { className: 'hm-grid' },
          h('div', { className: 'hm-field' },
            h('span', { className: 'hm-fieldLabel' }, t('bridge.broker')),
            h('span', { className: 'hm-fieldValue' },
              h(ui.StateDot, { state: broker?.ok === true ? 'ok' : broker?.running === true ? 'warn' : 'error' }),
              broker?.ok === true
                ? `${t('diag.ready')}${broker?.port ? ` :${broker.port}` : ''}`
                : t('bridge.offline'))),
          granted !== ''
            ? h('div', { className: 'hm-field' },
              h('span', { className: 'hm-fieldLabel' }, t('bridge.granted')),
              h('span', { className: 'hm-fieldValue hm-mono' }, granted))
            : null,
          h('div', { className: 'hm-field' },
            h('span', { className: 'hm-fieldLabel' }, t('bridge.scope')),
            h('span', { className: 'hm-fieldValue' }, t('bridge.scopeValue'))))
        : null,
      bridgeMode
        ? h('div', { className: 'hm-dupeRow' },
          h(ui.Button, {
            size: 'sm',
            variant: 'outline',
            className: 'hm-btnStable',
            disabled: rechecking || backendBusy,
            onClick: () => { void recheckBridge() },
          }, rechecking ? t('bridge.rechecking') : recheckDone ? `✓ ${t('bridge.recheckedBtn')}` : t('bridge.recheck')),
          h(ui.Button, {
            size: 'sm',
            variant: 'ghost',
            onClick: () => { setBridgeCleanupOpen((value) => !value) },
          }, bridgeCleanupOpen ? t('common.hideDetails') : t('bridge.oldLocalToggle')),
          recheckNotice !== null
            ? h('span', {
              className: `hm-dupeHint${recheckNotice.ok ? '' : ' hm-error'}`,
              role: 'status',
            }, recheckNotice.text)
            : null)
        : null,
      bridgeMode && bridgeCleanupOpen
        ? h('div', { className: 'hm-bridgeCleanup' },
          h('p', { className: 'hm-muted' }, t('bridge.oldLocalHint')),
          h('div', { className: 'hm-dupeRow' },
            h(ui.Button, {
              size: 'sm',
              variant: 'outline',
              className: 'hm-dangerAction',
              disabled: eraseBusy,
              onClick: () => { void openErase() },
            }, t('bridge.eraseOldLocal'))))
        : null,
      backendError !== '' ? h('p', { className: 'hm-error', role: 'alert' }, backendError) : null)
  }

  const renderInteractiveDayChart = (rows, series, selectedDay, onSelectDay, title, detailFormatter) => {
    const safeRows = Array.isArray(rows) ? rows : []
    if (safeRows.length === 0) return null
    const max = Math.max(1, ...safeRows.map((row) => Number(row[series] ?? 0)))
    const fallbackRow = [...safeRows].reverse().find((row) => Number(row[series] ?? 0) > 0) ?? safeRows[safeRows.length - 1]
    const activeRow = safeRows.find((row) => String(row.day ?? '') === selectedDay) ?? fallbackRow
    const activeDay = String(activeRow?.day ?? '')
    return h('div', { className: 'hm-days' },
      h('div', { className: 'hm-daysHeadRow' },
        h('span', { className: 'hm-daysHead' }, title),
        activeRow
          ? h('span', {
            className: 'hm-daysDetail',
            title: `${activeDay}: ${Number(activeRow[series] ?? 0).toLocaleString('en-US')}`,
          }, detailFormatter(activeRow))
          : null),
      h('div', { className: 'hm-daysBars' },
        safeRows.map((row) => {
          const value = Number(row[series] ?? 0)
          const height = Math.round((value / max) * 100)
          const day = String(row.day ?? '')
          const shortDay = day.slice(5)
          const active = day === activeDay
          return h('button', {
            key: `${series}-${day}`,
            type: 'button',
            className: 'hm-daysBar',
            'data-active': active ? 'true' : 'false',
            'aria-pressed': active ? 'true' : 'false',
            'aria-label': `${day} ${detailFormatter(row)}`,
            title: `${day}: ${formatTokens(value)}`,
            onClick: () => { onSelectDay(day) },
          },
          h('span', { className: 'hm-daysTrack' },
            active && value > 0 ? h('span', { className: 'hm-daysVal' }, formatTokens(value)) : null,
            h('span', { className: 'hm-daysFill', style: { height: `${Math.max(value > 0 ? 8 : 2, height)}%` } })),
          h('span', { className: 'hm-daysLabel' }, shortDay))
        })))
  }

  const formatRecallDayDetail = (row) => {
    const day = String(row.day ?? '').slice(5)
    const tokens = formatTokens(row.tokens ?? 0)
    const turns = asNumber(row.turns)
    const items = asNumber(row.items)
    return t('usage.dayRecallDetail', { day, tokens, turns, items })
  }

  const formatWriteDayDetail = (row) => {
    const day = String(row.day ?? '').slice(5)
    const tokens = formatTokens(row.total ?? 0)
    const writes = asNumber(row.writes)
    return t('usage.dayWriteDetail', { day, tokens, writes })
  }

  const renderBridgeUsage = () => {
    const usage = status?.context ?? null
    const row = (label, value, hint, exact) => h('div', {
      className: 'hm-usageCell',
      title: exact === undefined ? undefined : `${exact}`,
    },
    h('span', { className: 'hm-usageLabel' }, label),
    h('strong', { className: 'hm-usageValue' }, value),
    hint ? h('span', { className: 'hm-usageHint' }, hint) : null)
    const days = Array.isArray(status?.usageDays?.days) ? status.usageDays.days : null
    return h('section', { className: 'hm-card' },
      h('div', { className: 'hm-cardHead' },
        h('h2', { className: 'hm-h2' }, t('bridge.usageTitle'))),
      h('div', { className: 'hm-usageGrid' },
        row(t('usage.recalls'), String(usage?.turns ?? 0), t('usage.recallsHint')),
        row(t('usage.items'), String(usage?.totalItems ?? 0), t('usage.itemsHint')),
        row(t('usage.tokens'), formatTokens(usage?.totalTokens ?? 0), t('usage.tokensHint'), `${usage?.totalTokens ?? 0}`)),
      days
        ? renderInteractiveDayChart(days, 'tokens', selectedRecallDay, setSelectedRecallDay, t('usage.daysRecalls'), formatRecallDayDetail)
        : null)
  }

  const renderEngineBody = () => [
    renderBackendModeCard(),
    renderUsage(),
    renderEngine(),
    renderDiagnostics(),
    renderActivity(),
  ]

  React.useEffect(() => {
    if (masterOff || bridgeMode || tab !== 'data') return undefined
    void loadSnapshots()
    return undefined
  }, [tab, masterOff, bridgeMode, refreshTick])

  const copyDataDirPath = async () => {
    const dir = dataDirPath(status)
    if (dir === '') return
    const ok = await copyToClipboard(dir)
    if (!ok) return
    setDataDirCopied(true)
    if (dataDirCopyTimer.current !== null) clearTimeout(dataDirCopyTimer.current)
    dataDirCopyTimer.current = setTimeout(() => {
      dataDirCopyTimer.current = null
      setDataDirCopied(false)
    }, COPY_FEEDBACK_MS)
  }

  const copyInlineSnapshotPath = async (itemPath) => {
    if (!itemPath) return
    const ok = await copyToClipboard(itemPath)
    if (!ok) return
    setSnapshotRowCopied(itemPath)
    if (snapshotRowCopyTimer.current !== null) clearTimeout(snapshotRowCopyTimer.current)
    snapshotRowCopyTimer.current = setTimeout(() => {
      snapshotRowCopyTimer.current = null
      setSnapshotRowCopied('')
    }, COPY_FEEDBACK_MS)
  }

  const renderStorageOverviewCard = () => {
    const dir = dataDirPath(status)
    const size = dataDirSize(status)
    const counts = status?.counts ?? null
    const personalN = asNumber(counts?.personal)
    const projectN = asNumber(counts?.project)
    const sessionN = asNumber(counts?.session)
    const totalN = personalN + projectN + sessionN
    const emb = status?.embedding ?? {}
    const embText = emb.mode === 'remote'
      ? `${emb.model || t('diag.remote')} (${Number(emb.dims) || 1536}d)`
      : `${t('diag.local')} ONNX (384d)`
    const sdkVer = sidecar?.sdkVersion || sidecar?.targetSdkVersion || ''
    return h('section', { className: 'hm-card' },
      h('div', { className: 'hm-cardHead' },
        h('h2', { className: 'hm-h2' }, t('storage.title')),
        size !== '' ? h(ui.Tag, { tone: 'neutral' }, size) : null),
      dir !== ''
        ? h('div', { className: 'hm-storagePathRow' },
          h('span', { className: 'hm-storagePathText', title: dir }, dir),
          h(ui.Button, {
            size: 'sm',
            variant: 'ghost',
            onClick: () => { void copyDataDirPath() },
          }, dataDirCopied ? `✓ ${t('row.copied')}` : t('storage.copyDir')))
        : null,
      h('dl', { className: 'hm-grid' },
        h('div', { className: 'hm-field' },
          h('span', { className: 'hm-fieldLabel' }, t('storage.tierBreakdown')),
          h('span', { className: 'hm-fieldValue' },
            t('storage.tierSummary', { personal: personalN, project: projectN, session: sessionN, total: totalN }))),
        h('div', { className: 'hm-field' },
          h('span', { className: 'hm-fieldLabel' }, t('storage.engineSpec')),
          h('span', { className: 'hm-fieldValue hm-mono' },
            `SQLite + Chroma · ${embText}`)),
        sdkVer !== ''
          ? h('div', { className: 'hm-field' },
            h('span', { className: 'hm-fieldLabel' }, t('diag.sdkVersion')),
            h('span', { className: 'hm-fieldValue hm-mono' }, `hy-memory v${sdkVer}`))
          : null,
        status?.maintenance?.at
          ? h('div', { className: 'hm-field' },
            h('span', { className: 'hm-fieldLabel' }, t('diag.maintenance')),
            h('span', { className: 'hm-fieldValue' },
              t('diag.maintenanceValue', {
                time: timeText(t, status.maintenance.at, now),
                n: asNumber(status.maintenance.merged),
              })))
          : null))
  }

  const renderSnapshotCard = () => h('section', { className: 'hm-card' },
    h('div', { className: 'hm-cardHead' },
      h('h2', { className: 'hm-h2' }, t('snapshot.cardTitle')),
      snapshotItems.length > 0 ? h('span', { className: 'hm-meta' }, t('count.items', { n: snapshotItems.length })) : null),
    h('div', { className: 'hm-dupeRow' },
      h(ui.Button, {
        size: 'sm',
        variant: 'outline',
        className: 'hm-btnStable-wide',
        disabled: snapshotBusy !== '',
        onClick: () => { void exportSnapshot() },
      }, snapshotBusy === 'export' ? t('snapshot.exporting') : snapshotSaved ? `✓ ${t('snapshot.exportedBtn')}` : t('snapshot.export')),
      h(ui.Button, {
        size: 'sm',
        variant: 'outline',
        disabled: snapshotBusy !== '',
        onClick: () => { openSnapshotModal() },
      }, t('snapshot.import')),
      snapshotNotice !== '' || (snapshotError !== '' && !snapshotOpen)
        ? h('span', { className: 'hm-inlineAction' },
          h('span', {
            className: `hm-dupeHint${snapshotError !== '' && !snapshotOpen ? ' hm-error' : ''}`,
            role: 'status',
          }, snapshotError !== '' && !snapshotOpen ? snapshotError : snapshotNotice),
          snapshotExportedPath !== '' && snapshotError === ''
            ? h(ui.Button, {
              size: 'sm',
              variant: 'ghost',
              onClick: () => { void copySnapshotPath() },
            }, snapshotPathCopied ? `✓ ${t('row.copied')}` : t('snapshot.copyPath'))
            : null)
        : null),
    snapshotLoading && snapshotItems.length === 0
      ? h('p', { className: 'hm-muted' }, t('common.loading'))
      : snapshotItems.length > 0
        ? h('div', { className: 'hm-snapshotInline' },
          snapshotItems.slice(0, 5).map((item) => h('div', { key: item.path, className: 'hm-snapshotRow' },
            h('div', { className: 'hm-snapshotRowMain' },
              h('span', { className: 'hm-snapshotRowName', title: item.path }, item.name || item.path),
              h('span', { className: 'hm-snapshotMeta' },
                t('snapshot.itemSummary', {
                  n: asNumber(item.count),
                  size: formatBytes(asNumber(item.bytes)),
                  dims: asNumber(item.embeddingDims) || '?',
                }),
                item.exportedAt ? ` · ${timeText(t, item.exportedAt, now)}` : '')),
            h('div', { className: 'hm-snapshotRowActions' },
              h(ui.Button, {
                size: 'sm',
                variant: 'ghost',
                onClick: () => { void copyInlineSnapshotPath(item.path) },
              }, snapshotRowCopied === item.path ? `✓ ${t('row.copied')}` : t('row.copy')),
              h(ui.Button, {
                size: 'sm',
                variant: 'outline',
                onClick: () => {
                  setSnapshotPath(item.path)
                  openSnapshotModal()
                },
              }, t('snapshot.restoreThis'))))))
        : h('p', { className: 'hm-muted' },
          snapshotDir !== '' ? `${t('snapshot.recentEmpty')} (${snapshotDir})` : t('snapshot.recentEmpty')))

  const renderDangerCard = () => h('section', { className: 'hm-card hm-dangerCard' },
    h('div', { className: 'hm-cardHead' },
      h('h2', { className: 'hm-h2' }, t('danger.title'))),
    h('div', { className: 'hm-dangerList' },
      h('div', { className: 'hm-dangerItem' },
        h('div', { className: 'hm-dangerItemText' },
          h('strong', null, t('danger.purgeTitle')),
          h('span', null, t('danger.purgeDesc'))),
        h(ui.Button, {
          size: 'sm',
          variant: 'outline',
          className: 'hm-dangerAction hm-btnStable',
          disabled: purgeBusy !== '',
          onClick: () => {
            setPurgeText('')
            setPurgeError('')
            setPurgeDone(null)
            setPurgeOpen(true)
          },
        }, purgeBusy !== '' ? t('purge.busy') : t('purge.action'))),
      h('div', { className: 'hm-dangerItem' },
        h('div', { className: 'hm-dangerItemText' },
          h('strong', null, t('danger.eraseTitle')),
          h('span', null, t('danger.eraseDesc'))),
        h(ui.Button, {
          size: 'sm',
          variant: 'outline',
          className: 'hm-dangerAction hm-btnStable',
          disabled: eraseBusy,
          onClick: () => { void openErase() },
        }, t('erase.action')))),
    purgeHint() !== ''
      ? h('p', {
        className: `hm-dupeHint${purgeError !== '' ? ' hm-error' : ''}`,
        role: 'status',
      }, purgeHint())
      : null)

  const renderDataBody = () => [
    renderStorageOverviewCard(),
    renderSnapshotCard(),
    renderMemhub(),
    renderDangerCard(),
  ]

  const renderDeleteModal = () => h(ui.Modal, {
    open: deleteTarget !== null,
    onClose: () => {
      if (deleting) return
      setDeleteTarget(null)
      setDeleteError('')
    },
    title: t('row.confirmDelete.title'),
    closeLabel: t('common.close'),
    footer: h('div', { className: 'hm-row' },
      h(ui.Button, {
        size: 'sm', variant: 'ghost', 'data-modal-autofocus': '',
        onClick: () => { setDeleteTarget(null); setDeleteError('') },
      }, t('row.confirmDelete.cancel')),
      h(ui.Button, { size: 'sm', variant: 'primary', disabled: deleting, onClick: confirmDelete },
        deleting ? t('common.loading') : t('row.confirmDelete.confirm'))),
  },
  deleteTarget !== null
    ? h('p', { className: 'hm-muted' }, t('row.confirmDelete.body', { tier: tierLabel(t, deleteTarget.tier) }))
    : null,
  deleteError !== '' ? h('p', { className: 'hm-error' }, t('row.deleteFailed', { message: deleteError })) : null)

  const renderWhyModal = () => {
    const result = why?.result ?? null
    const found = result !== null && result.found === true
    const fields = []
    if (found) {
      fields.push(h('div', { key: 'query', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('why.query')),
        h('span', { className: 'hm-fieldValue hm-mono' }, String(result.query ?? ''))))
      fields.push(h('div', { key: 'tier', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('why.tier')),
        h('span', { className: 'hm-fieldValue' }, tierLabel(t, String(result.tier ?? '')))))
      const score = asNumber(result.score)
      fields.push(h('div', { key: 'score', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('why.score')),
        h('span', { className: 'hm-fieldValue' }, Number.isFinite(score) ? score.toFixed(3) : String(result.score ?? ''))))
      fields.push(h('div', { key: 'rank', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('why.rank')),
        h('span', { className: 'hm-fieldValue' }, `#${asNumber(result.rank)}`)))
      fields.push(h('div', { key: 'at', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('why.at')),
        h('span', { className: 'hm-fieldValue' }, timeText(t, result.at, now))))
      const usage = String(result.usage ?? '')
      if (usage !== '') {
        const usageKey = `why.usage.${usage}`
        const usageText = t(usageKey)
        fields.push(h('div', { key: 'usage', className: 'hm-field' },
          h('span', { className: 'hm-fieldLabel' }, t('why.usage')),
          h('span', { className: 'hm-fieldValue' }, usageText === usageKey ? usage : usageText)))
      }
      const sourceKey = `why.source.${String(result.source ?? '')}`
      const sourceText = t(sourceKey)
      fields.push(h('div', { key: 'source', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('why.source')),
        h('span', { className: 'hm-fieldValue' }, sourceText === sourceKey ? String(result.source ?? '') : sourceText)))
    }
    let body
    if (whyLoading) {
      body = h('p', { className: 'hm-muted', role: 'status' }, t('common.loading'))
    } else if (whyError !== '') {
      body = h('p', { className: 'hm-error', role: 'alert' }, t('why.failed', { message: whyError }))
    } else if (found) {
      body = h('dl', { className: 'hm-grid' }, fields)
    } else {
      body = h('p', { className: 'hm-muted' }, t('why.never'))
    }
    return h(ui.Modal, {
      open: why !== null,
      onClose: () => { setWhy(null); setWhyError('') },
      title: t('why.title'),
      closeLabel: t('common.close'),
      footer: h('div', { className: 'hm-row' },
        h(ui.Button, {
          size: 'sm', variant: 'ghost', 'data-modal-autofocus': '',
          onClick: () => { setWhy(null); setWhyError('') },
        }, t('common.close'))),
    },
    why !== null ? h('p', { className: 'hm-muted' }, why.title) : null,
    body)
  }

  const openErase = async () => {
    setEraseText('')
    setEraseError('')
    setEraseUsage(null)
    setEraseOpen(true)
    try {
      const usage = await api.dataUsage()
      setEraseUsage(usage ?? null)
    } catch {}
  }

  const confirmErase = async () => {
    if (eraseBusy) return
    setEraseBusy(true)
    setEraseError('')
    try {
      await api.erase(eraseUsage?.bytes ?? 0)
      setEraseOpen(false)
      // The plugin has just deleted its own settings and data; a reload is the
      // only honest way to show the empty state.
      window.location?.reload?.()
    } catch (error) {
      setEraseError(errorMessage(error))
    } finally {
      setEraseBusy(false)
    }
  }

  const loadSnapshots = async () => {
    setSnapshotLoading(true)
    try {
      const data = await api.snapshotList()
      const items = asArray(data?.items)
      setSnapshotItems(items)
      if (typeof data?.dir === 'string') setSnapshotDir(data.dir)
      if (snapshotPath.trim() === '' && items.length > 0 && typeof items[0]?.path === 'string') {
        setSnapshotPath(items[0].path)
      }
    } catch {
      setSnapshotItems([])
    } finally {
      setSnapshotLoading(false)
    }
  }

  const openSnapshotModal = () => {
    setSnapshotError('')
    setSnapshotOpen(true)
    void loadSnapshots()
  }

  const copySnapshotPath = async () => {
    if (snapshotExportedPath === '') return
    const ok = await copyToClipboard(snapshotExportedPath)
    if (!ok) return
    setSnapshotPathCopied(true)
    if (snapshotCopyTimer.current !== null) clearTimeout(snapshotCopyTimer.current)
    snapshotCopyTimer.current = setTimeout(() => { setSnapshotPathCopied(false) }, COPY_FEEDBACK_MS)
  }

  const exportSnapshot = async () => {
    if (snapshotBusy !== '') return
    setSnapshotBusy('export')
    setSnapshotSaved(false)
    setSnapshotError('')
    setSnapshotNotice('')
    setSnapshotExportedPath('')
    setSnapshotPathCopied(false)
    if (snapshotSavedTimer.current !== null) {
      clearTimeout(snapshotSavedTimer.current)
      snapshotSavedTimer.current = null
    }
    try {
      const data = await api.snapshotExport({ includeEmbeddings: true })
      const path = String(data?.path ?? '')
      setSnapshotNotice(t('snapshot.exported', {
        n: asNumber(data?.count),
        size: formatBytes(asNumber(data?.bytes)),
        path,
      }))
      if (path !== '') {
        setSnapshotExportedPath(path)
        setSnapshotPath(path)
      }
      setSnapshotSaved(true)
      void loadSnapshots()
      snapshotSavedTimer.current = setTimeout(() => {
        snapshotSavedTimer.current = null
        setSnapshotSaved(false)
      }, ACTION_FEEDBACK_MS)
    } catch (error) {
      setSnapshotError(errorMessage(error))
    } finally {
      setSnapshotBusy('')
    }
  }

  const importSnapshot = async () => {
    if (snapshotBusy !== '') return
    const target = snapshotPath.trim()
    if (!target) {
      setSnapshotError(t('snapshot.pathRequired'))
      return
    }
    setSnapshotBusy('import')
    setSnapshotError('')
    setSnapshotNotice('')
    setSnapshotExportedPath('')
    try {
      const data = await api.snapshotImport({ path: target, requireEmpty: !snapshotMerge })
      setSnapshotOpen(false)
      setSnapshotNotice(t('snapshot.imported', {
        n: asNumber(data?.imported),
        reEmbedded: asNumber(data?.reEmbedded),
      }))
      refresh()
    } catch (error) {
      const code = error?.code ?? ''
      setSnapshotError(
        code === 'snapshot_target_not_empty'
          ? t('snapshot.error.notEmpty')
          : code === 'snapshot_missing'
            ? t('snapshot.error.missing')
            : code === 'embedding_mismatch'
              ? t('snapshot.error.embeddingMismatch')
              : code === 'snapshot_user_mismatch'
                ? t('snapshot.error.userMismatch')
                : errorMessage(error),
      )
    } finally {
      setSnapshotBusy('')
    }
  }

  const renderSnapshotModal = () => h(ui.Modal, {
    open: snapshotOpen,
    onClose: () => { if (snapshotBusy === '') { setSnapshotOpen(false); setSnapshotError('') } },
    title: t('snapshot.importTitle'),
    closeLabel: t('common.close'),
    footer: h('div', { className: 'hm-row' },
      h(ui.Button, {
        size: 'sm', variant: 'ghost', 'data-modal-autofocus': '',
        onClick: () => { setSnapshotOpen(false); setSnapshotError('') },
      }, t('row.confirmDelete.cancel')),
      h(ui.Button, {
        size: 'sm', variant: 'primary',
        disabled: snapshotBusy !== '' || snapshotPath.trim() === '',
        onClick: () => { void importSnapshot() },
      }, snapshotBusy === 'import' ? t('snapshot.importing') : t('snapshot.importConfirm'))),
  },
  h('p', { className: 'hm-muted' }, t('snapshot.importBody')),
  h('div', { className: 'hm-field' },
    h('span', { className: 'hm-fieldLabel' }, t('snapshot.recentLabel')),
    snapshotLoading
      ? h('p', { className: 'hm-muted' }, t('common.loading'))
      : snapshotItems.length === 0
        ? h('p', { className: 'hm-muted' }, t('snapshot.recentEmpty'))
        : h('div', { className: 'hm-snapshotList', role: 'listbox', 'aria-label': t('snapshot.recentLabel') },
          snapshotItems.map((item) => {
            const selected = snapshotPath.trim() === item.path
            const stamp = item.exportedAt ? timeText(t, Date.parse(item.exportedAt) || item.mtimeMs, Date.now()) : ''
            return h('button', {
              key: item.path,
              type: 'button',
              role: 'option',
              'aria-selected': selected,
              'data-selected': selected ? 'true' : 'false',
              className: 'hm-snapshotOption',
              disabled: snapshotBusy !== '',
              onClick: () => { setSnapshotPath(item.path); setSnapshotError('') },
            },
            h('span', { className: 'hm-mono' }, item.name),
            h('span', { className: 'hm-snapshotMeta' },
              h('span', null, t('snapshot.itemSummary', {
                n: asNumber(item.count),
                size: formatBytes(asNumber(item.bytes)),
              })),
              item.sdkVersion ? h('span', null, `SDK ${item.sdkVersion}`) : null,
              stamp !== '' ? h('span', null, stamp) : null))
          }))),
  h('label', { className: 'hm-field hm-purgeField' },
    h('span', { className: 'hm-fieldLabel' }, t('snapshot.pathLabel')),
    h('span', { className: 'hm-inputWrap' },
      h('input', {
        type: 'text',
        className: 'hm-input',
        value: snapshotPath,
        disabled: snapshotBusy !== '',
        placeholder: t('snapshot.pathPlaceholder'),
        'aria-label': t('snapshot.pathLabel'),
        onChange: (event) => setSnapshotPath(String(event.target.value ?? '')),
      }))),
  h('label', { className: 'hm-captureToggle' },
    h('input', {
      type: 'checkbox',
      className: 'hm-captureCheck',
      checked: snapshotMerge,
      disabled: snapshotBusy !== '',
      onChange: (event) => setSnapshotMerge(event.target.checked),
    }),
    t('snapshot.allowNonEmpty')),
  snapshotError !== '' ? h('p', { className: 'hm-error', role: 'alert' }, snapshotError) : null)

  const formatBytes = (bytes) => {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
    const units = ['B', 'KB', 'MB', 'GB']
    let value = bytes
    let unit = 0
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024
      unit += 1
    }
    return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`
  }

  const renderEraseModal = () => h(ui.Modal, {
    open: eraseOpen,
    onClose: () => { if (!eraseBusy) { setEraseOpen(false); setEraseText('') } },
    title: t('erase.title'),
    closeLabel: t('common.close'),
    footer: h('div', { className: 'hm-row' },
      h(ui.Button, {
        size: 'sm', variant: 'ghost', 'data-modal-autofocus': '',
        onClick: () => { setEraseOpen(false); setEraseText('') },
      }, t('row.confirmDelete.cancel')),
      h(ui.Button, {
        size: 'sm',
        variant: 'outline',
        className: 'hm-dangerAction',
        disabled: eraseBusy || eraseText.trim() !== 'ERASE' || eraseUsage === null,
        onClick: () => { void confirmErase() },
      }, eraseBusy ? t('erase.busy') : t('erase.confirm'))),
  },
  h('p', { className: 'hm-muted' }, t('erase.body')),
  h('p', { className: 'hm-muted' },
    eraseUsage === null
      ? t('erase.measuring')
      : t('erase.usage', { size: formatBytes(eraseUsage.bytes), path: eraseUsage.path })),
  h('label', { className: 'hm-field hm-purgeField' },
    h('span', { className: 'hm-fieldLabel' }, t('erase.hint')),
    h('span', { className: 'hm-inputWrap' },
      h('input', {
        type: 'text',
        className: 'hm-input',
        value: eraseText,
        disabled: eraseBusy,
        placeholder: 'ERASE',
        onChange: (event) => setEraseText(String(event.target.value ?? '')),
      }))),
  eraseError !== '' ? h('p', { className: 'hm-error' }, eraseError) : null)

  const renderPurgeModal = () => h(ui.Modal, {
    open: purgeOpen,
    onClose: () => {
      if (purgeBusy !== '') return
      setPurgeOpen(false)
      setPurgeText('')
      setPurgeError('')
    },
    title: t('purge.title'),
    closeLabel: t('common.close'),
    footer: h('div', { className: 'hm-row' },
      h(ui.Button, {
        size: 'sm', variant: 'ghost', 'data-modal-autofocus': '',
        onClick: () => { setPurgeOpen(false); setPurgeText(''); setPurgeError('') },
      }, t('row.confirmDelete.cancel')),
      h(ui.Button, {
        size: 'sm',
        variant: 'outline',
        className: 'hm-dangerAction',
        disabled: purgeBusy !== '' || purgeText.trim() !== 'PURGE',
        onClick: () => { void confirmPurge() },
      }, purgeBusy !== '' ? t('purge.busy') : t('purge.confirm'))),
  },
  h('p', { className: 'hm-muted' }, t('purge.body', { n: memoryTotal() ?? 0 })),
  h('label', { className: 'hm-field hm-purgeField' },
    h('span', { className: 'hm-fieldLabel' }, t('purge.hint')),
    h('span', { className: 'hm-inputWrap' },
      h('input', {
        type: 'text',
        className: 'hm-input',
        value: purgeText,
        placeholder: 'PURGE',
        'aria-label': t('purge.hint'),
        onChange: (event) => { setPurgeText(event.target.value) },
      }))),
  purgeError !== '' ? h('p', { className: 'hm-error', role: 'alert' }, t('purge.failed', { message: purgeError })) : null)

  const renderDupeModal = () => h(ui.Modal, {
    open: dupeOpen && dupeScan !== null,
    onClose: () => {
      if (dupeBusy === 'merge') return
      setDupeOpen(false)
      setDupeScan(null)
      setDupeError('')
    },
    title: t('dupes.confirm.title'),
    closeLabel: t('common.close'),
    footer: h('div', { className: 'hm-row' },
      h(ui.Button, {
        size: 'sm', variant: 'ghost', 'data-modal-autofocus': '',
        onClick: () => { setDupeOpen(false); setDupeScan(null); setDupeError('') },
      }, t('row.confirmDelete.cancel')),
      h(ui.Button, { size: 'sm', variant: 'primary', disabled: dupeBusy === 'merge', onClick: () => { void applyMerge() } },
        dupeBusy === 'merge' ? t('dupes.merging') : t('dupes.confirm.confirm'))),
  },
  dupeScan !== null
    ? h('p', { className: 'hm-muted' }, t('dupes.confirm.body', {
      rows: dupeScan.total,
      groups: dupeScan.groups.length,
    }))
    : null,
  dupeError !== '' ? h('p', { className: 'hm-error' }, t('dupes.failed', { message: dupeError })) : null)

  const renderForgetModal = () => h(ui.Modal, {
    open: forgetTarget !== null,
    onClose: () => {
      if (forgetting) return
      setForgetTarget(null)
      setForgetError('')
    },
    title: t('row.confirmForget.title'),
    closeLabel: t('common.close'),
    footer: h('div', { className: 'hm-row' },
      h(ui.Button, {
        size: 'sm', variant: 'ghost', 'data-modal-autofocus': '',
        onClick: () => { setForgetTarget(null); setForgetError('') },
      }, t('row.confirmDelete.cancel')),
      h(ui.Button, { size: 'sm', variant: 'primary', disabled: forgetting, onClick: confirmForget },
        forgetting ? t('common.loading') : t('row.confirmForget.confirm'))),
  },
  forgetTarget !== null
    ? h('p', { className: 'hm-muted' }, t('row.confirmForget.body'))
    : null,
  forgetError !== '' ? h('p', { className: 'hm-error' }, t('row.forgetFailed', { message: forgetError })) : null)

  // The activity poll lives in ActivityPanel; the section only seats it, so a
  // tick never re-renders the lists, the search box or an open inline editor.
  const renderActivity = () => h(ActivityPanel, { t })

  // Diagnostics keeps the one field that must be visible — the sidecar state —
  // plus its toggle; model, embedder, mode, scene and paths are one disclosure
  // away.
  const renderDiagnostics = () => {
    const model = status?.model ?? null
    const embedding = status?.embedding ?? null
    const dir = dataDirPath(status)
    const size = dataDirSize(status)
    const modelText = model?.ready
      ? [model.provider, model.model].filter(Boolean).join(' / ') || t('diag.ready')
      : t('diag.notReady')
    const embeddingText = `${embedding?.mode === 'remote' ? t('diag.remote') : embedding?.mode === 'local' ? t('diag.local') : embedding?.mode ?? t('diag.unknown')} · ${embedding?.ready ? t('diag.ready') : t('diag.notReady')}`
    const details = [
      h('div', { key: 'model', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('diag.model')),
        h('span', { className: 'hm-fieldValue' }, modelText)),
      h('div', { key: 'embedding', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('diag.embedding')),
        h('span', { className: 'hm-fieldValue' }, embeddingText)),
      h('div', { key: 'mode', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('diag.mode')),
        h('span', { className: 'hm-fieldValue' }, status?.mode ?? t('diag.unknown'))),
      ...(sidecar?.sdkVersion || sidecar?.targetSdkVersion
        ? [h('div', { key: 'sdkVersion', className: 'hm-field' },
          h('span', { className: 'hm-fieldLabel' }, t('diag.sdkVersion')),
          h('span', { className: 'hm-fieldValue hm-mono' },
            sidecar?.sdkVersion && sidecar?.targetSdkVersion && sidecar.sdkVersion !== sidecar.targetSdkVersion
              ? `${sidecar.sdkVersion} (target ${sidecar.targetSdkVersion})`
              : sidecar?.sdkVersion || sidecar?.targetSdkVersion))]
        : []),
      h('div', { key: 'scene', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('diag.scene')),
        h('span', { className: 'hm-fieldValue' }, status?.scene ?? t('diag.unknown'))),
      h('div', { key: 'project', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('diag.project')),
        h('span', { className: 'hm-fieldValue' },
          status?.project?.title || (projectKey !== '' ? shortId(projectKey) : t('diag.unknown')))),
      h('div', { key: 'session', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('diag.session')),
        h('span', { className: 'hm-fieldValue hm-mono' }, status?.session?.title || (currentSessionId !== '' ? currentSessionId : t('diag.unknown')))),
    ]
    if (dir !== '') {
      details.push(h('div', { key: 'dir', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('diag.dataDir')),
        h('span', { className: 'hm-fieldValue hm-mono' }, dir)))
    }
    if (size !== '') {
      details.push(h('div', { key: 'size', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('diag.dataSize')),
        h('span', { className: 'hm-fieldValue' }, size)))
    }
    // Real engine numbers: aggregate counts come from the SDK, load from its
    // metrics collector. Both were already reachable; they were simply never
    // shown.
    const engineStats = status?.engineStats ?? null
    const engineMetrics = status?.engineMetrics ?? null
    if (engineStats && typeof engineStats.total === 'number') {
      const scenes = engineStats.scenes && typeof engineStats.scenes === 'object' ? engineStats.scenes : {}
      details.push(h('div', { key: 'engineTotal', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('diag.engineTotal')),
        h('span', { className: 'hm-fieldValue hm-mono' }, `${engineStats.total}`)))
      for (const [name, value] of Object.entries(scenes)) {
        details.push(h('div', { key: `scene-${name}`, className: 'hm-field' },
          h('span', { className: 'hm-fieldLabel' }, t('diag.engineScene', { scene: name })),
          h('span', { className: 'hm-fieldValue hm-mono' }, `${value?.count ?? 0}`)))
      }
    }
    if (engineMetrics && engineMetrics.requests) {
      const requests = engineMetrics.requests
      const latency = engineMetrics.avg_latency_ms ?? {}
      details.push(h('div', { key: 'engineReq', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('diag.engineRequests')),
        h('span', { className: 'hm-fieldValue hm-mono' },
          t('diag.engineRequestValue', {
            done: requests.completed ?? 0,
            failed: requests.failed ?? 0,
            active: requests.active_sys1 ?? 0,
          }))))
      if (Number.isFinite(Number(latency.sys1_workflow_ms))) {
        details.push(h('div', { key: 'engineLatency', className: 'hm-field' },
          h('span', { className: 'hm-fieldLabel' }, t('diag.engineLatency')),
          h('span', { className: 'hm-fieldValue hm-mono' }, `${Math.round(Number(latency.sys1_workflow_ms))} ms`)))
      }
    }
    if (status?.maintenance?.at) {
      details.push(h('div', { key: 'maintenance', className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('diag.maintenance')),
        h('span', { className: 'hm-fieldValue' },
          t('diag.maintenanceValue', {
            time: timeText(t, status.maintenance.at, Date.now()),
            n: asNumber(status.maintenance.merged),
          }))))
    }
    const totalCount = memoryTotal()
    const context = status?.context ?? null
    const pending = Number.isFinite(Number(status?.capture?.pending)) ? Number(status.capture.pending) : null
    const memoryTokens = asNumber(context?.memoryTokens)
    const totalTokens = asNumber(context?.totalTokens)
    return h('section', { className: 'hm-card' },
      h('div', { className: 'hm-cardHead' },
        h('h2', { className: 'hm-h2' }, t('diag.title')),
        h(ui.Button, {
          size: 'sm', variant: 'ghost',
          onClick: () => { setDiagOpen((value) => !value) },
        }, diagOpen ? t('common.hideDetails') : t('common.details'))),
      h('div', { className: 'hm-field' },
        h('span', { className: 'hm-fieldLabel' }, t('diag.sidecar')),
        h('span', { className: 'hm-fieldValue' },
          h(ui.StateDot, { state: dotState(sidecar?.state) }),
          sidecarStateLabel(t, sidecar),
          sidecar?.port ? h('span', { className: 'hm-mono' }, `:${sidecar.port}`) : null)),
      (sidecar?.upgradeError || (sidecar?.sdkVersion && sidecar?.targetSdkVersion && sidecar.sdkVersion !== sidecar.targetSdkVersion))
        ? h('div', { className: 'hm-upgradeNotice', role: 'status' },
          h('span', { title: sidecar?.upgradeError || undefined },
            sidecar?.upgradeError
              ? t('diag.sdkUpgradeFailed', {
                current: sidecar?.sdkVersion || t('diag.unknown'),
                target: sidecar?.targetSdkVersion || '',
                error: sidecar.upgradeError,
              })
              : t('diag.sdkBehind', {
                current: sidecar?.sdkVersion || t('diag.unknown'),
                target: sidecar?.targetSdkVersion || '',
              })),
          h(ui.Button, {
            size: 'sm',
            variant: 'outline',
            disabled: starting,
            onClick: startSidecar,
          }, starting ? t('banner.starting') : t('diag.sdkRetryUpgrade')))
        : null,
      totalCount !== null
        ? h('p', { className: 'hm-countLine' }, t('counts.total', { n: totalCount }))
        : null,
      context !== null && (memoryTokens > 0 || totalTokens > 0)
        ? h('p', { className: 'hm-contextLine' }, t('diag.memoryTokens', { round: memoryTokens, total: totalTokens }))
        : null,
      pending !== null && pending > 0
        ? h('p', { className: 'hm-contextLine hm-pending' }, `${t('diag.pending', { n: pending })} · ${t('diag.pendingHint')}`)
        : null,

      h('div', { className: 'hm-dupeRow' },
        h(ui.Button, {
          size: 'sm',
          variant: 'outline',
          className: 'hm-btnStable',
          disabled: dupeBusy !== '',
          onClick: () => { void scanDuplicates() },
        }, dupeBusy === 'scan' ? t('dupes.scanning') : t('dupes.action')),
        dupeHint() !== ''
          ? h('span', {
            className: `hm-dupeHint${dupeError !== '' ? ' hm-error' : ''}`,
            role: 'status',
          }, dupeHint())
          : null),
      diagOpen ? h('dl', { className: 'hm-grid' }, details) : null,
      diagOpen
        ? h('div', { className: 'hm-diagRawActions' },
          h(ui.Button, {
            size: 'sm',
            variant: 'outline',
            className: 'hm-btnStable-wide',
            onClick: () => {
              void copyToClipboard(JSON.stringify(status, null, 2)).then((ok) => {
                if (!ok) return
                setDiagCopied(true)
                if (diagCopyTimer.current !== null) clearTimeout(diagCopyTimer.current)
                diagCopyTimer.current = setTimeout(() => {
                  diagCopyTimer.current = null
                  setDiagCopied(false)
                }, COPY_FEEDBACK_MS)
              })
            },
          }, diagCopied ? `✓ ${t('row.copied')}` : t('diag.copyJson')),
          h(ui.Button, {
            size: 'sm',
            variant: 'ghost',
            onClick: () => { setDiagRawOpen((value) => !value) },
          }, diagRawOpen ? t('diag.hideRaw') : t('diag.showRaw')))
        : null,
      diagOpen && diagRawOpen ? h('pre', { className: 'hm-pre' }, JSON.stringify(status, null, 2)) : null)
  }

  // The engine is its own card: model choice and budget knobs are configuration,
  // not diagnostics, and the model field states explicitly whether it follows
  // the DSH default or pins a model.
  // Usage answers "what is the memory engine actually spending, and on which
  // model" — the same question the reference screenshot's usage page answers for
  // API calls. Values come from status.context (recall accounting) and
  // status.modelHealth (is the configured model answering).
  /**
   * Seven-day bars for recalls and for write cost. Plain divs rather than a
   * chart library: two series, seven points, and a dependency would outweigh it.
   */
  const renderUsageDays = () => {
    const days = status?.usageDays
    if (!days) return null
    return h('div', { className: 'hm-daysGrid' },
      renderInteractiveDayChart(days.days, 'tokens', selectedRecallDay, setSelectedRecallDay, t('usage.daysRecalls'), formatRecallDayDetail),
      renderInteractiveDayChart(days.writes, 'total', selectedWriteDay, setSelectedWriteDay, t('usage.daysWrites'), formatWriteDayDetail))
  }

  const renderUsage = () => {
    const usage = status?.context ?? null
    const write = status?.writeUsage ?? null
    const health = status?.modelHealth ?? null
    // `exact` is the untruncated number, shown on hover: the abbreviation is for
    // scanning, the exact figure is for checking.
    const row = (label, value, hint, exact) => h('div', {
      className: 'hm-usageCell',
      title: exact === undefined ? undefined : `${exact}`,
    },
    h('span', { className: 'hm-usageLabel' }, label),
    h('strong', { className: 'hm-usageValue' }, value),
    hint ? h('span', { className: 'hm-usageHint' }, hint) : null)
    return h('section', { className: 'hm-card' },
      h('div', { className: 'hm-cardHead' },
        h('h2', { className: 'hm-h2' }, t('usage.title'))),
      health && health.healthy === false
        ? h('p', { className: 'hm-error', title: health.lastError || undefined }, modelFailureMessage(t, health))
        : null,
      h('div', { className: 'hm-usageGrid' },
        row(t('usage.recalls'), String(usage?.turns ?? 0), t('usage.recallsHint')),
        row(t('usage.items'), String(usage?.totalItems ?? 0), t('usage.itemsHint')),
        row(t('usage.tokens'), formatTokens(usage?.totalTokens ?? 0), t('usage.tokensHint'), `${usage?.totalTokens ?? 0}`),
        row(t('usage.lexical'), formatTokens(usage?.lexicalTurns ?? 0), t('usage.lexicalHint'), `${usage?.lexicalTurns ?? 0}`)),
      renderUsageDays(usage, write),
      // Writing memory costs tokens too, and the SDK reports the real number
      // per write. Shown separately so memory can be accounted for on its own.
      h('div', { className: 'hm-usageGrid' },
        row(t('usage.writes'), formatTokens(write?.writes ?? 0), t('usage.writesHint'), `${write?.writes ?? 0}`),
        row(t('usage.writeTokens'), formatTokens(write?.total ?? 0), t('usage.writeTokensHint'), `${write?.total ?? 0}`),
        row(t('usage.promptTokens'), formatTokens(write?.prompt ?? 0), t('usage.promptHint'), `${write?.prompt ?? 0}`),
        row(t('usage.completionTokens'), formatTokens(write?.completion ?? 0), t('usage.completionHint'), `${write?.completion ?? 0}`)))
  }

  const enginePickerLabel = () => {
    if (engine === null) return ''
    if (engine.provider === '' && engine.model === '') return t('engine.modelAuto', { model: status?.model?.dshDefault?.model || t('diag.unknown') })
    return engine.model
  }

  const enginePickerItems = () => {
    if (engine === null) return []
    const items = [{ key: '', title: t('engine.modelAuto', { model: status?.model?.dshDefault?.model || t('diag.unknown') }) }]
    const listed = (status?.model?.options ?? []).some((option) => option.provider === engine.provider && option.model === engine.model)
    if (engine.provider !== '' && engine.model !== '' && !listed) {
      items.push({ key: `${engine.provider}\u0000${engine.model}`, title: t('engine.currentOption', { provider: engine.provider, model: engine.model }) })
    }
    for (const option of status?.model?.options ?? []) {
      items.push({ key: `${option.provider}\u0000${option.model}`, title: option.label })
    }
    return items
  }

  const renderEngine = () => {
    if (engine === null) return null
    const options = (status?.model?.options ?? [])
    const pinned = `${engine.provider}\u0000${engine.model}`
    const defaultModel = status?.model?.dshDefault ?? null
    const defaultLabel = defaultModel?.model || t('diag.unknown')
    const activeLabel = engine.provider === '' && engine.model === ''
      ? t('engine.summaryFollow', { model: defaultLabel })
      : t('engine.summaryPinned', { model: engine.model })
    const embSummary = engine.embeddingMode === 'remote'
      ? t('engine.embeddingSummaryRemote', {
        model: engine.embeddingModel || t('diag.unknown'),
        dims: Number(engine.embeddingDims) || 1536,
      })
      : t('engine.embeddingSummaryLocal')
    const embeddingModes = [
      { key: 'local', title: t('engine.embeddingLocal') },
      { key: 'remote', title: t('engine.embeddingRemote') },
    ]
    const engineDirty = engineBaseline !== null && (
      engine.provider !== engineBaseline.provider
      || engine.model !== engineBaseline.model
      || String(engine.maxTokens) !== String(engineBaseline.maxTokens)
      || engine.outputTokenParameter !== engineBaseline.outputTokenParameter
      || String(engine.timeoutMs) !== String(engineBaseline.timeoutMs)
      || String(engine.halfLifeDays) !== String(engineBaseline.halfLifeDays)
      || String(engine.concurrency) !== String(engineBaseline.concurrency)
      || String(engine.maxPerDrain) !== String(engineBaseline.maxPerDrain)
      || String(engine.maxAttempts) !== String(engineBaseline.maxAttempts)
      || (engine.disableReasoning !== false) !== (engineBaseline.disableReasoning !== false)
      || engine.embeddingMode !== engineBaseline.embeddingMode
      || engine.embeddingBaseURL !== engineBaseline.embeddingBaseURL
      || engine.embeddingModel !== engineBaseline.embeddingModel
      || String(engine.embeddingDims) !== String(engineBaseline.embeddingDims)
      || engine.embeddingApiKey !== ''
    )
    const hasCustomAdvanced = Number(engine.maxTokens) !== 4096
      || engine.outputTokenParameter === 'max_completion_tokens'
      || Number(engine.timeoutMs) !== 180000
      || Number(engine.halfLifeDays) !== 30
      || Number(engine.concurrency) !== 2
      || Number(engine.maxPerDrain) !== 8
      || Number(engine.maxAttempts) !== 20
    return h('section', { className: 'hm-card' },
      h('div', { className: 'hm-cardHead' },
        h('h2', { className: 'hm-h2' }, t('engine.title')),
        h(ui.Button, {
          size: 'sm', variant: 'ghost',
          onClick: () => { setEngineOpen((value) => !value) },
        }, engineOpen ? t('common.hideDetails') : t('common.details'))),
      h('p', { className: 'hm-muted' }, `${activeLabel} · ${embSummary}`),
      engineOpen ? h('div', null,
      h('div', { className: 'hm-engineGrid' },
        h('label', { className: 'hm-field', title: t('engine.modelHint') },
          h('span', { className: 'hm-fieldLabel' }, t('engine.model')),
          // A native <select> cannot scroll or ellipsize long model ids the way
          // the shell's dropdowns do, so the same picker the project row uses is
          // reused here.
          h(PickerPill, {
            t,
            icon: 'brain',
            label: enginePickerLabel(),
            title: t('engine.model'),
            ariaLabel: t('engine.model'),
            emptyText: t('engine.modelEmpty'),
            items: enginePickerItems(),
            selected: engine.provider === '' && engine.model === '' ? '' : pinned,
            onSelect: (value) => {
              if (value === '') {
                patchEngine({ provider: '', model: '' })
                return
              }
              const [provider, model] = value.split('\u0000')
              patchEngine({ provider, model })
            },
          })),
        h('label', { className: 'hm-captureToggle', title: t('engine.hint'), style: { alignSelf: 'end', paddingBottom: '6px' } },
          h('input', {
            className: 'hm-captureCheck', type: 'checkbox',
            checked: engine.disableReasoning !== false,
            onChange: (event) => patchEngine({ disableReasoning: event.target.checked }),
          }),
          t('engine.disableReasoning'))),
      h('div', { className: 'hm-engineSection' },
        h('div', { className: 'hm-engineSectionHead' },
          h('strong', { className: 'hm-engineSectionTitle' }, t('engine.embeddingTitle'))),
        h('div', { className: 'hm-field' },
          h('span', { className: 'hm-fieldLabel' }, t('engine.embeddingMode')),
          h(PickerPill, {
            t,
            icon: 'brain',
            label: engine.embeddingMode === 'remote' ? t('engine.embeddingRemote') : t('engine.embeddingLocal'),
            title: t('engine.embeddingMode'),
            ariaLabel: t('engine.embeddingMode'),
            emptyText: '',
            items: embeddingModes,
            selected: engine.embeddingMode === 'remote' ? 'remote' : 'local',
            onSelect: (value) => {
              const nextMode = value === 'remote' ? 'remote' : 'local'
              patchEngine({
                embeddingMode: nextMode,
                embeddingDims: nextMode === 'remote'
                  ? (Number(engine.embeddingDims) === 384 ? 1536 : Number(engine.embeddingDims) || 1536)
                  : 384,
              })
            },
          })),
        engine.embeddingMode === 'remote'
          ? h(React.Fragment, null,
            h('div', { className: 'hm-engineGrid' },
              h('label', { className: 'hm-field' },
                h('span', { className: 'hm-fieldLabel' }, t('engine.embeddingBaseURL')),
                h('span', { className: 'hm-inputWrap' },
                  h('input', {
                    className: 'hm-input',
                    type: 'text',
                    value: engine.embeddingBaseURL,
                    placeholder: 'https://api.openai.com/v1',
                    'aria-label': t('engine.embeddingBaseURL'),
                    onChange: (event) => patchEngine({ embeddingBaseURL: event.target.value }),
                  }))),
              h('label', { className: 'hm-field' },
                h('span', { className: 'hm-fieldLabel' }, t('engine.embeddingModel')),
                h('span', { className: 'hm-inputWrap' },
                  h('input', {
                    className: 'hm-input',
                    type: 'text',
                    value: engine.embeddingModel,
                    placeholder: 'text-embedding-3-small',
                    'aria-label': t('engine.embeddingModel'),
                    onChange: (event) => patchEngine({ embeddingModel: event.target.value }),
                  }))),
              h('label', { className: 'hm-field' },
                h('span', { className: 'hm-fieldLabel' }, t('engine.embeddingApiKey')),
                h('span', { className: 'hm-inputWrap' },
                  h('input', {
                    className: 'hm-input',
                    type: 'password',
                    value: engine.embeddingApiKey,
                    placeholder: engine.embeddingHasApiKey ? t('engine.embeddingApiKeyKept') : 'sk-...',
                    'aria-label': t('engine.embeddingApiKey'),
                    onChange: (event) => patchEngine({ embeddingApiKey: event.target.value }),
                  }))),
              h('label', { className: 'hm-field' },
                h('span', { className: 'hm-fieldLabel' }, t('engine.embeddingDims')),
                h('span', { className: 'hm-inputWrap' },
                  h('input', {
                    className: 'hm-input',
                    type: 'number',
                    min: '64',
                    max: '8192',
                    step: '1',
                    value: engine.embeddingDims,
                    'aria-label': t('engine.embeddingDims'),
                    onChange: (event) => patchEngine({ embeddingDims: event.target.value }),
                  })))),
            h('p', { className: 'hm-muted' }, t('engine.embeddingDimsHint')))
          : null),
      h('div', { className: 'hm-engineSection' },
        h('button', {
          type: 'button',
          className: 'hm-advancedToggle',
          'aria-expanded': engineAdvancedOpen ? 'true' : 'false',
          onClick: () => { setEngineAdvancedOpen((value) => !value) },
        },
        h('span', null, engineAdvancedOpen ? t('engine.hideAdvanced') : t('engine.advanced')),
        hasCustomAdvanced ? h('span', { className: 'hm-tabDot', 'aria-hidden': 'true' }) : null),
        engineAdvancedOpen
          ? h('div', { className: 'hm-engineGrid' },
            h('label', { className: 'hm-field' },
              h('span', { className: 'hm-fieldLabel' }, t('engine.maxTokens')),
              h('span', { className: 'hm-inputWrap' },
                h('input', {
                  className: 'hm-input', type: 'number', min: '256', step: '256',
                  value: engine.maxTokens,
                  onChange: (event) => patchEngine({ maxTokens: event.target.value }),
                }))),
            h('label', { className: 'hm-field', title: t('engine.outputTokenHint') },
              h('span', { className: 'hm-fieldLabel' }, t('engine.outputTokenParam')),
              h('span', { className: 'hm-inputWrap' },
                h('select', {
                  className: 'hm-input hm-inputSelect',
                  value: engine.outputTokenParameter === 'max_completion_tokens' ? 'max_completion_tokens' : 'max_tokens',
                  onChange: (event) => patchEngine({ outputTokenParameter: event.target.value }),
                },
                h('option', { value: 'max_tokens' }, 'max_tokens'),
                h('option', { value: 'max_completion_tokens' }, 'max_completion_tokens')))),
            h('label', { className: 'hm-field' },
              h('span', { className: 'hm-fieldLabel' }, t('engine.timeoutMs')),
              h('span', { className: 'hm-inputWrap' },
                h('input', {
                  className: 'hm-input', type: 'number', min: '1000', step: '1000',
                  value: engine.timeoutMs,
                  onChange: (event) => patchEngine({ timeoutMs: event.target.value }),
                }))),
            h('label', { className: 'hm-field' },
              h('span', { className: 'hm-fieldLabel' }, t('engine.halfLife')),
              h('span', { className: 'hm-inputWrap' },
                h('input', {
                  className: 'hm-input', type: 'number', min: '0', step: '1',
                  value: engine.halfLifeDays,
                  onChange: (event) => patchEngine({ halfLifeDays: event.target.value }),
                }))),
            h('label', { className: 'hm-field' },
              h('span', { className: 'hm-fieldLabel' }, t('engine.concurrency')),
              h('span', { className: 'hm-inputWrap' },
                h('input', {
                  className: 'hm-input', type: 'number', min: '1', max: '4', step: '1',
                  value: engine.concurrency,
                  onChange: (event) => patchEngine({ concurrency: event.target.value }),
                }))),
            h('label', { className: 'hm-field' },
              h('span', { className: 'hm-fieldLabel' }, t('engine.maxPerDrain')),
              h('span', { className: 'hm-inputWrap' },
                h('input', {
                  className: 'hm-input', type: 'number', min: '1', max: '50', step: '1',
                  value: engine.maxPerDrain,
                  onChange: (event) => patchEngine({ maxPerDrain: event.target.value }),
                }))),
            h('label', { className: 'hm-field' },
              h('span', { className: 'hm-fieldLabel' }, t('engine.maxAttempts')),
              h('span', { className: 'hm-inputWrap' },
                h('input', {
                  className: 'hm-input', type: 'number', min: '1', max: '50', step: '1',
                  value: engine.maxAttempts,
                  onChange: (event) => patchEngine({ maxAttempts: event.target.value }),
                }))))
          : null),
      h('div', { className: 'hm-row' },
        h(ui.Button, {
          size: 'sm',
          variant: engineDirty ? 'primary' : 'outline',
          className: 'hm-btnStable-wide',
          disabled: engineBusy,
          onClick: () => { void saveEngine() },
        }, engineBusy ? t('engine.saving') : engineSaved ? `✓ ${t('engine.savedBtn')}` : t('engine.save')),
        engineSaved
          ? h('span', { className: 'hm-dupeHint hm-fileStatus', role: 'status' }, t('engine.saved'))
          : null),
      engineError !== '' ? h('p', { className: 'hm-error', role: 'alert' }, t('engine.failed', { message: engineError })) : null) : null)
  }

  // MemHub is a separate product; its card reads the detection folded into
  // status and keeps all import state local to the card.
  const renderMemhub = () => h(MemhubCard, {
    t,
    memhub: status?.memhub ?? null,
    onImported: refresh,
  })

  /** The repository link the host reports (a trailing .git is not a web URL). */
  const repoUrl = (() => {
    const raw = typeof status?.package?.repoUrl === 'string' ? status.package.repoUrl : ''
    return raw.replace(/\.git$/, '')
  })()

  const issuesUrl = (() => {
    const explicit = typeof status?.package?.issuesUrl === 'string' ? status.package.issuesUrl.trim() : ''
    if (explicit !== '') return explicit
    return repoUrl !== '' ? `${repoUrl}/issues` : ''
  })()

  const newIssueUrl = issuesUrl !== '' ? `${issuesUrl.replace(/\/$/, '')}/new` : ''

  const homepageUrl = (() => {
    const explicit = typeof status?.package?.homepage === 'string' ? status.package.homepage.trim() : ''
    if (explicit !== '') return explicit
    return repoUrl !== '' ? `${repoUrl}#readme` : ''
  })()

  // Quiet notice from the automatic check: only when a newer release exists.
  const renderAutoNotice = () => {
    if (autoUpdate === null || autoUpdate.behind !== true || autoUpdate.latest === '') return null
    const version = t('update.newVersion', { version: autoUpdate.latest })
    return h('div', { className: 'hm-updateNotice', role: 'status' },
      autoUpdate.url !== ''
        ? h('a', {
          className: 'hm-updatePill',
          href: autoUpdate.url,
          target: '_blank',
          rel: 'noopener noreferrer',
        }, version)
        : h('span', { className: 'hm-updatePill' }, version),
      h('span', { className: 'hm-updateHint' }, t('update.manualHint')))
  }

  const renderUpdateResult = () => {
    if (checking || updateResult === null) return null
    if (updateResult.error !== '') {
      return h('span', { className: 'hm-footerResult hm-error', title: updateResult.error }, t('update.failed'))
    }
    if (updateResult.behind) {
      return h('span', { className: 'hm-footerResult' },
        t('update.behind', { latest: updateResult.latest, current: updateResult.current || '' }),
        ' ',
        updateResult.url !== ''
          ? h('a', { href: updateResult.url, target: '_blank', rel: 'noopener noreferrer' }, t('update.open'))
          : null)
    }
    if (!updateResult.latest) {
      return h('span', { className: 'hm-footerResult' }, t('update.localOnly', { current: updateResult.current || '' }))
    }
    return h('span', { className: 'hm-footerResult' },
      t('update.latest', { current: updateResult.current || '', latest: updateResult.latest }))
  }

  const renderAboutBody = () => {
    const pkgVersion = typeof status?.package?.version === 'string' && status.package.version !== ''
      ? `v${status.package.version}`
      : t('diag.unknown')
    const sdkVer = sidecar?.sdkVersion || sidecar?.targetSdkVersion || ''
    const changelog = asArray(status?.package?.changelog)
    const remoteUpdate = updateResult?.behind === true
      ? updateResult
      : autoUpdate?.behind === true ? autoUpdate : null
    const remoteNotes = typeof remoteUpdate?.notes === 'string' ? remoteUpdate.notes.trim() : ''

    const versionCard = h('section', { key: 'about-version', className: 'hm-card' },
      h('div', { className: 'hm-cardHead' },
        h('h2', { className: 'hm-h2' }, t('about.versionTitle')),
        h(ui.Tag, { tone: 'neutral' }, pkgVersion)),
      h('dl', { className: 'hm-grid' },
        h('div', { className: 'hm-field' },
          h('span', { className: 'hm-fieldLabel' }, t('about.pluginVersion')),
          h('span', { className: 'hm-fieldValue hm-mono' }, `${status?.package?.name || 'dsh-hy-memory'} ${pkgVersion}`)),
        h('div', { className: 'hm-field' },
          h('span', { className: 'hm-fieldLabel' }, t('about.sdkVersion')),
          h('span', { className: 'hm-fieldValue hm-mono' }, sdkVer !== '' ? `hy-memory v${sdkVer}` : t('diag.unknown'))),
        h('div', { className: 'hm-field' },
          h('span', { className: 'hm-fieldLabel' }, t('about.runningMode')),
          h('span', { className: 'hm-fieldValue' }, bridgeMode ? t('backend.active.memhub') : t('backend.active.local')))),
      renderAutoNotice(),
      h('div', { className: 'hm-dupeRow' },
        h(ui.Button, {
          size: 'sm',
          variant: 'outline',
          className: 'hm-btnStable',
          disabled: checking || installing,
          onClick: () => { void checkUpdate() },
        }, checking ? t('update.checking') : t('update.check')),
        updateResult?.behind === true && !installResult
          ? h(ui.Button, {
            size: 'sm',
            variant: 'primary',
            disabled: installing || checking,
            onClick: () => { void installUpdate() },
          }, installing ? t('update.installing') : t('update.install', { version: updateResult?.latest ?? '' }))
          : null,
        renderUpdateResult(),
        installResult?.error
          ? h('span', { className: 'hm-footerResult hm-error', title: installResult.error }, t('update.installFailed'))
          : installResult
            ? h('span', { className: 'hm-footerResult hm-fileStatus' }, `✓ ${t('update.installed', { version: installResult.version })}`)
            : null),
      remoteNotes !== ''
        ? h('div', { className: 'hm-remoteNotes' },
          h('span', { className: 'hm-remoteNotesTitle' }, t('about.remoteNotesTitle', { version: remoteUpdate.latest })),
          h('pre', { className: 'hm-remoteNotesBody' }, remoteNotes))
        : null)

    const changelogCard = h('section', { key: 'about-changelog', className: 'hm-card' },
      h('div', { className: 'hm-cardHead' },
        h('h2', { className: 'hm-h2' }, t('about.changelogTitle'))),
      changelog.length === 0
        ? h('p', { className: 'hm-muted' }, t('about.changelogEmpty'))
        : h('div', { className: 'hm-aboutReleases' },
          changelog.map((release, index) => {
            const ver = String(release?.version ?? '')
            const sections = asArray(release?.sections)
            return h('details', {
              key: `${ver}-${index}`,
              className: 'hm-release',
              open: index === 0 ? true : undefined,
            },
            h('summary', { className: 'hm-releaseHead' },
              h('span', { className: 'hm-releaseVer' }, `v${ver}`),
              index === 0 ? h(ui.Tag, { tone: 'info' }, t('about.latestBadge')) : null,
              release?.date ? h('span', { className: 'hm-meta' }, String(release.date)) : null,
              release?.summary ? h('span', { className: 'hm-releaseSummary' }, String(release.summary)) : null),
            h('div', { className: 'hm-releaseBody' },
              release?.summary ? h('p', { className: 'hm-muted' }, String(release.summary)) : null,
              sections.map((section, sIdx) => h('div', { key: `${ver}-s-${sIdx}` },
                section?.title ? h('p', { className: 'hm-releaseSectionTitle' }, String(section.title)) : null,
                h('ul', { className: 'hm-releaseList' },
                  asArray(section?.items).map((entry, iIdx) => {
                    const lead = typeof entry === 'string' ? '' : String(entry?.lead ?? '')
                    const body = typeof entry === 'string' ? entry : String(entry?.body ?? '')
                    return h('li', { key: `${ver}-${sIdx}-${iIdx}` },
                      lead !== '' ? h('strong', null, body !== '' ? `${lead}：` : lead) : null,
                      body)
                  }))))))
          })))

    const guideItems = [
      { key: 'recall', icon: 'sparkles', title: t('about.how.recallTitle'), desc: t('about.how.recallDesc') },
      { key: 'capture', icon: 'layers', title: t('about.how.captureTitle'), desc: t('about.how.captureDesc') },
      { key: 'engine', icon: 'sliders', title: t('about.how.engineTitle'), desc: t('about.how.engineDesc') },
      { key: 'data', icon: 'database', title: t('about.how.dataTitle'), desc: t('about.how.dataDesc') },
    ]
    const guideCard = h('section', { key: 'about-guide', className: 'hm-card' },
      h('div', { className: 'hm-cardHead' },
        h('h2', { className: 'hm-h2' }, t('about.guideTitle'))),
      h('p', { className: 'hm-muted' }, t('about.whatDesc')),
      h('div', { className: 'hm-guideList' },
        guideItems.map((entry) => h('div', { key: entry.key, className: 'hm-guideItem' },
          h('div', { className: 'hm-guideHead' },
            h('span', { className: 'hm-guideIcon', 'aria-hidden': 'true' }, h(Icon, { name: entry.icon, size: 14 })),
            h('strong', null, entry.title)),
          h('p', null, entry.desc)))))

    const linksCard = h('section', { key: 'about-links', className: 'hm-card' },
      h('div', { className: 'hm-cardHead' },
        h('h2', { className: 'hm-h2' }, t('about.linksTitle'))),
      h('div', { className: 'hm-aboutLinks' },
        repoUrl !== ''
          ? h('a', {
            className: 'hm-aboutLinkBtn',
            href: repoUrl,
            target: '_blank',
            rel: 'noopener noreferrer',
            'aria-label': t('update.repo'),
            title: repoUrl,
          }, h(GitHubMark, { size: 15 }), t('about.repoLink'))
          : null,
        newIssueUrl !== ''
          ? h('a', {
            className: 'hm-aboutLinkBtn',
            href: newIssueUrl,
            target: '_blank',
            rel: 'noopener noreferrer',
          }, t('about.newIssue'))
          : null))

    return [versionCard, changelogCard, guideCard, linksCard]
  }

  // With the master switch off the whole body disappears; the header and its
  // switch stay, so the panel can always be turned back on.
  if (masterOff) {
    return h('section', { className: 'hm-panel', 'aria-label': t('section.title') },
      panelStyles(),
      renderHeader())
  }

  if (bridgeMode) {
    return h('section', { className: 'hm-panel', 'aria-label': t('section.title') },
      panelStyles(),
      renderHeader(),
      renderSidecarBanner(),
      renderBridgeTabs(),
      h('div', {
        role: 'tabpanel',
        id: `hy-memory-panel-${bridgeTab}`,
        'aria-labelledby': `hy-memory-tab-${bridgeTab}`,
        className: 'hm-panelBody',
      },
      bridgeTab === 'about'
        ? renderAboutBody()
        : [renderBackendModeCard(), renderBridgeUsage()]),
      bridgeTab === 'about' ? null : renderActivity(),
      renderEraseModal())
  }

  const renderUndoBar = () => {
    if (pendingDelete === null && undoError === '') return null
    return h('div', { className: 'hm-undoBar', role: 'status' },
      h('span', { className: `hm-undoText${undoError !== '' ? ' hm-error' : ''}` },
        undoError !== '' ? undoError : t('row.deletedUndoHint')),
      pendingDelete !== null
        ? h(ui.Button, {
          size: 'sm',
          variant: 'primary',
          onClick: undoPendingDelete,
        }, t('row.undo'))
        : h(ui.Button, {
          size: 'sm',
          variant: 'ghost',
          onClick: () => { setUndoError('') },
        }, t('common.close')))
  }

  return h('section', { className: 'hm-panel', 'aria-label': t('section.title') },
    panelStyles(),
    renderHeader(),
    renderSidecarBanner(),
    renderTabsRow(),
    h('div', {
      role: 'tabpanel',
      id: `hy-memory-panel-${tab}`,
      'aria-labelledby': `hy-memory-tab-${tab}`,
      className: 'hm-panelBody',
    },
    renderTabBody()),
    renderUndoBar(),
    renderDeleteModal(),
    renderForgetModal(),
    renderDupeModal(),
    renderWhyModal(),
    renderPurgeModal(),
    renderEraseModal(),
    renderSnapshotModal())
}
