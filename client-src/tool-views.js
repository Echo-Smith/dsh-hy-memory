/**
 * Custom trajectory tool-call cards for Hy-Memory's 7 tools (`tool.call.toolview`).
 *
 * Replaces raw JSON walls with a compact one-line natural-language summary
 * (plugin constellation mark + action verb + tier/count/preview) that expands
 * on click to show structured items or full content.
 */
import * as React from 'react'
import { h, ui, PluginMark, Icon, useLocaleSubscription, asArray, asNumber, panelStyles } from './ui.js'

export const MEMORY_TOOL_NAMES = Object.freeze([
  'memory_search',
  'memory_add',
  'memory_list',
  'memory_update',
  'memory_delete',
  'memory_stats',
  'memory_forget',
])

function safeJsonParse(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function extractCallArgs(block) {
  if (!block || typeof block !== 'object') return {}
  const callObj = 'kind' in block ? block.call : block
  if (callObj?.args && typeof callObj.args === 'object' && !Array.isArray(callObj.args)) {
    return callObj.args
  }
  const parsed = safeJsonParse(callObj?.argsRaw)
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
  if (block.args && typeof block.args === 'object' && !Array.isArray(block.args)) {
    return block.args
  }
  return {}
}

function extractResultText(block) {
  if (!block || typeof block !== 'object' || !('kind' in block)) return ''
  const parts = asArray(block.content)
  const texts = []
  for (const part of parts) {
    if (part?.type === 'text' && typeof part.text === 'string') texts.push(part.text)
  }
  return texts.join('\n').trim()
}

function extractResultData(block) {
  const rawText = extractResultText(block)
  if (rawText === '') return { rawText: '', data: null }
  const parsed = safeJsonParse(rawText)
  if (parsed !== null && typeof parsed === 'object') {
    const inner = 'data' in parsed && parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed
    return { rawText, data: inner }
  }
  return { rawText, data: null }
}

function clipText(value, max = 64) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim()
  if (text.length <= max) return text
  return `${text.slice(0, max - 1)}…`
}

function tierName(t, tier) {
  if (tier === 'personal') return t('tabs.personal')
  if (tier === 'project') return t('tabs.project')
  if (tier === 'session') return t('tabs.session')
  return ''
}

function summarizeTierBreakdown(t, items) {
  const counts = { personal: 0, project: 0, session: 0 }
  for (const item of items) {
    const tier = item?.tier
    if (tier === 'personal' || tier === 'project' || tier === 'session') counts[tier] += 1
  }
  const parts = []
  if (counts.personal > 0) parts.push(`${t('tabs.personal')} ${counts.personal}`)
  if (counts.project > 0) parts.push(`${t('tabs.project')} ${counts.project}`)
  if (counts.session > 0) parts.push(`${t('tabs.session')} ${counts.session}`)
  return parts.join(' · ')
}

function buildModel(t, toolName, phase, block) {
  const done = Boolean(block && typeof block === 'object' && 'kind' in block)
  const stopped = done && block.meta?.stopped === true
  const isError = done && block.isError === true
  const args = extractCallArgs(block)
  const { rawText, data } = done ? extractResultData(block) : { rawText: '', data: null }
  const state = isError ? 'error' : stopped ? 'warning' : done ? 'done' : 'ongoing'

  if (toolName === 'memory_search') {
    const query = typeof args.query === 'string' ? args.query.trim() : ''
    const items = asArray(data?.items ?? data?.results)
    const breakdown = summarizeTierBreakdown(t, items)
    const title = t('tool.search.title')
    const detail = query !== '' ? `「${clipText(query, 44)}」` : ''
    const badge = !done
      ? t('tool.state.running')
      : isError
        ? t('tool.state.failed')
        : items.length === 0
          ? t('tool.search.empty')
          : breakdown !== ''
            ? t('tool.search.hitsBreakdown', { n: items.length, breakdown })
            : t('tool.search.hits', { n: items.length })
    return { title, detail, badge, state, items, rawText, textBody: '', isError }
  }

  if (toolName === 'memory_add') {
    const tier = typeof data?.tier === 'string' ? data.tier : (typeof args.tier === 'string' ? args.tier : '')
    const content = typeof args.content === 'string' ? args.content : (typeof data?.content === 'string' ? data.content : '')
    const label = tierName(t, tier)
    const title = label !== '' ? t('tool.add.titleTier', { tier: label }) : t('tool.add.title')
    const detail = clipText(content, 56)
    const badge = !done ? t('tool.state.writing') : isError ? t('tool.state.failed') : t('tool.add.done')
    return { title, detail, badge, state, items: [], rawText, textBody: content, tags: asArray(args.tags), isError }
  }

  if (toolName === 'memory_list') {
    const tier = typeof args.tier === 'string' ? args.tier : ''
    const items = asArray(data?.items)
    const total = asNumber(data?.total, items.length)
    const label = tierName(t, tier)
    const title = label !== '' ? t('tool.list.titleTier', { tier: label }) : t('tool.list.title')
    const badge = !done ? t('tool.state.running') : isError ? t('tool.state.failed') : t('counts.total', { n: total })
    return { title, detail: '', badge, state, items, rawText, textBody: '', isError }
  }

  if (toolName === 'memory_update') {
    const content = typeof args.content === 'string' ? args.content : ''
    const title = t('tool.update.title')
    const detail = clipText(content, 56)
    const badge = !done ? t('tool.state.writing') : isError ? t('tool.state.failed') : t('tool.update.done')
    return { title, detail, badge, state, items: [], rawText, textBody: content, isError }
  }

  if (toolName === 'memory_delete') {
    const tier = typeof args.tier === 'string' ? args.tier : ''
    const label = tierName(t, tier)
    const title = label !== '' ? t('tool.delete.titleTier', { tier: label }) : t('tool.delete.title')
    const detail = typeof args.id === 'string' ? clipText(args.id, 32) : ''
    const badge = !done ? t('tool.state.running') : isError ? t('tool.state.failed') : t('tool.delete.done')
    return { title, detail, badge, state, items: [], rawText, textBody: '', isError }
  }

  if (toolName === 'memory_forget') {
    const title = t('tool.forget.title')
    const detail = typeof args.id === 'string' ? clipText(args.id, 32) : ''
    const badge = !done ? t('tool.state.running') : isError ? t('tool.state.failed') : t('tool.forget.done')
    return { title, detail, badge, state, items: [], rawText, textBody: '', isError }
  }

  if (toolName === 'memory_stats') {
    const counts = data?.counts ?? data ?? {}
    const personal = asNumber(counts.personal)
    const project = asNumber(counts.project)
    const session = asNumber(counts.session)
    const title = t('tool.stats.title')
    const detail = done && !isError
      ? `${t('tabs.personal')} ${personal} · ${t('tabs.project')} ${project} · ${t('tabs.session')} ${session}`
      : ''
    const badge = !done ? t('tool.state.running') : isError ? t('tool.state.failed') : t('counts.total', { n: personal + project + session })
    return { title, detail, badge, state, items: [], rawText, textBody: '', isError }
  }

  return {
    title: toolName,
    detail: '',
    badge: !done ? t('tool.state.running') : isError ? t('tool.state.failed') : '',
    state,
    items: [],
    rawText,
    textBody: '',
    isError,
  }
}

