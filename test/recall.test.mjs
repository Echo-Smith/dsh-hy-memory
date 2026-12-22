import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  capBytes,
  collectSearchItems,
  createMemoryMessage,
  extractQuery,
  lexicalTokens,
  neutralize,
  renderRecall,
  selectRecall,
  truncateChars,
  withDeadline,
} from '../src/recall.js'
import { createRecall } from '../src/recall.js'

test('query comes from the latest direct human message only', () => {
  const messages = [
    { role: 'user', content: [{ type: 'text', text: 'first question' }], source: { kind: 'user' } },
    { role: 'assistant', content: [{ type: 'text', text: 'answer' }] },
    { role: 'user', content: [{ type: 'text', text: 'second question' }], source: { kind: 'user' } },
  ]
  assert.equal(extractQuery(messages), 'second question')
  assert.equal(extractQuery([{ role: 'assistant', content: [{ type: 'text', text: 'x' }] }]), '')
  assert.equal(extractQuery(undefined), '')
  assert.equal(extractQuery([{ role: 'user', content: [{ type: 'text', text: '/compact' }], source: { kind: 'user' } }]), '')
})

test('injected context, plugin context and our own recalls are not queries', () => {
  assert.equal(extractQuery([
    { role: 'user', content: [{ type: 'text', text: 'AGENTS.md body' }], source: { kind: 'agent-instructions' } },
  ]), '')
  assert.equal(extractQuery([
    { role: 'user', content: [{ type: 'text', text: 'recalled memory' }], source: { kind: 'hy-memory' } },
  ]), '')
  assert.equal(extractQuery([
    { role: 'user', content: [{ type: 'text', text: 'real question' }], source: { kind: 'user' } },
    { role: 'user', content: [{ type: 'text', text: 'runtime context' }], source: { kind: 'runtime-context' } },
  ]), 'real question')
})

test('memory tags inside recalled text cannot forge the envelope', () => {
  assert.equal(neutralize('a <memory>x</memory> b'), 'a [memory]x[/memory] b')
  assert.equal(neutralize('<MEMORY source="evil">hi'), '[memory]hi')
  assert.equal(neutralize('literal <memory'), 'literal [memory]')
  assert.equal(neutralize('no tags here'), 'no tags here')
  assert.equal(neutralize(''), '')
  assert.equal(neutralize(null), '')
})

test('byte caps never split a multi-byte character', () => {
  const text = '记忆记忆记忆'
  const capped = capBytes(text, 10)
  assert.ok(Buffer.byteLength(capped, 'utf8') <= 13) // 3 bytes of payload per char
  assert.ok(capped.startsWith('记忆'))
  assert.equal(capBytes('short', 100), 'short')
  assert.equal(capBytes('anything', 0), '')
  assert.equal(truncateChars('abcdef', 4), 'abc…')
  assert.equal(truncateChars('abc', 10), 'abc')
})

test('search replies flatten chat and productivity buckets', () => {
  assert.deepEqual(collectSearchItems({ memories: { normal: [{ memory_id: 'a' }], schema: [{ memory_id: 'b' }], proactive: [] } }).map((i) => i.memory_id), ['a', 'b'])
  assert.deepEqual(collectSearchItems({ memories: { normal: [] } }), [])
  const productivity = collectSearchItems({ facts: [{ fact_id: 'f1', statement: 'uses pnpm' }], experiences: [{ experience_id: 'e1', content: 'fixed it' }] })
  assert.deepEqual(productivity.map((item) => item.memory_id), ['f1', 'e1'])
  assert.equal(productivity[0].content, 'uses pnpm')
  assert.deepEqual(collectSearchItems({ vdb: { memories: [{ memory_id: 'z' }] } }).map((i) => i.memory_id), ['z'])
  assert.deepEqual(collectSearchItems(null), [])
})

