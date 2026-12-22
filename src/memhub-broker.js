/**
 * MemHub Recall Broker client and dual-backend mode resolver.
 *
 * When MemHub is paired on this machine, `dsh-hy-memory` can run in bridge mode
 * (auto-recall via MemHub's local loopback broker, zero local Python sidecar,
 * zero duplicate capture) instead of running a second independent memory stack.
 *
 * Security invariants (aligned with MemHub's official host-bridge):
 * - credentials are read transiently at request time only after validating that
 *   the file is a regular, non-symlink file owned by the current uid;
 * - credential values are never logged, persisted, or returned in status payloads;
 * - broker traffic is strictly restricted to loopback with no redirects.
 */
import { lstatSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { lstat, open, readFile } from 'node:fs/promises'
import { constants as fsConstants } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join } from 'node:path'
import { dshHome } from './paths.js'

const HOST_SECRET_RE = /^omhg_v1_[A-Za-z0-9_-]{43}$/
const LOOPBACK_HOSTS = new Set(['127.0.0.1', '::1', 'localhost'])
const DEFAULT_HEALTH_TIMEOUT_MS = 800
const DEFAULT_RECALL_TIMEOUT_MS = 2500

export function defaultBrokerDiscoveryPath(oneMemoryHome) {
  const configured = process.env.ONE_MEMORY_BROKER_DISCOVERY
  if (typeof configured === 'string' && configured.trim()) return configured.trim()
  const base = typeof oneMemoryHome === 'string' && oneMemoryHome.trim()
    ? oneMemoryHome.trim()
    : (process.env.ONE_MEMORY_HOME?.trim() || join(homedir(), '.one-memory'))
  return join(base, 'integrations', 'cursor-broker.json')
}

/**
 * Locate the DSH host credential file without reading its contents.
 * Priority: explicit setting -> env ONE_MEMORY_HOST_CREDENTIAL_FILE -> newest
 * `*.credential` under `$DSH_HOME/memhub/`.
 */
export function resolveCredentialPath({ home = dshHome(), configuredPath = '' } = {}) {
  if (typeof configuredPath === 'string' && configuredPath.trim()) {
    return configuredPath.trim()
  }
  const fromEnv = process.env.ONE_MEMORY_HOST_CREDENTIAL_FILE
  if (typeof fromEnv === 'string' && fromEnv.trim()) {
    return fromEnv.trim()
  }
  const dir = join(home, 'memhub')
  try {
    const candidates = readdirSync(dir)
      .filter((name) => name.endsWith('.credential'))
      .map((name) => {
        const full = join(dir, name)
        try {
          const info = statSync(full)
          return info.isFile() ? { path: full, mtimeMs: info.mtimeMs } : null
        } catch {
          return null
        }
      })
      .filter(Boolean)
      .sort((a, b) => b.mtimeMs - a.mtimeMs)
    return candidates[0]?.path ?? ''
  } catch {
    return ''
  }
}

/**
 * Resolve which backend is active for this plugin.
 *
 * A1 invariant: when `backend.mode === 'auto'` and DSH is paired with MemHub,
 * stay in `memhub` bridge mode even if MemHub is momentarily stopped — never
 * silently spin up a second local store and split the user's memories.
 */
export function resolveBackendMode(settings = {}, pairing = {}) {
  const raw = settings?.backend?.mode
  const configured = raw === 'local' || raw === 'memhub' ? raw : 'auto'
  if (configured === 'local') {
    return { configured: 'local', active: 'local', reason: 'forced_local' }
  }
  if (configured === 'memhub') {
    return { configured: 'memhub', active: 'memhub', reason: 'forced_memhub' }
  }
  if (pairing?.paired === true) {
    return { configured: 'auto', active: 'memhub', reason: 'memhub_paired' }
  }
  return { configured: 'auto', active: 'local', reason: 'standalone' }
}

