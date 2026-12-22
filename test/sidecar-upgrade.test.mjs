import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { SDK_VERSION, ensureVenvSdk } from '../src/sidecar.js'

test('pinned hy-memory SDK version is 2.0.17', () => {
  assert.equal(SDK_VERSION, '2.0.17')
})

test('ensureVenvSdk skips installation when venv.json already matches targetVersion', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hy-upgrade-noop-'))
  const metaPath = join(dir, 'venv.json')
  writeFileSync(metaPath, JSON.stringify({ sdkVersion: '2.0.17' }))
  let ran = false
  try {
    const result = await ensureVenvSdk({
      python: '/fake/python',
      targetVersion: '2.0.17',
      metaPath,
      runFn: async () => { ran = true },
    })
    assert.equal(ran, false)
    assert.equal(result.sdkVersion, '2.0.17')
    assert.equal(result.upgraded, false)
    assert.equal(result.upgradeError, '')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('ensureVenvSdk upgrades an older venv in place and records previousSdkVersion', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hy-upgrade-ok-'))
  const metaPath = join(dir, 'venv.json')
  writeFileSync(metaPath, JSON.stringify({ sdkVersion: '2.0.13', installedAt: '2026-11-02T00:00:00Z' }))
  const commands = []
  const states = []
  try {
    const result = await ensureVenvSdk({
      python: '/fake/venv/bin/python',
      targetVersion: '2.0.17',
      metaPath,
      findUvFn: async () => '/usr/bin/uv',
      runFn: async (cmd, args) => { commands.push([cmd, ...args]) },
      probeVersion: async () => '2.0.17',
      onUpgrading: () => states.push('installing'),
      onIdle: () => states.push('idle'),
    })
    assert.equal(result.upgraded, true)
    assert.equal(result.sdkVersion, '2.0.17')
    assert.equal(result.upgradeError, '')
    assert.deepEqual(states, ['installing', 'idle'])
    assert.deepEqual(commands, [['/usr/bin/uv', 'pip', 'install', '--python', '/fake/venv/bin/python', 'hy-memory==2.0.17', 'tokenizers<1']])
    const saved = JSON.parse(readFileSync(metaPath, 'utf8'))
    assert.equal(saved.sdkVersion, '2.0.17')
    assert.equal(saved.previousSdkVersion, '2.0.13')
    assert.ok(saved.upgradedAt)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('ensureVenvSdk falls back to the existing SDK when an offline upgrade fails', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hy-upgrade-offline-'))
  const metaPath = join(dir, 'venv.json')
  writeFileSync(metaPath, JSON.stringify({ sdkVersion: '2.0.13' }))
  const logs = []
  try {
    const result = await ensureVenvSdk({
      python: '/fake/venv/bin/python',
      targetVersion: '2.0.17',
      metaPath,
      findUvFn: async () => '/usr/bin/uv',
      runFn: async () => { throw new Error('Network is unreachable') },
      log: (msg) => logs.push(msg),
    })
    assert.equal(result.upgraded, false)
    assert.equal(result.sdkVersion, '2.0.13')
    assert.match(result.upgradeError, /Network is unreachable/)
    assert.ok(logs.some((line) => line.includes('continuing with 2.0.13')))
    // venv.json must keep the previous version so the next online start retries.
    assert.equal(JSON.parse(readFileSync(metaPath, 'utf8')).sdkVersion, '2.0.13')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('ensureVenvSdk throws when upgrade fails and no usable SDK is installed', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hy-upgrade-broken-'))
  const metaPath = join(dir, 'venv.json')
  try {
    await assert.rejects(
      ensureVenvSdk({
        python: '/fake/venv/bin/python',
        targetVersion: '2.0.17',
        metaPath,
        findUvFn: async () => null,
        runFn: async () => { throw new Error('pip failed') },
        probeVersion: async () => '',
      }),
      /pip failed/,
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