test('recall merge deduplicates, filters by score, ranks and budgets', () => {
  const groups = [
    { tier: 'session', items: [{ memory_id: 's1', content: 'session thing', score: 0.9 }] },
    { tier: 'personal', items: [{ memory_id: 'p1', content: 'personal thing', score: 0.4 }] },
    {
      tier: 'project',
      items: [
        { memory_id: 'j1', content: 'project thing', score: 0.7 },
        { memory_id: 'j2', content: 'low confidence', score: 0.1 },
        { memory_id: 'p1', content: 'personal thing', score: 0.4 },
      ],
    },
  ]
  const merged = selectRecall(groups, { maxItems: 5, maxChars: 1600, minScore: 0.32 })
  assert.deepEqual(merged.items.map((item) => item.id), ['s1', 'j1', 'p1'])
  assert.equal(merged.items[0].tier, 'session')
  assert.match(merged.text, /Recalled memory for this request/)
  assert.match(merged.text, /1\. \[session\] session thing/)
  assert.doesNotMatch(merged.text, /low confidence/)

  const capped = selectRecall(groups, { maxItems: 1, maxChars: 1600, minScore: 0.32 })
  assert.equal(capped.items.length, 1)
  assert.match(capped.text, /^Recalled memory[^\n]*\n1\. \[session\]/)
})

test('recall budget drops items that do not fit, not the whole batch', () => {
  const groups = [{
    tier: 'personal',
    items: [
      { memory_id: 'long', content: 'x'.repeat(300), score: 0.9 },
      { memory_id: 'short', content: 'small', score: 0.8 },
    ],
  }]
  const merged = selectRecall(groups, { maxItems: 5, maxChars: 200, minScore: 0 })
  assert.deepEqual(merged.items.map((item) => item.id), ['long'])
  assert.ok(merged.text.length < 600)
})

test('empty merge renders nothing at all', () => {
  assert.deepEqual(selectRecall([], {}), { items: [], text: '' })
  assert.equal(renderRecall([]), '')
  assert.equal(renderRecall([{ tier: 'personal', content: '' }]), '')
})

test('injected message carries a unique id and a source the harness can attribute', () => {
  const left = createMemoryMessage('body')
  const right = createMemoryMessage('body')
  assert.equal(left.role, 'user')
  assert.deepEqual(left.content, [{ type: 'text', text: 'body' }])
  assert.equal(left.source.kind, 'hy-memory')
  assert.notEqual(left.id, right.id)
})

test('the recall block guards against profile drift and stale references', () => {
  // Two failure modes seen in practice: a profile memory looking relevant only
  // because the question shares a word with it, and a memory naming a file that
  // has since moved or been renamed.
  const text = renderRecall([{ tier: 'personal', content: 'the user works on DB performance' }])
  assert.match(text, /does not become relevant just because the question shares a word/)
  assert.match(text, /verify it still exists before relying on it/)
  assert.match(text, /1\. \[personal\] the user works on DB performance/, 'the list itself is unchanged')
})

test('a memory older than a day carries its age into the block', () => {
  const now = Date.now()
  const old = renderRecall([{ tier: 'project', content: 'deploy needs the tag', updatedAt: now - 5 * 86_400_000 }])
  assert.match(old, /, 5 days old\]/, 'the age sits beside the tier')
  const fresh = renderRecall([{ tier: 'personal', content: 'just learned', updatedAt: now }])
  assert.doesNotMatch(fresh, /days old/, 'a fresh memory is not marked')
})

test('deadline resolves null and cannot leak a late rejection', async () => {
  const slow = withDeadline(() => new Promise((resolve) => setTimeout(() => resolve('late'), 200)), 20)
  const started = Date.now()
  assert.equal(await slow, null)
  // The null result already proves the deadline won; the inner promise above
  // resolves 'late' at 200ms. Under parallel test load a 20ms timer can be
  // scheduled late, so only bound the pathological case here.
  assert.ok(Date.now() - started < 5_000)

  const failing = withDeadline(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30))
    throw new Error('too late')
  }, 10)
  assert.equal(await failing, null)
  await new Promise((resolve) => setTimeout(resolve, 40))

  assert.equal(await withDeadline(async () => 'fast', 1000), 'fast')
})

