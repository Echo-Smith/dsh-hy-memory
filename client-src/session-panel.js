/**
 * Per-session right-sidebar pane (`sidebar.right.pane.tab`, key `hy-memory`).
 *
 * Surfaces the live plugin × project × session context alongside the chat:
 * compact header (project name, status/model, copyable session id, per-project
 * capture toggle), live "latest recall" block (both local and MemHub bridge),
 * and a segmented Session (with L3 summary) | Project memory viewer.
 */
import * as React from 'react'
import { api } from './api.js'
import {
  h, ui, Icon, PluginMark, useLocaleSubscription, errorMessage, asArray, asNumber,
  normalizeItem, filterItems, shortId, timeText, stateLabel, dotState, copyToClipboard,
  panelStyles,
} from './ui.js'
import { formatTokens } from '../src/usage.js'

const COPY_FEEDBACK_MS = 2000
const RECALL_POLL_MS = 12_000

function isImeComposing(event) {
  return event?.isComposing === true || event?.nativeEvent?.isComposing === true || event?.keyCode === 229
}

function settledList(result) {
  if (result.status === 'fulfilled') {
    const data = result.value
    const items = asArray(data?.items).map(normalizeItem)
    return { loading: false, error: '', items, total: asNumber(data?.total, items.length) }
  }
  return { loading: false, error: errorMessage(result.reason), items: [], total: 0 }
}

function headList() {
  return { loading: true, error: '', items: [], total: 0 }
}

function tierBadgeLabel(t, tier) {
  if (tier === 'personal') return t('tabs.personal')
  if (tier === 'project') return t('tabs.project')
  if (tier === 'session') return t('tabs.session')
  if (tier === 'memhub') return 'MemHub'
  return tier || ''
}

function layerLabel(t, layer) {
  if (!layer || layer === 'l2_fact' || layer === 'core') return ''
  const key = `personal.layer.${layer}`
  const value = t(key)
  return value === key ? layer : value
}

