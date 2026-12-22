/**
 * Client half of dsh-hy-memory.
 *
 * One settings section (`settings.section`, id `hy-memory`) hosts the memory
 * manager. An optional keyed tab type (`sidebarRightTabs` + the
 * `sidebar.right.pane.tab` seat, key `hy-memory`) shows the active session's
 * memory when the `ui.sessionPanel` setting is on. No sidebar navigation row is
 * contributed: management lives under Settings.
 */
import * as React from 'react'
import { api, getSessionPanelEnabled, loadStatus } from './api.js'
import { NS, dictionaries } from './locale.js'
import { hideForeignNavIcons } from './nav.js'
import { SettingsSection } from './panel.js'
import { SessionMemoryView } from './session-panel.js'
import { MEMORY_TOOL_NAMES, MemoryToolCard } from './tool-views.js'
import { PluginMark, PanelErrorBoundary, useLocaleSubscription } from './ui.js'

const SECTION_ID = 'hy-memory'
const TAB_ID = 'hy-memory'
const TAB_KIND = 'hy-memory'
const NAV_STYLE_ID = 'hy-memory-nav-glyph'

/**
 * The settings nav row glyph.
 *
 * `settings.section` has no icon field, but the shipped shell renders the
 * section label as React children (`resolveSlotLabel` returns the thunk value
 * untouched, and settings-general does `jsx("span", {children: row.label})`), so
 * the thunk may return a node. The shell still paints its own generic gear
 * before the label for any id it does not recognise, so one scoped rule in
 * `NAV_CSS` hides that svg; the label node itself needs no global styles.
 */
const NAV_CSS = [
  // An inline-flex box aligns on its first child's baseline by default, so the
  // brain could sit a pixel or two off the neighbouring rows' icon. Centering
  // the whole box and pinning the glyph box removes that ambiguity.
  '.hm-navLabel{display:inline-flex;align-items:center;gap:8px;min-width:0;vertical-align:middle;line-height:1.2}',
  '.hm-navLabel .hm-navText{display:inline-block;line-height:inherit}',
  '.hm-navGlyph{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;color:currentColor}',
  '.hm-navGlyph svg{display:block;width:18px;height:18px}',
  // Kept as a fast path only; the wrapper-aware :has() rule below hides the
  // shell's icon slot synchronously on frame 0 even when the gear svg is nested
  // inside a wrapper element, eliminating the post-paint jump.
  'button:has(.hm-navLabel) > svg:first-child{display:none}',
  ':is(button,a,[role="menuitem"],li):has(.hm-navLabel)>:is(svg,:has(svg)):not(:has(.hm-navGlyph)){display:none!important}',
].join('')
const NAV_HIDDEN_ATTR = 'data-hm-nav-hidden'

/** The nav label node: the plugin constellation mark plus the translated name. */
function navLabelNode(t) {
  return React.createElement('span', { className: 'hm-navLabel' },
    // The wrapper, not the svg, carries the ownership class: an Icon component
    // may render its own <svg> without forwarding `className`, and the hider
    // then mistook our glyph for the shell's and hid it.
    React.createElement('span', { className: 'hm-navGlyph' },
      React.createElement(PluginMark, { size: 18 })),
    React.createElement('span', { className: 'hm-navText' }, t('nav.label')))
}

/** Install the one scoped stylesheet for the nav row; safe to call on every boot. */
function installNavGlyph() {
  if (typeof document === 'undefined' || document.head === undefined || document.head === null) {
    return () => {}
  }
  const hidden = []
  /**
   * Hide the shell's own section icon next to our label.
   *
   * The section list renders a default icon before the label node. Relying on a
   * CSS child combinator broke when the shell wrapped that icon in another
   * element, leaving both a gear and a brain in the row. Walking up from our own
   * label and hiding every other svg in that row does not depend on the shape.
   */
  const hideShellIcons = () => {
    for (const svg of hideForeignNavIcons(document, NAV_HIDDEN_ATTR)) hidden.push(svg)
  }

  let style = document.getElementById(NAV_STYLE_ID)
  if (style === null) {
    style = document.createElement('style')
    style.id = NAV_STYLE_ID
    style.textContent = NAV_CSS
    document.head.appendChild(style)
  }
  hideShellIcons()

  let observer = null
  let pendingMicrotask = false
  if (typeof MutationObserver === 'function' && document.body !== undefined && document.body !== null) {
    observer = new MutationObserver(() => {
      if (pendingMicrotask) return
      pendingMicrotask = true
      queueMicrotask(() => {
        pendingMicrotask = false
        hideShellIcons()
      })
    })
    try {
      observer.observe(document.body, { childList: true, subtree: true })
    } catch {
      observer = null
    }
  }

  return () => {
    pendingMicrotask = false
    try {
      observer?.disconnect()
    } catch {}
    for (const svg of hidden.splice(0)) {
      try {
        svg.style.display = ''
        svg.removeAttribute(NAV_HIDDEN_ATTR)
      } catch {}
    }
    if (style !== null && style.parentNode !== null) style.parentNode.removeChild(style)
  }
}