test('a cold recall waits briefly for the sidecar instead of skipping the turn', async () => {
  let calls = 0
  const client = {
    bridgeSearch: async () => ({ memories: { schema: [], proactive: [], normal: [{ memory_id: 'm1', content: 'warm memory about pnpm', session_id: 's1', score: 0.9 }] } }),
    bridgeList: async () => ({ memories: [] }),
  }
  const recall = createRecall({
    settings: () => ({ enabled: true, recall: { enabled: true, maxItems: 5, maxChars: 1200, minScore: 0.5, waitForStartMs: 800 } }),
    activity: { record() {} },
    getClient: () => null,
    warmClient: async () => { calls += 1; return client },
    contextOf: () => ({ user: 'dsh', projectKey: 'p1', sessionId: 's1', projectPath: '/tmp' }),
    log: () => {},
  })
  const messages = [{ id: 'u1', role: 'user', content: [{ type: 'text', text: 'what did we decide about the package manager?' }], source: { kind: 'user' } }]
  const out = await recall.handlePreStep({ agent: { session: { id: 's1', header: { cwd: '/tmp' } } }, messages, turn: 1, step: 1 }, async () => ({ kind: 'proceed', messages }))
  assert.equal(calls, 1)
  const texts = out.messages.map((m) => String(m.content?.[0]?.text ?? ''))
  assert.ok(texts.some((text) => /warm memory about pnpm/.test(text)), 'the recalled memory is injected')
})

test('a recall still gives up when the sidecar never becomes ready', async () => {
  const recall = createRecall({
    settings: () => ({ enabled: true, recall: { enabled: true, maxItems: 5, maxChars: 1200, minScore: 0.5, waitForStartMs: 120 } }),
    activity: { record() {} },
    getClient: () => null,
    warmClient: () => new Promise(() => {}),
    contextOf: () => ({ user: 'dsh', projectKey: 'p1', sessionId: 's1', projectPath: '/tmp' }),
    log: () => {},
  })
  const messages = [{ id: 'u1', role: 'user', content: [{ type: 'text', text: 'anything at all' }], source: { kind: 'user' } }]
  const started = Date.now()
  const out = await recall.handlePreStep({ agent: { session: { id: 's1', header: { cwd: '/tmp' } } }, messages, turn: 1, step: 1 }, async () => ({ kind: 'proceed', messages }))
  // Nothing was recalled, so the personal-write policy is withheld too: a turn
  // with no working memory path must not be told to write.
  const policies = out.messages.filter((m) => m.source?.tier === 'policy')
  assert.equal(policies.length, 0)
  assert.equal(out.messages.length, messages.length)
  assert.ok(Date.now() - started < 2000)
})

test('a memory that shares the query wording outranks a generic preference', { todo: 'overlap lifts rank but cannot close a large semantic gap; needs a specificity signal from the embedder' }, () => {
  // Real regression: "磁盘快满了，归档文件该放哪" injected only "用户偏好中文回答",
  // because a generic preference scores high on every query. The memory whose
  // text actually overlaps the question is the one answering it. Kept failing on
  // purpose: one shared bigram (文件) is not enough evidence to outweigh a 0.12
  // semantic lead, and pretending otherwise would just hide the gap.
  const now = Date.now()
  const generic = {
    id: 'generic',
    content: '用户偏好中文回答。',
    score: 0.62,
    tier: 'personal',
    updatedAt: now,
  }
  const specific = {
    id: 'specific',
    content: '用户项目中服务器备份目录约定为 /Volumes/archive/hy-backups，备份文件命名必须以 .tar.zst 结尾。',
    score: 0.505,
    tier: 'project',
    updatedAt: now,
  }
  const queryTokens = lexicalTokens('磁盘快满了，归档文件该放哪')
  const out = selectRecall(
    [{ tier: 'personal', items: [generic] }, { tier: 'project', items: [specific] }],
    { maxItems: 1, maxChars: 1200, minScore: 0.4, halfLifeDays: 30, queryTokens },
  )
  assert.equal(out.items[0]?.id, 'specific', 'the overlapping memory is picked when only one slot exists')
})

test('overlap never promotes an irrelevant memory', () => {
  const now = Date.now()
  const relevant = { id: 'relevant', content: '用户偏好中文回答。', score: 0.9, tier: 'personal', updatedAt: now }
  const weak = { id: 'weak', content: '磁盘文件命名规范。', score: 0.2, tier: 'project', updatedAt: now }
  const queryTokens = lexicalTokens('磁盘文件怎么命名')
  const out = selectRecall(
    [{ tier: 'personal', items: [relevant] }, { tier: 'project', items: [weak] }],
    { maxItems: 1, maxChars: 1200, minScore: 0.15, halfLifeDays: 30, queryTokens },
  )
  assert.equal(out.items[0]?.id, 'relevant', 'a large relevance gap still wins over literal overlap')
})

