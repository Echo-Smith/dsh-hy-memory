import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createMemoryOps } from '../src/tools.js'
import { DEFAULT_SETTINGS, migrateSettings } from '../src/settings.js'

function opsWith({ getClient, ensureClient, status = () => ({ state: 'starting' }), settings = DEFAULT_SETTINGS } = {}) {
  return createMemoryOps({
    settings: () => settings,
    state: { data: {}, save() {} },
    activity: { record() {} },
    getClient,
    ensureClient,
    sidecarStatus: status,
    contextOf: () => ({ projectKey: 'p1', sessionId: 's1' }),
    log: () => {},
  })
}

test('a call waits for an idle-stopped engine instead of failing', async () => {
  // The engine stops on idle and wakes on the next call; that wake-up used to be
  // reported as "sidecar is not running" on every call until it finished.
  let client = null
  const ops = opsWith({
    getClient: () => client,
    ensureClient: async () => {
      await new Promise((resolve) => setTimeout(resolve, 30))
      client = { bridgeList: async () => ({ memories: [], totals: {} }) }
      return client
    },
  })
  const page = await ops.list({ tier: 'personal', waitMs: 2000 })
  assert.equal(page.total, 0, 'the call succeeds after the wake-up')
})

test('a wake-up that never finishes fails with the real state, not "press Start"', async () => {
  const ops = opsWith({
    getClient: () => null,
    ensureClient: () => new Promise(() => {}),
    status: () => ({ state: 'starting' }),
  })
  await assert.rejects(
    () => ops.list({ tier: 'personal', waitMs: 60 }),
    (error) => {
      assert.equal(error.code, 'sidecar_unavailable')
      assert.match(error.message, /still starting/)
      return true
    },
  )
})

test('with no way to start it, the error is immediate', async () => {
  const noClient = () => null
  const ops = opsWith({ getClient: noClient, ensureClient: noClient })
  const started = Date.now()
  await assert.rejects(() => ops.list({ tier: 'personal', waitMs: 5000 }))
  assert.ok(Date.now() - started < 1000, 'no pointless wait')
})

test('the old 30-minute idle stop migrates to "keep running"', () => {
  const legacy = { ...DEFAULT_SETTINGS, sidecar: { ...DEFAULT_SETTINGS.sidecar, idleStopMs: 1_800_000 } }
  assert.equal(migrateSettings(legacy).sidecar.idleStopMs, 0)
  const chosen = { ...DEFAULT_SETTINGS, sidecar: { ...DEFAULT_SETTINGS.sidecar, idleStopMs: 600_000 } }
  assert.equal(migrateSettings(chosen).sidecar.idleStopMs, 600_000, 'a deliberate value is kept')
})