export const inject = ['slots', 'locale']

/** The host synthesizes `t` from the declared locale namespace; keep a fallback seat. */
function translatorOf(props) {
  if (typeof props.t === 'function') return props.t
  if (typeof props.translate === 'function') return props.translate
  return (key) => key
}

function HyMemorySection(props) {
  useLocaleSubscription(props)
  const t = translatorOf(props)
  return React.createElement(PanelErrorBoundary, { t },
    React.createElement(SettingsSection, { ...props, t }))
}

function HyMemorySessionPane(props) {
  useLocaleSubscription(props)
  const t = translatorOf(props)
  return React.createElement(PanelErrorBoundary, { t },
    React.createElement(SessionMemoryView, { ...props, t }))
}

function HyMemoryTabTitle(props) {
  useLocaleSubscription(props)
  const t = translatorOf(props)
  const tab = typeof props.useTabInfo === 'function' ? props.useTabInfo()?.tab : null
  const label = typeof tab?.title === 'string' && tab.title !== '' ? tab.title : t('session.tabTitle')
  return React.createElement(React.Fragment, null,
    React.createElement(PluginMark, { size: 15, className: 'hm-tabTitleIcon' }),
    label)
}

function HyMemoryToolView(props) {
  useLocaleSubscription(props)
  const t = translatorOf(props)
  return React.createElement(PanelErrorBoundary, { t },
    React.createElement(MemoryToolCard, { ...props, t }))
}

/**
 * Register the optional session tab type, its tab-strip title icon, and its body.
 * @param ctx - context carrying `sidebarRightTabs` and `slots`.
 * @param deps - locale binding and API handles for the pane.
 * @returns disposer removing everything installed here.
 */
function installSessionPanel(ctx, deps) {
  const stops = []
  if (ctx.sidebarRightTabs !== undefined && typeof ctx.sidebarRightTabs.register === 'function') {
    try {
      stops.push(ctx.sidebarRightTabs.register({
        id: TAB_ID,
        kind: TAB_KIND,
        title: () => deps.t('session.tabTitle'),
        guide: [{
          id: TAB_ID,
          order: 40,
          icon: PluginMark,
          title: () => deps.t('session.tabTitle'),
          description: () => deps.t('session.tabDesc'),
        }],
      }))
    } catch (error) {
      // A stale registration from a hot reload must not take the settings panel
      // down with it; the seat below is independent.
      console.error('hy-memory: session tab type could not be registered', error)
    }
  }
  try {
    stops.push(ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
      name: 'sidebar.right.pane.tab.title',
      key: TAB_ID,
      locale: NS,
      inject: () => ({
        translate: deps.t,
        subscribeLocale: deps.subscribeLocale,
        localeSnapshot: deps.localeSnapshot,
      }),
    }, HyMemoryTabTitle)))
  } catch (error) {
    console.error('hy-memory: session tab title could not be registered', error)
  }
  try {
    stops.push(ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
      name: 'sidebar.right.pane.tab',
      key: TAB_ID,
      locale: NS,
      inject: (sessionId) => ({
        sessionId,
        translate: deps.t,
        api,
        subscribeLocale: deps.subscribeLocale,
        localeSnapshot: deps.localeSnapshot,
      }),
    }, HyMemorySessionPane)))
  } catch (error) {
    console.error('hy-memory: session pane seat could not be registered', error)
  }
  return () => {
    for (const stop of stops.reverse()) {
      try {
        stop()
      } catch {
        // Disposal is best-effort: one failed stop must not strand the rest.
      }
    }
  }
}

/** Register custom trajectory cards for all 7 memory tools. */
function installToolViews(ctx, deps) {
  return ctx.slots.inject('tool.call.toolview', () => {
    const stops = []
    for (const toolName of MEMORY_TOOL_NAMES) {
      try {
        stops.push(ctx.slots.register({
          name: 'tool.call.toolview',
          key: toolName,
          locale: NS,
          inject: () => ({
            translate: deps.t,
            subscribeLocale: deps.subscribeLocale,
            localeSnapshot: deps.localeSnapshot,
          }),
        }, HyMemoryToolView))
      } catch (error) {
        console.error(`hy-memory: toolview ${toolName} could not be registered`, error)
      }
    }
    return () => disposeAll(stops)
  })
}