test('one long memory cannot consume the whole injection budget', () => {
  // Real regression: two 493-character session memories filled 986 of a 1200
  // character budget, so a short, better-ranked fact never got in.
  const long = 'A'.repeat(480)
  const items = [
    { id: 'long-1', content: long, score: 0.9, tier: 'session', updatedAt: Date.now() },
    { id: 'long-2', content: `${long}B`, score: 0.89, tier: 'session', updatedAt: Date.now() },
    { id: 'short', content: '发版验证码是 K3M9。', score: 0.7, tier: 'project', updatedAt: Date.now() },
  ]
  const out = selectRecall([{ tier: 'session', items: items.slice(0, 2) }, { tier: 'project', items: items.slice(2) }], {
    maxItems: 5, maxChars: 1200, minScore: 0.4, halfLifeDays: 30,
  })
  assert.equal(out.items.length, 3, 'the short fact is still injected')
  assert.ok(out.items.some((item) => item.id === 'short'), 'a long neighbour does not crowd it out')
  assert.ok(out.text.length <= 1200 + 200, 'the budget still holds')
})

test('the personal-write policy is injected once per session, not once per turn', async () => {
  // The policy rides with a real recall: a turn that recalls nothing is not told
  // to write either.
  const client = {
    bridgeSearch: async () => ({ memories: { normal: [{ memory_id: 'm1', content: 'prefers tabs', session_id: 's1', score: 0.9 }] } }),
    bridgeList: async () => ({ memories: [] }),
  }
  const recall = createRecall({
    settings: () => ({ enabled: true, recall: { enabled: true, maxItems: 5, maxChars: 1200, minScore: 0.5 } }),
    activity: { record() {} },
    getClient: () => client,
    contextOf: () => ({ user: 'dsh', projectKey: 'p1', sessionId: 's1', projectPath: '/tmp' }),
    log: () => {},
  })
  const messages = [{ id: 'u1', role: 'user', content: [{ type: 'text', text: 'anything' }], source: { kind: 'user' } }]
  const run = (turn) => recall.handlePreStep(
    { agent: { session: { id: 's1', header: { cwd: '/tmp' } } }, messages, turn, step: 1 },
    async () => ({ kind: 'proceed', messages }),
  )
  const first = await run(1)
  const second = await run(2)
  const policies = (out) => out.messages.filter((m) => m.source?.tier === 'policy')
  assert.equal(policies(first).length, 1, 'the first turn carries the policy')
  assert.equal(policies(second).length, 0, 'later turns do not repeat it')
  assert.match(String(policies(first)[0].content[0].text), /memory_add with tier "personal"/)
})

test('turning personal writes off also removes the policy', async () => {
  const client = { bridgeSearch: async () => ({ memories: { normal: [] } }), bridgeList: async () => ({ memories: [] }) }
  const recall = createRecall({
    settings: () => ({ enabled: true, recall: { enabled: true, maxItems: 5, maxChars: 1200, minScore: 0.5, personalWrites: false } }),
    activity: { record() {} },
    getClient: () => client,
    contextOf: () => ({ user: 'dsh', projectKey: 'p1', sessionId: 's1', projectPath: '/tmp' }),
    log: () => {},
  })
  const messages = [{ id: 'u1', role: 'user', content: [{ type: 'text', text: 'anything' }], source: { kind: 'user' } }]
  const out = await recall.handlePreStep(
    { agent: { session: { id: 's1', header: { cwd: '/tmp' } } }, messages, turn: 1, step: 1 },
    async () => ({ kind: 'proceed', messages }),
  )
  assert.equal(out.messages.filter((m) => m.source?.tier === 'policy').length, 0)
})