/** The sidebar pane body. Stable module-level component: never recreate the type. */
export function SessionMemoryView(props) {
  const t = typeof props.t === 'function' ? props.t : typeof props.translate === 'function' ? props.translate : (key) => key
  const sessionId = typeof props.sessionId === 'string' ? props.sessionId : ''
  useLocaleSubscription(props)

  const [status, setStatus] = React.useState(null)
  const [statusError, setStatusError] = React.useState('')
  const [sessionList, setSessionList] = React.useState(headList)
  const [projectList, setProjectList] = React.useState(headList)
  const [narratives, setNarratives] = React.useState([])
  const [latestRecall, setLatestRecall] = React.useState(null)
  const [rawRecallOpen, setRawRecallOpen] = React.useState(false)
  const [activeTab, setActiveTab] = React.useState('session')
  const [projectFilter, setProjectFilter] = React.useState('')
  const [expandedId, setExpandedId] = React.useState('')
  const [copiedId, setCopiedId] = React.useState('')
  const [sessionCopied, setSessionCopied] = React.useState(false)
  const [disabledProjects, setDisabledProjects] = React.useState(null)
  const [captureBusy, setCaptureBusy] = React.useState(false)
  const [captureSaved, setCaptureSaved] = React.useState(false)
  const [tick, setTick] = React.useState(0)
  const [refreshing, setRefreshing] = React.useState(false)
  const [refreshDone, setRefreshDone] = React.useState(false)

  const refreshDoneTimer = React.useRef(null)
  const copyTimer = React.useRef(null)
  const sessionCopyTimer = React.useRef(null)
  const captureSavedTimer = React.useRef(null)
  const now = Date.now()

  React.useEffect(() => () => {
    if (refreshDoneTimer.current !== null) clearTimeout(refreshDoneTimer.current)
    if (copyTimer.current !== null) clearTimeout(copyTimer.current)
    if (sessionCopyTimer.current !== null) clearTimeout(sessionCopyTimer.current)
    if (captureSavedTimer.current !== null) clearTimeout(captureSavedTimer.current)
  }, [])

  React.useEffect(() => {
    let cancelled = false
    api.loadSettings().then((settings) => {
      if (cancelled) return
      setDisabledProjects(asArray(settings?.permissions?.disabledCaptureProjects)
        .filter((key) => typeof key === 'string' && key !== ''))
    }).catch(() => {
      if (!cancelled) setDisabledProjects([])
    })
    return () => { cancelled = true }
  }, [])

  const readLatestRecall = React.useCallback(async () => {
    try {
      const data = await api.injected(sessionId !== '' ? { sessionId } : {})
      return data?.found === true ? data : null
    } catch {
      return null
    }
  }, [sessionId])

  React.useEffect(() => {
    let cancelled = false
    const manual = tick > 0
    if (manual) {
      setRefreshing(true)
      setRefreshDone(false)
      if (refreshDoneTimer.current !== null) {
        clearTimeout(refreshDoneTimer.current)
        refreshDoneTimer.current = null
      }
    }
    setStatusError('')
    setSessionList(headList)
    setProjectList(headList)
    const run = async () => {
      let current = null
      try {
        current = tick === 0 ? await api.loadStatus() : await api.readStatus()
      } catch (error) {
        if (cancelled) return
        setStatusError(errorMessage(error))
        setSessionList((prev) => ({ ...prev, loading: false, error: errorMessage(error) }))
        setProjectList((prev) => ({ ...prev, loading: false, error: errorMessage(error) }))
        if (manual) setRefreshing(false)
        return
      }
      if (cancelled) return
      setStatus(current ?? null)

      const recallPromise = readLatestRecall()

      if (current?.backend?.active === 'memhub') {
        const recall = await recallPromise
        if (cancelled) return
        setLatestRecall(recall)
        setNarratives([])
        setSessionList({ loading: false, error: '', items: [], total: 0 })
        setProjectList({ loading: false, error: '', items: [], total: 0 })
        if (manual) {
          setRefreshing(false)
          setRefreshDone(true)
          refreshDoneTimer.current = setTimeout(() => {
            refreshDoneTimer.current = null
            setRefreshDone(false)
          }, 1800)
        }
        return
      }

      const projectKey = current?.project?.key ?? ''
      const results = await Promise.allSettled([
        sessionId === ''
          ? Promise.reject(new Error(t('session.noSession')))
          : api.list({ tier: 'session', sessionId, limit: 100 }),
        api.list({ tier: 'project', ...(projectKey === '' ? {} : { projectKey }), limit: 100 }),
        api.narratives(),
        recallPromise,
      ])
      if (cancelled) return
      setSessionList(settledList(results[0]))
      setProjectList(settledList(results[1]))
      if (results[2].status === 'fulfilled') {
        setNarratives(asArray(results[2].value?.items))
      } else {
        setNarratives([])
      }
      if (results[3].status === 'fulfilled') {
        setLatestRecall(results[3].value)
      }
      if (manual) {
        setRefreshing(false)
        setRefreshDone(true)
        refreshDoneTimer.current = setTimeout(() => {
          refreshDoneTimer.current = null
          setRefreshDone(false)
        }, 1800)
      }
    }
    void run()
    return () => { cancelled = true }
  }, [sessionId, tick, readLatestRecall])

  // Quietly refresh latest recall while the sidebar stays open during an active chat.
  React.useEffect(() => {
    const timer = setInterval(() => {
      void readLatestRecall().then((data) => {
        if (data !== null) setLatestRecall(data)
      })
    }, RECALL_POLL_MS)
    return () => { clearInterval(timer) }
  }, [readLatestRecall])

  const bridgeMode = status?.backend?.active === 'memhub'
  const broker = status?.backend?.broker ?? null
  const projectKey = typeof status?.project?.key === 'string' ? status.project.key : ''
  const projectTitle = (typeof status?.project?.title === 'string' && status.project.title !== '')
    ? status.project.title
    : (projectKey !== '' ? shortId(projectKey) : t('session.tabTitle'))
  const projectPath = typeof status?.project?.path === 'string' ? status.project.path : ''
  const modelName = status?.model?.model || status?.model?.dshDefault?.model || ''
  const captureDisabled = projectKey !== '' && Array.isArray(disabledProjects) && disabledProjects.includes(projectKey)

  const toggleProjectCapture = async () => {
    if (captureBusy || projectKey === '' || disabledProjects === null) return
    const nextDisabled = !captureDisabled
    const updated = nextDisabled
      ? (disabledProjects.includes(projectKey) ? disabledProjects : [...disabledProjects, projectKey])
      : disabledProjects.filter((key) => key !== projectKey)
    setCaptureBusy(true)
    setCaptureSaved(false)
    if (captureSavedTimer.current !== null) {
      clearTimeout(captureSavedTimer.current)
      captureSavedTimer.current = null
    }
    try {
      const data = await api.setSettings({ permissions: { disabledCaptureProjects: updated } })
      const saved = data?.settings?.permissions?.disabledCaptureProjects
      setDisabledProjects(Array.isArray(saved)
        ? saved.filter((key) => typeof key === 'string' && key !== '')
        : updated)
      setCaptureSaved(true)
      captureSavedTimer.current = setTimeout(() => {
        captureSavedTimer.current = null
        setCaptureSaved(false)
      }, COPY_FEEDBACK_MS)
    } catch {
      // Leave previous state untouched on failure.
    } finally {
      setCaptureBusy(false)
    }
  }

  const copySessionId = async () => {
    if (sessionId === '') return
    const ok = await copyToClipboard(sessionId)
    if (!ok) return
    setSessionCopied(true)
    if (sessionCopyTimer.current !== null) clearTimeout(sessionCopyTimer.current)
    sessionCopyTimer.current = setTimeout(() => {
      sessionCopyTimer.current = null
      setSessionCopied(false)
    }, COPY_FEEDBACK_MS)
  }

  const copyMemory = async (item) => {
    const ok = await copyToClipboard(item.content)
    if (!ok) return
    setCopiedId(item.id)
    if (copyTimer.current !== null) clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => {
      copyTimer.current = null
      setCopiedId('')
    }, COPY_FEEDBACK_MS)
  }

  const renderHeader = () => {
    const stateDotVal = bridgeMode
      ? (broker?.ok === true ? 'done' : broker?.running === true ? 'warning' : 'error')
      : dotState(status?.sidecar?.state)
    const stateText = bridgeMode
      ? (broker?.ok === true
        ? `${t('backend.active.memhub')}${broker?.port ? ` :${broker.port}` : ''}`
        : `${t('backend.active.memhub')} · ${t('bridge.offline')}`)
      : stateLabel(t, status?.sidecar?.state)

    return h('header', { className: 'hm-sideHeader' },
      h('div', { className: 'hm-sideTopRow' },
        h('div', { className: 'hm-sideTitleGroup' },
          h(PluginMark, { size: 17 }),
          h('h2', { className: 'hm-sideProject', title: projectPath || projectTitle }, projectTitle)),
        h('button', {
          type: 'button',
          className: `hm-iconButton${refreshDone ? ' hm-iconButton-done' : ''}${refreshing ? ' hm-iconButton-spin' : ''}`,
          'aria-label': t('common.refresh'),
          'aria-busy': refreshing ? 'true' : undefined,
          title: refreshDone ? `✓ ${t('common.refreshed')}` : t('common.refresh'),
          disabled: refreshing,
          onClick: () => { setTick((value) => value + 1) },
        }, h(Icon, { name: refreshDone ? 'check' : 'refresh', size: 14 }))),
      h('div', { className: 'hm-sideBadges' },
        h('span', { className: 'hm-counts' },
          h(ui.StateDot, { state: stateDotVal }),
          h('span', null, stateText),
          !bridgeMode && modelName !== ''
            ? h(React.Fragment, null,
              h('span', { className: 'hm-headerSep', 'aria-hidden': 'true' }, '·'),
              h('span', { className: 'hm-mono' }, modelName))
            : null),
        sessionId !== ''
          ? h('button', {
            type: 'button',
            className: 'hm-sideChip',
            title: t('sidebar.copySession', { id: sessionId }),
            onClick: () => { void copySessionId() },
          },
          h(Icon, { name: 'hash', size: 11 }),
          h('span', { className: 'hm-sideChipMono' }, sessionCopied ? `✓ ${t('row.copied')}` : sessionId))
          : null,
        !bridgeMode && projectKey !== '' && disabledProjects !== null
          ? h('button', {
            type: 'button',
            className: 'hm-sideChip',
            'data-state': captureDisabled ? 'paused' : 'active',
            disabled: captureBusy,
            title: t('capture.disabledHint'),
            onClick: () => { void toggleProjectCapture() },
          },
          captureSaved
            ? `✓ ${captureDisabled ? t('sidebar.capturePaused') : t('sidebar.captureActive')}`
            : (captureDisabled ? t('sidebar.capturePaused') : t('sidebar.captureActive')))
          : null))
  }

  const renderLatestRecall = () => {
    if (latestRecall === null || latestRecall.found !== true) return null
    const items = asArray(latestRecall.items)
    const rawText = typeof latestRecall.text === 'string' ? latestRecall.text.trim() : ''
    if (items.length === 0 && rawText === '') return null
    const tokens = asNumber(latestRecall.tokens)
    const usageItems = asArray(latestRecall.usage?.items)
    const usageSignalFor = (id) => {
      const hit = usageItems.find((entry) => entry?.id === id)
      return hit?.signal ?? latestRecall.usage?.signal ?? ''
    }
    return h('section', { className: 'hm-sideRecallCard', 'aria-label': t('sidebar.latestRecall') },
      h('div', { className: 'hm-cardHead' },
        h('div', { className: 'hm-counts' },
          h(Icon, { name: 'sparkles', size: 13 }),
          h('strong', { className: 'hm-h2' }, t('sidebar.latestRecall')),
          h('span', { className: 'hm-meta' }, t('sidebar.recallSummary', {
            n: items.length,
            tokens: formatTokens(tokens),
          })),
          latestRecall.at ? h('span', { className: 'hm-meta' }, `· ${timeText(t, latestRecall.at, now)}`) : null),
        rawText !== ''
          ? h(ui.Button, {
            size: 'sm',
            variant: 'ghost',
            onClick: () => { setRawRecallOpen((value) => !value) },
          }, rawRecallOpen ? t('common.hideDetails') : t('sidebar.rawRecall'))
          : null),
      latestRecall.query
        ? h('p', { className: 'hm-muted', title: latestRecall.query }, t('sidebar.recallQuery', { query: latestRecall.query }))
        : null,
      items.length > 0
        ? h('ul', { className: 'hm-sideRecallList' },
          items.slice(0, 6).map((item, idx) => {
            const tierTag = tierBadgeLabel(t, item.tier)
            const used = usageSignalFor(item.id) === 'likely_used'
            return h('li', { key: `${item.id || idx}-${idx}`, className: 'hm-sideRecallItem' },
              h('div', { className: 'hm-sideRecallMeta' },
                tierTag !== '' ? h(ui.Tag, { tone: 'neutral' }, tierTag) : null,
                typeof item.score === 'number' ? h('span', null, item.score.toFixed(2)) : null,
                used ? h(ui.Tag, { tone: 'success' }, t('sidebar.usedBadge')) : null),
              item.preview ? h('p', { className: 'hm-sideRecallPreview' }, item.preview) : null)
          }))
        : null,
      rawRecallOpen && rawText !== ''
        ? h('pre', { className: 'hm-pre hm-injectedText' }, rawText)
        : null)
  }

  const renderSessionNarratives = () => {
    const matched = sessionId !== ''
      ? narratives.filter((entry) => entry.sessionId === sessionId)
      : []
    if (matched.length === 0) return null
    return h('div', { className: 'hm-narratives' },
      matched.slice(0, 2).map((item) => h('details', { key: item.id, className: 'hm-narrative' },
        h('summary', { className: 'hm-narrativeHead' },
          h(Icon, { name: 'layers', size: 13 }),
          h('span', null, t('narrative.title')),
          item.at ? h('span', { className: 'hm-narrativeTime' }, timeText(t, item.at, now)) : null),
        h('p', { className: 'hm-narrativeText' }, item.text))))
  }

  const renderRows = (list, emptyKey, itemsOverride) => {
    if (list.loading) {
      return h('div', { className: 'hm-state', role: 'status' },
        h(ui.StateDot, { state: 'ongoing' }),
        h('span', null, t('common.loading')))
    }
    if (list.error !== '') {
      return h('div', { className: 'hm-empty', role: 'alert' },
        h('p', { className: 'hm-error' }, t('session.error', { message: list.error })))
    }
    const items = itemsOverride ?? list.items
    if (items.length === 0) {
      return h('div', { className: 'hm-empty' }, t(emptyKey))
    }
    return h('ul', { className: 'hm-files' }, items.map((item) => {
      const expanded = expandedId === item.id
      const badge = layerLabel(t, item.layer)
      return h('li', {
        key: item.id,
        className: `hm-pCard${expanded ? ' hm-pCard-open' : ''}`,
      },
      h('div', {
        className: 'hm-pCardMain',
        role: 'button',
        tabIndex: 0,
        'aria-expanded': expanded ? 'true' : 'false',
        'aria-label': t('row.expand'),
        onClick: () => { setExpandedId((prev) => (prev === item.id ? '' : item.id)) },
        onKeyDown: (event) => {
          if (isImeComposing(event)) return
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          setExpandedId((prev) => (prev === item.id ? '' : item.id))
        },
      },
      h('p', { className: `hm-pCardText${expanded ? '' : ' hm-pCardText-clamp'}` },
        item.content === '' ? t('row.noContent') : item.content)),
      h('div', { className: 'hm-sideRowFoot' },
        h('div', { className: 'hm-meta' },
          badge !== '' ? h('span', { className: 'hm-pLayerTag' }, badge) : null,
          item.updatedAt ? h('span', null, timeText(t, item.updatedAt, now)) : null),
        h('button', {
          type: 'button',
          className: 'hm-sideCopyBtn',
          onClick: () => { void copyMemory(item) },
        }, copiedId === item.id ? `✓ ${t('row.copied')}` : t('row.copy'))))
    }))
  }

  const filteredProjectItems = projectFilter.trim() === ''
    ? projectList.items
    : filterItems(projectList.items, projectFilter)

  return h('section', { className: 'hm-panel hm-sessionPanel', 'aria-label': t('session.tabTitle') },
    panelStyles(),
    renderHeader(),
    statusError !== ''
      ? h('div', { className: 'hm-empty', role: 'alert' },
        h('p', { className: 'hm-error' }, t('session.error', { message: statusError })))
      : null,
    renderLatestRecall(),
    bridgeMode
      ? h('section', { className: 'hm-card' },
        h('div', { className: 'hm-cardHead' },
          h('h2', { className: 'hm-h2' }, t('backend.active.memhub')),
          h('span', { className: 'hm-counts' },
            h(ui.StateDot, { state: broker?.ok === true ? 'done' : broker?.running === true ? 'warning' : 'error' }),
            h('span', null, broker?.ok === true ? t('diag.ready') : t('bridge.offline')))),
        h('p', { className: 'hm-muted' }, t('bridge.sessionBody')))
      : [
        h('div', { key: 'seg', className: 'hm-workspaceSeg' },
          h(ui.SegmentedTabs, {
            items: [
              {
                value: 'session',
                label: sessionList.loading ? t('sidebar.tabSession') : `${t('sidebar.tabSession')} (${sessionList.total})`,
                id: 'hy-memory-side-session',
                panelId: 'hy-memory-side-panel-session',
              },
              {
                value: 'project',
                label: projectList.loading ? t('sidebar.tabProject') : `${t('sidebar.tabProject')} (${projectList.total})`,
                id: 'hy-memory-side-project',
                panelId: 'hy-memory-side-panel-project',
              },
            ],
            value: activeTab,
            onChange: (value) => { setActiveTab(value === 'project' ? 'project' : 'session') },
            label: t('sidebar.tabsLabel'),
            size: 'sm',
          })),
        activeTab === 'session'
          ? h('div', { key: 'sess-body', className: 'hm-block' },
            renderSessionNarratives(),
            sessionId === ''
              ? h('div', { className: 'hm-empty' }, t('session.noSession'))
              : renderRows(sessionList, 'session.empty'))
          : h('div', { key: 'proj-body', className: 'hm-block' },
            h('label', { className: 'hm-sideFilter' },
              h(Icon, { name: 'search', size: 13 }),
              h('input', {
                type: 'search',
                className: 'hm-searchInput',
                value: projectFilter,
                placeholder: t('sidebar.filterProject'),
                'aria-label': t('sidebar.filterProject'),
                onChange: (event) => { setProjectFilter(event.target.value) },
                onKeyDown: (event) => {
                  if (isImeComposing(event)) return
                  if (event.key === 'Escape' && projectFilter !== '') setProjectFilter('')
                },
              })),
            renderRows(projectList, projectFilter.trim() !== '' ? 'sidebar.filterEmpty' : 'session.emptyProject', filteredProjectItems)),
      ])
}