/**
 * Register the dictionaries without assuming the namespace is empty.
 *
 * A page sync can apply this bundle again before the previous effect disposes.
 * The locale service keeps one owner per (namespace, locale) and throws on a
 * second registration, which used to fail the whole plugin sync. Register what
 * is free, retry the rest once the old owner has had a chance to dispose, and
 * let a still-occupied locale keep the identical dictionaries it already has.
 */
function installDictionaries(ctx) {
  const stops = []
  try {
    const stop = ctx.locale.register(NS, dictionaries)
    if (typeof stop === 'function') stops.push(stop)
    return () => disposeAll(stops)
  } catch (error) {
    if (!String(error?.message ?? '').includes('already has locale')) throw error
  }
  // The namespace is occupied by an earlier application of this bundle. Register
  // only the locales it does not own yet, then retry the rest once it disposes.
  const occupied = []
  for (const [locale, dict] of Object.entries(dictionaries)) {
    try {
      const stop = ctx.locale.register(NS, locale, dict)
      if (typeof stop === 'function') stops.push(stop)
    } catch (error) {
      if (!String(error?.message ?? '').includes('already has locale')) throw error
      occupied.push([locale, dict])
    }
  }
  let timer = null
  if (occupied.length > 0) {
    timer = setTimeout(() => {
      timer = null
      for (const [locale, dict] of occupied.splice(0)) {
        try {
          const stop = ctx.locale.register(NS, locale, dict)
          if (typeof stop === 'function') stops.push(stop)
        } catch {
          // The previous owner still holds it; its dictionaries are identical.
        }
      }
    }, 50)
    timer.unref?.()
  }
  return () => {
    if (timer !== null) clearTimeout(timer)
    disposeAll(stops)
  }
}

function disposeAll(stops) {
  for (const stop of stops.reverse()) {
    try {
      stop()
    } catch {
      // Disposal is best-effort.
    }
  }
}

export function apply(ctx) {
  ctx.effect(() => installDictionaries(ctx), 'hy-memory: bilingual dictionaries')
  const t = ctx.locale.bind(NS)
  const subscribeLocale = (listener) => (typeof ctx.on === 'function' ? ctx.on('locale/change', listener) : () => {})
  const localeSnapshot = () => {
    try {
      return ctx.locale.getLocale?.()?.active ?? ''
    } catch {
      return ''
    }
  }

  // Warm the shared status read: the settings panel and the optional pane both
  // consume it, and a failed read is retried when a view opens.
  void loadStatus().catch(() => {})

  ctx.effect(installNavGlyph, 'hy-memory: settings nav glyph')

  // A page sync can register this section while the previous instance still
  // holds the seat. Shadowing it produced two identical nav rows, so wait for
  // the old owner to dispose instead of adding a second seat: the old instance
  // already renders the same panel, and a retry picks the seat up afterwards.
  const registerSection = () => {
    let seat = null
    const timers = []
    const attempt = () => {
      if (seat !== null) return
      try {
        seat = ctx.slots.register({
          name: 'settings.section',
          id: SECTION_ID,
          order: 30,
          label: () => navLabelNode(t),
          locale: NS,
          inject: () => ({ translate: t, api, subscribeLocale, localeSnapshot }),
        }, HyMemorySection)
      } catch (error) {
        const message = String(error?.message ?? '')
        if (!message.includes('already has an entry with id') && !message.includes('already has a registration')) throw error
      }
    }
    attempt()
    if (seat === null) {
      for (const delay of [250, 1000, 2500]) {
        timers.push(setTimeout(attempt, delay))
      }
      for (const timer of timers) timer.unref?.()
    }
    return () => {
      for (const timer of timers) clearTimeout(timer)
      if (seat !== null) {
        try {
          seat()
        } catch {
          // Disposal is best-effort.
        }
      }
    }
  }
  ctx.effect(() => ctx.slots.inject('settings.section', registerSection), 'hy-memory: settings section')
  ctx.effect(() => installToolViews(ctx, { t, subscribeLocale, localeSnapshot }), 'hy-memory: trajectory tool views')

  // The session pane is optional: read `ui.sessionPanel` once, then contribute
  // the tab type and its body. A false flag contributes neither, so the sidebar
  // offers no Memory tab at all.
  ctx.effect(() => {
    let disposed = false
    let release = null
    void getSessionPanelEnabled().then((enabled) => {
      if (disposed || !enabled) return
      if (typeof ctx.inject !== 'function') return
      release = ctx.inject(['sidebarRightTabs', 'slots'], (paneCtx) => {
        if (disposed) return () => {}
        return installSessionPanel(paneCtx, { t, subscribeLocale, localeSnapshot })
      })
    }).catch(() => {})
    return () => {
      disposed = true
      if (typeof release === 'function') {
        try {
          release()
        } catch {
          // The owning fiber already tore down its registrations.
        }
      }
    }
  }, 'hy-memory: optional session panel')
}