/** Read and validate the broker discovery JSON (loopback only). */
export async function readBrokerDiscovery(discoveryPath = defaultBrokerDiscoveryPath()) {
  try {
    const raw = JSON.parse(await readFile(discoveryPath, 'utf8'))
    if (!raw || typeof raw !== 'object') return null
    const host = typeof raw.host === 'string' ? raw.host.trim() : ''
    const port = Number(raw.port)
    const instanceId = typeof raw.instance_id === 'string' ? raw.instance_id.trim() : ''
    if (
      raw.status !== 'running'
      || !LOOPBACK_HOSTS.has(host)
      || !Number.isInteger(port)
      || port < 1
      || port > 65535
      || !instanceId
    ) {
      return null
    }
    return {
      host,
      port,
      instanceId,
      baseUrl: `http://${host === '::1' ? '[::1]' : host}:${port}`,
    }
  } catch {
    return null
  }
}

/**
 * Transiently read a MemHub host credential file after checking ownership and
 * rejecting symlinks. Never logs or returns the path on validation failure.
 */
export async function readHostCredential(targetPath) {
  if (typeof targetPath !== 'string' || !isAbsolute(targetPath) || targetPath.includes('\0')) {
    return ''
  }
  try {
    const parentInfo = await lstat(dirname(targetPath))
    const fileInfo = await lstat(targetPath)
    if (!parentInfo.isDirectory() || parentInfo.isSymbolicLink()) return ''
    if (!fileInfo.isFile() || fileInfo.isSymbolicLink() || fileInfo.nlink !== 1) return ''
    if (typeof process.getuid === 'function') {
      const uid = process.getuid()
      if (parentInfo.uid !== uid || fileInfo.uid !== uid) return ''
    }
    if (fileInfo.size < 51 || fileInfo.size > 64) return ''
    const flags = fsConstants.O_RDONLY | (fsConstants.O_NOFOLLOW || 0)
    const handle = await open(targetPath, flags)
    try {
      const buf = Buffer.alloc(64)
      const { bytesRead } = await handle.read(buf, 0, buf.length, 0)
      const token = buf.subarray(0, bytesRead).toString('utf8').trim()
      return HOST_SECRET_RE.test(token) ? token : ''
    } finally {
      await handle.close()
    }
  } catch {
    return ''
  }
}

function toMillis(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric) || numeric <= 0) return 0
  return numeric < 1e11 ? Math.round(numeric * 1000) : Math.round(numeric)
}

function parseTimestamp(value) {
  if (typeof value === 'number') return toMillis(value)
  if (typeof value === 'string' && value.trim()) {
    const num = Number(value)
    if (Number.isFinite(num) && num > 0) return toMillis(num)
    const parsed = Date.parse(value)
    if (Number.isFinite(parsed) && parsed > 0) return parsed
  }
  return 0
}

/**
 * Normalize either MemHub broker `/context` (`{ items: [...] }`) or `/recall`
 * (`{ hits: [...] }`) payloads into recall-ready items.
 */
export function normalizeBrokerItems(payload) {
  if (!payload || typeof payload !== 'object') return []
  const raw = Array.isArray(payload.items)
    ? payload.items
    : Array.isArray(payload.hits)
      ? payload.hits
      : Array.isArray(payload.memories)
        ? payload.memories
        : []
  const out = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    if (entry.kind && entry.kind !== 'memory' && entry.kind !== 'conversation') continue
    const content = String(
      entry.content
      ?? entry.text
      ?? entry.summary
      ?? entry.schema
      ?? entry.intention
      ?? '',
    ).trim()
    if (!content) continue
    const id = String(entry.memory_id ?? entry.id ?? entry.hit_id ?? '').trim()
    const score = typeof entry.score === 'number' && Number.isFinite(entry.score) ? entry.score : undefined
    const updatedAt = parseTimestamp(entry.updated_at ?? entry.memory_at ?? entry.created_at ?? entry.timestamp)
    const createdAt = parseTimestamp(entry.created_at ?? entry.memory_at ?? entry.timestamp) || updatedAt
    const tags = Array.isArray(entry.tags)
      ? entry.tags.map((tag) => String(tag).trim()).filter(Boolean)
      : []
    out.push({
      id,
      memory_id: id,
      content,
      tier: 'memhub',
      layer: typeof entry.layer === 'string' && entry.layer ? entry.layer : (entry.kind === 'conversation' ? 'conversation' : 'memhub'),
      ...(score !== undefined ? { score } : {}),
      tags,
      createdAt,
      updatedAt,
      source: typeof entry.retrieval_source === 'string' ? entry.retrieval_source : 'memhub',
    })
  }
  return out
}