/** Compact trajectory card for all 7 memory tools. Stable module-level component. */
export function MemoryToolCard(props) {
  const t = typeof props.translate === 'function'
    ? props.translate
    : typeof props.t === 'function' ? props.t : (key) => key
  useLocaleSubscription(props)

  const toolName = typeof props.toolName === 'string' ? props.toolName : ''
  const phase = typeof props.phase === 'string' ? props.phase : ''
  const block = props.block ?? null

  const disclosure = typeof props.useDisclosure === 'function' ? props.useDisclosure() : null
  const [localOpen, setLocalOpen] = React.useState(false)
  const open = disclosure && typeof disclosure.open === 'boolean' ? disclosure.open : localOpen
  const toggle = () => {
    if (disclosure && typeof disclosure.toggle === 'function') {
      disclosure.toggle()
    } else if (disclosure && typeof disclosure.setOpen === 'function') {
      disclosure.setOpen(!open)
    } else {
      setLocalOpen((value) => !value)
    }
  }

  const model = buildModel(t, toolName, phase, block)
  const expandable = model.items.length > 0 || model.textBody !== '' || (model.isError && model.rawText !== '')

  return h('div', { className: 'hm-toolCard', 'data-state': model.state },
    panelStyles(),
    h('button', {
      type: 'button',
      className: 'hm-toolHead',
      disabled: !expandable,
      'aria-expanded': expandable ? (open ? 'true' : 'false') : undefined,
      onClick: expandable ? toggle : undefined,
    },
    h('span', { className: 'hm-toolIcon', 'aria-hidden': 'true' }, h(PluginMark, { size: 15 })),
    h('span', { className: 'hm-toolTitle' }, model.title),
    model.detail !== '' ? h('span', { className: 'hm-toolDetail', title: model.detail }, model.detail) : null,
    h('span', { className: 'hm-toolRight' },
      model.state === 'ongoing' || model.state === 'error'
        ? h(ui.StateDot, { state: model.state })
        : null,
      model.badge !== '' ? h('span', { className: `hm-toolBadge${model.isError ? ' hm-error' : ''}` }, model.badge) : null,
      expandable ? h('span', { className: 'hm-toolChevron', 'aria-hidden': 'true' },
        h(Icon, { name: open ? 'chevronDown' : 'chevronRight', size: 13 })) : null)),
    open && expandable
      ? h('div', { className: 'hm-toolBody' },
        model.isError && model.rawText !== ''
          ? h('p', { className: 'hm-error' }, model.rawText)
          : model.items.length > 0
            ? h(React.Fragment, null,
              h('ul', { className: 'hm-toolItems' },
                model.items.slice(0, 8).map((item, idx) => {
                  const tier = tierName(t, item?.tier)
                  const content = String(item?.content ?? item?.preview ?? '').trim()
                  return h('li', { key: `${item?.id ?? idx}-${idx}`, className: 'hm-toolItem' },
                    h('div', { className: 'hm-toolItemMeta' },
                      tier !== '' ? h(ui.Tag, { tone: 'neutral' }, tier) : null,
                      typeof item?.score === 'number' ? h('span', { className: 'hm-mono' }, item.score.toFixed(2)) : null),
                    h('p', { className: 'hm-toolItemText' }, content))
                })),
              model.items.length > 8
                ? h('span', { className: 'hm-meta' }, t('tool.moreItems', { n: model.items.length - 8 }))
                : null)
            : model.textBody !== ''
              ? h('p', { className: 'hm-toolItemText' }, model.textBody)
              : null)
      : null)
}
