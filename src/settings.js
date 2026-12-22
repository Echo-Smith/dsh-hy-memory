import { mkdir, readFile, rename, writeFile, open } from 'node:fs/promises'
import { dirname } from 'node:path'
import { integrationDir, settingsPath } from './paths.js'

export const DEFAULT_SETTINGS = Object.freeze({
  version: 1,
  enabled: true,
  // Backend mode: 'auto' uses MemHub broker when DSH is paired with MemHub,
  // otherwise runs the standalone local Hy-Memory engine; 'local' or 'memhub'
  // forces one explicitly.
  backend: { mode: 'auto' },
  mode: 'pro',
  language: 'auto',
  tiers: { personal: true, project: true, session: true },
  recall: { enabled: true, maxItems: 5, maxChars: 1200, minScore: 0.45, personalWrites: true, waitForStartMs: 2500, halfLifeDays: 30 },
  capture: { enabled: true, windowTurns: 3, idleFlushMs: 180000, includeToolCalls: true, toolResultChars: 1200, productivity: false, concurrency: 3, maxPerDrain: 8, maxAttempts: 20 },
  promotion: { enabled: true, everyTurns: 8, onSessionEnd: true },
  // Session narratives are the SDK's own episode feature. It needs L1_RAW, which
  // the engine does keep; the switch simply has to be on at process start.
  narrative: { enabled: true },
  // Daily pass that merges exact duplicates; never deletes a unique memory.
  maintenance: { enabled: true, intervalHours: 24 },
  llm: { source: 'dsh', provider: '', model: '', baseURL: '', maxTokens: 4096, agentMaxTokens: 4096, outputTokenParameter: 'max_tokens', timeoutMs: 180000, disableReasoning: true },
  embedding: { mode: 'local' },
  ui: { sessionPanel: true, pageSizes: { personal: 20, project: 20, session: 20 } },
  // idleStopMs 0 = keep the engine up. It used to stop after 30 minutes, and the
  // next memory call then failed with "sidecar is not running" while a cold start
  // (first run downloads a ~79 MB embedding model) ran in the background.
  sidecar: { pythonPath: '', port: 0, idleStopMs: 0, prewarm: true },
  lifecycle: { maxPerTier: 2000, archiveOnCap: false },
  permissions: { disabledCaptureProjects: [] },
})

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function mergeSettings(base, patch) {
  if (!isObject(patch)) return base
  const out = { ...base }
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue
    out[key] = isObject(value) && isObject(base[key]) ? mergeSettings(base[key], value) : value
  }
  return out
}

// The previous default. Profiles saved with it are migrated once to "keep the
// engine running"; a value the user chose deliberately is left alone.
const LEGACY_IDLE_STOP_MS = 1_800_000

export function migrateSettings(settings) {
  if (!isObject(settings?.sidecar)) return settings
  if (settings.sidecar.idleStopMs !== LEGACY_IDLE_STOP_MS) return settings
  return {
    ...settings,
    sidecar: { ...settings.sidecar, idleStopMs: DEFAULT_SETTINGS.sidecar.idleStopMs },
  }
}

export async function loadSettings() {
  try {
    const raw = await readFile(settingsPath(), 'utf8')
    const merged = mergeSettings(DEFAULT_SETTINGS, JSON.parse(raw))
    const migrated = migrateSettings(merged)
    if (migrated !== merged) {
      // Persist the migration so the panel shows the value actually in effect.
      await saveSettings(migrated)
    }
    return migrated
  } catch (error) {
    if (error?.code === 'ENOENT') return structuredClone(DEFAULT_SETTINGS)
    throw error
  }
}

export async function saveSettings(settings) {
  await mkdir(integrationDir(), { recursive: true })
  const target = settingsPath()
  const temp = `${target}.${process.pid}.tmp`
  const body = `${JSON.stringify(settings, null, 2)}\n`
  await writeFile(temp, body, 'utf8')
  const handle = await open(temp, 'r+')
  try {
    await handle.sync()
  } finally {
    await handle.close()
  }
  await rename(temp, target)
  return settings
}

export function ensureDefaults(settings) {
  return mergeSettings(structuredClone(DEFAULT_SETTINGS), settings)
}

export { dirname }