test('an injected memory reaches the onInjected callback', async () => {
  // Regression: `createRecall` read every dependency except this one, and
  // `typeof <unbound> === 'function'` is simply false, so injection worked while
  // every counter and journal entry silently never happened.
  const seen = []
  const client = {
    bridgeSearch: async () => ({
      memories: { normal: [{ memory_id: 'm1', content: 'the build uses pnpm workspaces', session_id: 's1', score: 0.9 }] },
    }),
  }
  const recall = createRecall({
    settings: () => ({ enabled: true, recall: { enabled: true, maxItems: 5, maxChars: 1200, minScore: 0.5 } }),
    activity: { record() {} },
    getClient: () => client,
    warmClient: async () => client,
    contextOf: () => ({ user: 'dsh', projectKey: 'p1', sessionId: 's1', projectPath: '/tmp' }),
    log: () => {},
    onInjected: (info) => seen.push(info),
  })
  const messages = [{ id: 'u1', role: 'user', content: [{ type: 'text', text: 'what package manager does the build use?' }], source: { kind: 'user' } }]
  const out = await recall.handlePreStep(
    { agent: { session: { id: 's1', header: { cwd: '/tmp' } } }, messages, turn: 1, step: 1 },
    async () => ({ kind: 'proceed', messages }),
  )
  assert.equal(seen.length, 1, 'the callback fires exactly once')
  assert.equal(seen[0].items, 1, 'it reports how many memories went in')
  assert.ok(Array.isArray(seen[0].entries) && seen[0].entries.length === 1, 'it carries the injected entries')
  assert.match(seen[0].entries[0].preview, /pnpm workspaces/, 'each entry carries a preview for usage scoring')
  assert.ok(out.messages.length > messages.length, 'the memory message is still injected')
})

test('default chat recall merges project and session searches into one request and caches lexical fallback', async () => {
  const searchPayloads = []
  let listCalls = 0
  const client = {
    bridgeSearch: async (payload) => {
      searchPayloads.push(payload)
      if (payload.agent_ids?.[0] === 'personal') {
        return { memories: { normal: [{ memory_id: 'p1', content: 'prefers concise replies', agent_id: 'personal', score: 0.72 }] } }
      }
      return {
        memories: {
          normal: [
            { memory_id: 'j1', content: 'project uses esbuild bundler', agent_id: 'project:p1', session_id: 'project', score: 0.85 },
            { memory_id: 's1', content: 'current session verified panel smoke', agent_id: 'project:p1', session_id: 's1', score: 0.81 },
            { memory_id: 'other', content: 'other session note', agent_id: 'project:p1', session_id: 's2', score: 0.99 },
          ],
        },
      }
    },
    bridgeList: async () => {
      listCalls += 1
      return { memories: [] }
    },
  }
  const recall = createRecall({
    settings: () => ({ enabled: true, recall: { enabled: true, maxItems: 5, maxChars: 1600, minScore: 0.32 } }),
    activity: { record() {} },
    getClient: () => client,
    contextOf: () => ({ user: 'dsh', projectKey: 'p1', sessionId: 's1', projectPath: '/tmp' }),
    log: () => {},
  })
  const messages = [{ id: 'u1', role: 'user', content: [{ type: 'text', text: 'check esbuild smoke' }], source: { kind: 'user' } }]
  const out = await recall.handlePreStep(
    { agent: { session: { id: 's1', header: { cwd: '/tmp' } } }, messages, turn: 1, step: 1 },
    async () => ({ kind: 'proceed', messages }),
  )
  assert.equal(searchPayloads.length, 2, '3 tier searches collapse into 2 (personal + combined project/session)')
  const text = out.messages.map((m) => String(m.content?.[0]?.text ?? '')).join('\n')
  assert.match(text, /\[project\] project uses esbuild bundler/)
  assert.match(text, /\[session\] current session verified panel smoke/)
  assert.doesNotMatch(text, /other session note/, 'foreign session hits are still excluded')
  assert.equal(listCalls, 1, 'lexical top-up hits bridgeList at most once per turn')

  // Second turn within 15s reuses the lexical snapshot cache without hitting bridgeList again.
  await recall.handlePreStep(
    { agent: { session: { id: 's1', header: { cwd: '/tmp' } } }, messages, turn: 2, step: 1 },
    async () => ({ kind: 'proceed', messages }),
  )
  assert.equal(listCalls, 1, 'second turn reuses cached lexical snapshot within TTL')
})
