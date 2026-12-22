import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  createMemHubBrokerClient,
  normalizeBrokerItems,
  readHostCredential,
  resolveBackendMode,
} from '../src/memhub-broker.js'
import { createRecall } from '../src/recall.js'
import { ActivityLog } from '../src/activity.js'

const VALID_TOKEN = 'omhg_v1_' + 'a'.repeat(43)

test('resolveBackendMode follows A1: paired auto stays in memhub mode even when offline', () => {
  assert.deepEqual(
    resolveBackendMode({ backend: { mode: 'auto' } }, { paired: false, brokerRunning: false }),
    { configured: 'auto', active: 'local', reason: 'standalone' },
  )
  assert.deepEqual(
    resolveBackendMode({ backend: { mode: 'auto' } }, { paired: true, brokerRunning: false }),
    { configured: 'auto', active: 'memhub', reason: 'memhub_paired' },
  )
  assert.deepEqual(
    resolveBackendMode({ backend: { mode: 'local' } }, { paired: true, brokerRunning: true }),
    { configured: 'local', active: 'local', reason: 'forced_local' },
  )
  assert.deepEqual(
    resolveBackendMode({ backend: { mode: 'memhub' } }, { paired: false, brokerRunning: false }),
    { configured: 'memhub', active: 'memhub', reason: 'forced_memhub' },
  )
})