async function fetchJson(fetchImpl, url, { method = 'GET', headers = {}, body, timeoutMs = DEFAULT_RECALL_TIMEOUT_MS, signal } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error(`broker timeout after ${timeoutMs}ms`)), Math.max(50, timeoutMs))
  const onAbort = () => controller.abort(signal.reason)
  signal?.addEventListener('abort', onAbort, { once: true })
  try {
    const response = await fetchImpl(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error',
      signal: controller.signal,
    })
    const text = await response.text()
    let data = null
    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        data = null
      }
    }
    return { ok: response.ok, status: response.status, data, text }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

export function createMemHubBrokerClient({
  discoveryPath = () => defaultBrokerDiscoveryPath(),
  credentialPath = () => resolveCredentialPath(),
  fetchImpl = globalThis.fetch,
  readCredential = readHostCredential,
  readDiscovery = readBrokerDiscovery,
} = {}) {
  const resolveDiscoveryPath = () => (typeof discoveryPath === 'function' ? discoveryPath() : discoveryPath)
  const resolveCredPath = () => (typeof credentialPath === 'function' ? credentialPath() : credentialPath)

  async function verifiedBroker({ timeoutMs = DEFAULT_HEALTH_TIMEOUT_MS, signal } = {}) {
    const discovery = await readDiscovery(resolveDiscoveryPath())
    if (!discovery) return { ok: false, errorCode: 'broker_unavailable', discovery: null }
    try {
      const health = await fetchJson(fetchImpl, `${discovery.baseUrl}/health`, {
        method: 'GET',
        timeoutMs: Math.min(1000, timeoutMs),
        signal,
      })
      if (
        !health.ok
        || health.data?.status !== 'ok'
        || health.data?.service !== 'one-memory-recall-broker'
        || health.data?.instance_id !== discovery.instanceId
      ) {
        return { ok: false, errorCode: 'broker_identity_mismatch', discovery }
      }
      return { ok: true, errorCode: '', discovery }
    } catch {
      return { ok: false, errorCode: 'broker_unavailable', discovery }
    }
  }

  async function checkHealth({ timeoutMs = DEFAULT_HEALTH_TIMEOUT_MS, signal } = {}) {
    const credPath = resolveCredPath()
    const hasCredential = Boolean(credPath)
    const verified = await verifiedBroker({ timeoutMs, signal })
    if (!verified.ok) {
      return {
        ok: false,
        running: false,
        host: verified.discovery?.host ?? '',
        port: verified.discovery?.port ?? 0,
        hasCredential,
        grantedTools: null,
        errorCode: hasCredential ? verified.errorCode : 'host_credential_unavailable',
      }
    }
    const token = credPath ? await readCredential(credPath) : ''
    if (!token) {
      return {
        ok: false,
        running: true,
        host: verified.discovery.host,
        port: verified.discovery.port,
        hasCredential: false,
        grantedTools: null,
        errorCode: 'host_credential_unavailable',
      }
    }
    let grantedTools = null
    let authError = ''
    try {
      const res = await fetchJson(fetchImpl, `${verified.discovery.baseUrl}/granted-tools`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-One-Memory-Client': 'dsh-hy-memory',
        },
        timeoutMs,
        signal,
      })
      if (res.ok && Array.isArray(res.data?.allowed_tools)) {
        grantedTools = res.data.allowed_tools.filter((tool) => typeof tool === 'string')
      } else if (res.status === 401 || res.status === 403) {
        authError = 'host_authorization_required'
      }
    } catch {}
    return {
      ok: authError === '',
      running: true,
      host: verified.discovery.host,
      port: verified.discovery.port,
      hasCredential: true,
      grantedTools,
      errorCode: authError,
    }
  }

  async function recall({
    query,
    workspacePath = '',
    limit = 5,
    characterBudget = 1600,
    timeoutMs = DEFAULT_RECALL_TIMEOUT_MS,
    signal,
  } = {}) {
    const cleanQuery = String(query ?? '').trim()
    if (!cleanQuery) return { ok: true, items: [], endpoint: 'none', errorCode: '' }
    const credPath = resolveCredPath()
    const token = credPath ? await readCredential(credPath) : ''
    if (!token) {
      return { ok: false, items: [], endpoint: 'none', errorCode: 'host_credential_unavailable' }
    }
    const verified = await verifiedBroker({ timeoutMs: Math.min(1000, timeoutMs), signal })
    if (!verified.ok) {
      return { ok: false, items: [], endpoint: 'none', errorCode: verified.errorCode }
    }
    const headers = {
      'content-type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-One-Memory-Client': 'dsh-hy-memory',
    }
    const boundedTimeout = Math.max(50, Math.min(30_000, Math.round(timeoutMs)))
    const boundedLimit = Math.max(1, Math.min(20, Math.round(limit)))
    const boundedChars = Math.max(200, Math.min(20_000, Math.round(characterBudget)))

    // Prefer `/context` (designed by MemHub specifically for pre-step auto-injection
    // of memory items), falling back to `/recall` on older MemHub versions.
    const contextBody = {
      query: cleanQuery,
      kinds: ['memory'],
      limit: boundedLimit,
      character_budget: boundedChars,
      timeout_ms: boundedTimeout,
      ...(workspacePath ? { workspace_path: workspacePath } : {}),
    }
    let res = await fetchJson(fetchImpl, `${verified.discovery.baseUrl}/context`, {
      method: 'POST',
      headers,
      body: contextBody,
      timeoutMs: boundedTimeout,
      signal,
    })
    let endpoint = 'context'
    if (!res.ok && (res.status === 404 || res.status === 405 || res.status === 501)) {
      endpoint = 'recall'
      const recallBody = {
        query: cleanQuery,
        limit: boundedLimit,
        character_budget: boundedChars,
        timeout_ms: boundedTimeout,
        ...(workspacePath ? { workspace_path: workspacePath } : {}),
      }
      res = await fetchJson(fetchImpl, `${verified.discovery.baseUrl}/recall`, {
        method: 'POST',
        headers,
        body: recallBody,
        timeoutMs: boundedTimeout,
        signal,
      })
    }
    if (!res.ok) {
      const code = res.status === 401
        ? 'host_authorization_required'
        : res.status === 403
          ? String(res.data?.error || 'host_authorization_required')
          : res.status === 504
            ? 'broker_timeout'
            : 'broker_request_failed'
      return { ok: false, items: [], endpoint, errorCode: code }
    }
    return {
      ok: true,
      items: normalizeBrokerItems(res.data),
      endpoint,
      errorCode: '',
    }
  }

  return { checkHealth, recall }
}

/** Helper used by tests/diagnostics to verify credential file existence without reading it. */
export function hasReadableCredential(path) {
  if (!path) return false
  try {
    const info = lstatSync(path)
    return info.isFile() && !info.isSymbolicLink() && info.size >= 51 && info.size <= 64
  } catch {
    return false
  }
}