test('readHostCredential accepts a private regular credential file and rejects symlinks', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hy-cred-test-'))
  const file = join(dir, 'host.credential')
  const link = join(dir, 'link.credential')
  writeFileSync(file, `${VALID_TOKEN}\n`, { mode: 0o600 })
  symlinkSync(file, link)
  try {
    assert.equal(await readHostCredential(file), VALID_TOKEN)
    assert.equal(await readHostCredential(link), '')
    assert.equal(await readHostCredential('relative/path.credential'), '')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('normalizeBrokerItems handles both /context items and /recall hits shapes', () => {
  const fromContext = normalizeBrokerItems({
    schema_version: 2,
    items: [
      { kind: 'memory', memory_id: 'm1', content: 'Uses pnpm', score: 0.91, layer: 'l2_fact', tags: ['tooling'], updated_at: 1797000000 },
      { kind: 'ignored', memory_id: 'm2', content: 'skip me' },
    ],
  })
  assert.equal(fromContext.length, 1)
  assert.equal(fromContext[0].id, 'm1')
  assert.equal(fromContext[0].tier, 'memhub')
  assert.equal(fromContext[0].score, 0.91)
  assert.equal(fromContext[0].updatedAt, 1797000000 * 1000)

  const fromRecall = normalizeBrokerItems({
    hits: [
      { id: 'h1', text: 'Prefers concise Chinese answers', score: 0.88 },
    ],
  })
  assert.equal(fromRecall.length, 1)
  assert.equal(fromRecall[0].id, 'h1')
  assert.equal(fromRecall[0].content, 'Prefers concise Chinese answers')
})

test('broker client verifies health, checks granted tools, and falls back from /context to /recall', async () => {
  const calls = []
  const client = createMemHubBrokerClient({
    discoveryPath: () => '/fake/cursor-broker.json',
    credentialPath: () => '/fake/host.credential',
    readDiscovery: async () => ({
      host: '127.0.0.1',
      port: 18765,
      instanceId: 'inst-1',
      baseUrl: 'http://127.0.0.1:18765',
    }),
    readCredential: async () => VALID_TOKEN,
    fetchImpl: async (url, opts) => {
      calls.push({ url, method: opts.method, auth: opts.headers?.Authorization })
      if (url.endsWith('/health')) {
        return Response.json({ status: 'ok', service: 'one-memory-recall-broker', instance_id: 'inst-1' })
      }
      if (url.endsWith('/granted-tools')) {
        return Response.json({ allowed_tools: ['om_recall', 'om_diagnostic_trace'] })
      }
      if (url.endsWith('/context')) {
        return new Response('not found', { status: 404 })
      }
      if (url.endsWith('/recall')) {
        return Response.json({ hits: [{ memory_id: 'm9', content: 'Fallback recall hit', score: 0.85 }] })
      }
      return new Response('unexpected', { status: 500 })
    },
  })

  const health = await client.checkHealth()
  assert.equal(health.ok, true)
  assert.equal(health.running, true)
  assert.deepEqual(health.grantedTools, ['om_recall', 'om_diagnostic_trace'])

  const rec = await client.recall({ query: 'deploy rules', workspacePath: '/repo', limit: 3 })
  assert.equal(rec.ok, true)
  assert.equal(rec.endpoint, 'recall')
  assert.equal(rec.items.length, 1)
  assert.equal(rec.items[0].content, 'Fallback recall hit')
  assert.ok(calls.some((c) => c.url.endsWith('/context') && c.auth === `Bearer ${VALID_TOKEN}`))
  assert.ok(calls.some((c) => c.url.endsWith('/recall')))
})

test('recall in bridge mode injects MemHub memories without touching local sidecar or local tool policy', async () => {
  let localTouched = false
  const injected = []
  const activity = new ActivityLog()
  const recall = createRecall({
    settings: () => ({ enabled: true, recall: { enabled: true, maxItems: 5, maxChars: 1600, personalWrites: true } }),
    activity,
    getClient: () => { localTouched = true; return null },
    warmClient: async () => { localTouched = true; return null },
    isBridgeMode: () => true,
    brokerRecall: async () => ({
      ok: true,
      endpoint: 'context',
      items: [{ id: 'mh-1', content: 'Always verify K3M9 before npm publish', tier: 'memhub', score: 0.92 }],
    }),
    contextOf: () => ({ projectKey: 'p1', projectPath: '/repo', sessionId: 's1' }),
    onInjected: (info) => injected.push(info),
  })

  const userMsg = { role: 'user', content: '准备发版前要注意什么？' }
  const decision = await recall.handlePreStep(
    { agent: { session: { id: 's1' } }, turn: 1, messages: [userMsg] },
    async () => ({ kind: 'continue', messages: [userMsg] }),
  )

  assert.equal(localTouched, false, 'bridge mode must never start or touch the local sidecar')
  assert.equal(decision.messages.length, 2, 'only one recalled memory message is injected (no local tool policy)')
  assert.equal(decision.messages[1].source.tier, 'memhub')
  assert.match(decision.messages[1].content[0].text, /Always verify K3M9 before npm publish/)
  assert.doesNotMatch(decision.messages[1].content[0].text, /memory_add/, 'no local tool instruction in bridge mode')
  assert.equal(injected.length, 1)
  assert.equal(injected[0].source, 'memhub')
  assert.equal(injected[0].items, 1)
})

test('recall in bridge mode degrades silently when MemHub broker is offline', async () => {
  const activity = new ActivityLog()
  const recall = createRecall({
    settings: () => ({ enabled: true, recall: { enabled: true, maxItems: 5, maxChars: 1600 } }),
    activity,
    getClient: () => { throw new Error('local sidecar must not be queried') },
    isBridgeMode: () => true,
    brokerRecall: async () => ({ ok: false, items: [], endpoint: 'none', errorCode: 'broker_unavailable' }),
    contextOf: () => ({ projectKey: 'p1', projectPath: '/repo', sessionId: 's1' }),
  })
  const userMsg = { role: 'user', content: '继续开发' }
  const original = { kind: 'continue', messages: [userMsg] }
  const decision = await recall.handlePreStep(
    { agent: { session: { id: 's1' } }, turn: 1, messages: [userMsg] },
    async () => original,
  )
  assert.deepEqual(decision, original)
  assert.equal(activity.list().events.some((e) => e.summary.includes('MemHub bridge recall unavailable')), true)
})
