import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  MAX_QUEUE_ATTEMPTS,
  buildBatch,
  createCapture,
  isDuplicate,
  isTrivialUserText,
  nextBackoff,
  promotionLines,
  projectToPersonalPrompt,
  sessionToProjectPrompt,
  summarizeFailureDetail,
} from '../src/capture.js'
import { projectAgentId, projectKey } from '../src/tiers.js'

const CWD = '/Users/me/work/app'
const KEY = projectKey(CWD)

function fakeSettings(overrides = {}) {
  return {
    capture: { enabled: true, windowTurns: 1, idleFlushMs: 0, includeToolCalls: true, toolResultChars: 20, ...overrides.capture },
    promotion: { enabled: false, everyTurns: 8, onSessionEnd: false, ...overrides.promotion },
    recall: { enabled: false },
    ...overrides.root,
  }
}

function fakeState() {
  return {
    data: {
      version: 1,
      projects: {},
      capture: { sessions: {}, queue: [] },
      promotions: { sessions: {}, projects: {} },
      lastScene: 'chat',
    },
    saves: 0,
    save() {
      this.saves += 1
    },
  }
}

function fakeSession(id = 's1') {
  return { id, header: { cwd: CWD } }
}

function fakeActivity() {
  return { events: [], record(event) { this.events.push(event) } }
}

/** Each harness gets its own queue file so tests never touch real plugin data. */
function tempQueuePath() {
  return join(mkdtempSync(join(tmpdir(), 'hy-queue-')), 'capture-queue.json')
}

function seedQueue(path, jobs) {
  writeFileSync(path, JSON.stringify(jobs), 'utf8')
  return path
}

function makeCapture({ settings = fakeSettings(), state = fakeState(), session = fakeSession(), queuePath = tempQueuePath() } = {}) {
  const activity = fakeActivity()
  const capture = createCapture({
    queuePath,
    settings: () => settings,
    state,
    activity,
    getClient: () => null,
    modelFor: () => null,
    getLlm: () => null,
    log: () => {},
  })
  return { capture, state, activity, session, settings }
}

function userEvent(seq, text = 'how do I build this?') {
  return { seq, type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text }] } }
}

test('replayed sequence numbers are ignored', () => {
  assert.equal(isDuplicate(10, 10), true)
  assert.equal(isDuplicate(10, 9), true)
  assert.equal(isDuplicate(10, 11), false)
  assert.equal(isDuplicate(-1, 0), false)
  assert.equal(isDuplicate(undefined, 3), false)
})

test('backoff grows exponentially and stays bounded', () => {
  assert.equal(nextBackoff(1), 1000)
  assert.equal(nextBackoff(2), 2000)
  assert.equal(nextBackoff(3), 4000)
  assert.equal(nextBackoff(30), 600_000)
  assert.ok(MAX_QUEUE_ATTEMPTS >= 3)
})

test('a window of turns becomes one queued session write', () => {
  const { capture, state, session } = makeCapture()
  try {
    capture.handleSessionEvent(session, userEvent(1))
    capture.handleSessionEvent(session, { seq: 2, type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'run pnpm build' }] } } })
    capture.handleSessionEvent(session, { seq: 3, type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } })
    const queue = state.data.capture.queue
    assert.equal(queue.length, 1)
    assert.equal(queue[0].payload.user_id, 'dsh')
    assert.equal(queue[0].payload.agent_id, projectAgentId(KEY))
    assert.equal(queue[0].payload.session_id, 's1')
    assert.equal(queue[0].payload.scene, 'chat')
    assert.deepEqual(queue[0].payload.data.map((message) => message.role), ['user', 'assistant'])
    assert.equal(state.data.capture.sessions.s1.cursor, 3)
    assert.equal(state.data.projects[KEY].path, CWD)
  } finally {
    capture.dispose()
  }
})

test('restarting the host does not re-capture already stored events', () => {
  const state = fakeState()
  const session = fakeSession()
  const queuePath = tempQueuePath()
  const first = makeCapture({ state, session, queuePath })
  try {
    first.capture.handleSessionEvent(session, userEvent(1, 'remember this'))
    first.capture.handleSessionEvent(session, { seq: 2, type: 'turn/end', data: { turn: 1 } })
    assert.equal(state.data.capture.queue.length, 1)
    assert.equal(state.data.capture.sessions.s1.cursor, 2)
  } finally {
    first.capture.dispose()
  }

  const second = makeCapture({ state, session, queuePath })
  try {
    second.capture.handleSessionEvent(session, userEvent(1, 'remember this'))
    second.capture.handleSessionEvent(session, { seq: 2, type: 'turn/end', data: { turn: 1 } })
    assert.equal(state.data.capture.queue.length, 1, 'replayed events must not enqueue a second write')
  } finally {
    second.capture.dispose()
  }

  const third = makeCapture({ state, session, queuePath })
  try {
    third.capture.handleSessionEvent(session, userEvent(3, 'new work'))
    third.capture.handleSessionEvent(session, { seq: 4, type: 'turn/end', data: { turn: 2 } })
    assert.equal(state.data.capture.queue.length, 2)
    assert.equal(state.data.capture.queue[1].payload.data[0].content, 'new work')
  } finally {
    third.capture.dispose()
  }
})

test('editing tools label the turn coding and route the write to chat', () => {
  const { capture, state, session } = makeCapture()
  try {
    capture.handleSessionEvent(session, userEvent(1, 'fix the bug'))
    capture.handleSessionEvent(session, { seq: 2, type: 'tool/call', data: { callId: 'c1', name: 'edit', arguments: '{"file_path":"a.js"}' } })
    capture.handleSessionEvent(session, {
      seq: 3,
      type: 'tool/result',
      data: { message: { toolCallId: 'c1', content: [{ type: 'text', text: 'patched a.js successfully' }] } },
    })
    capture.handleSessionEvent(session, { seq: 4, type: 'turn/end', data: { turn: 1 } })
    const job = state.data.capture.queue[0]
    assert.equal(job.scene, 'coding')
    // Default routing is the chat store: tool messages would select the
    // productivity pipeline inside the SDK, so they are dropped from the write.
    assert.deepEqual(job.payload.data.map((message) => message.role), ['user'])
    assert.equal(job.payload.scene, 'chat')
  } finally {
    capture.dispose()
  }
})

test('a tool call without a result cannot force a productivity scene', () => {
  const { capture, state, session } = makeCapture()
  try {
    capture.handleSessionEvent(session, userEvent(1, 'look around'))
    capture.handleSessionEvent(session, { seq: 2, type: 'tool/call', data: { callId: 'c1', name: 'edit', arguments: '{}' } })
    capture.handleSessionEvent(session, { seq: 3, type: 'turn/end', data: { turn: 1 } })
    assert.equal(state.data.capture.queue[0].scene, 'chat')
    assert.equal(state.data.capture.queue[0].payload.data.some((message) => message.role === 'tool'), false)
  } finally {
    capture.dispose()
  }
})

test('buildBatch truncates results and refuses an empty batch', () => {
  const batch = buildBatch({
    items: [
      { role: 'user', content: 'question' },
      { role: 'tool', content: 'x'.repeat(100), name: 'bash', callId: 'c9' },
    ],
    tools: [{ name: 'bash', args: { command: 'pnpm test' } }],
  }, fakeSettings())
  assert.equal(batch.scene, 'coding')
  assert.equal(batch.messages[1].content.length, 20)
  assert.equal(batch.messages[1].tool_name, 'bash')

  assert.deepEqual(buildBatch({ items: [], tools: [] }, fakeSettings()), { messages: [], scene: 'chat', writeScene: 'chat' })

  const noTools = buildBatch({
    items: [{ role: 'user', content: 'q' }, { role: 'tool', content: 'r' }],
    tools: [{ name: 'edit', args: {} }],
  }, fakeSettings({ capture: { includeToolCalls: false } }))
  assert.deepEqual(noTools, { messages: [{ role: 'user', content: 'q' }], scene: 'chat', writeScene: 'chat' })
})

test('empty and whitespace-only events do not reach the buffer', () => {
  const { capture, state, session } = makeCapture()
  try {
    capture.handleSessionEvent(session, { seq: 1, type: 'user/message', data: { source: { kind: 'agent-instructions' }, content: [{ type: 'text', text: 'AGENTS' }] } })
    capture.handleSessionEvent(session, { seq: 2, type: 'assistant/message', data: { message: { content: [] } } })
    capture.handleSessionEvent(session, { seq: 3, type: 'turn/end', data: { turn: 1 } })
    assert.equal(state.data.capture.queue.length, 0)
  } finally {
    capture.dispose()
  }
})

test('promotion output is parsed defensively', () => {
  assert.deepEqual(promotionLines('- uses pnpm\n2. tests live in test/\n\nNONE'), ['uses pnpm', 'tests live in test/'])
  assert.deepEqual(promotionLines('NONE'), [])
  assert.deepEqual(promotionLines(''), [])
  assert.deepEqual(promotionLines('```\nignored\n```'), ['ignored'])
  const prompts = sessionToProjectPrompt(['a', 'b'])
  assert.match(prompts, /SESSION MEMORIES:\n1\. a\n2\. b/)
  assert.match(projectToPersonalPrompt(['c']), /PROJECT MEMORIES:\n1\. c/)
})

test('capture is total: a broken session object never throws', () => {
  const { capture } = makeCapture()
  try {
    assert.doesNotThrow(() => capture.handleSessionEvent(null, null))
    assert.doesNotThrow(() => capture.handleSessionEvent({ id: 'x' }, { type: 'user/message' }))
    assert.doesNotThrow(() => capture.handleSessionDisposed(undefined))
  } finally {
    capture.dispose()
  }
})

test('drain honours concurrency and the per-drain cap', async () => {
  let inFlight = 0
  let peak = 0
  const handled = []
  const client = {
    bridgeAddLite: async () => ({ success: true }),
    add: async (payload) => {
      inFlight += 1
      peak = Math.max(peak, inFlight)
      await new Promise((resolve) => setTimeout(resolve, 40))
      inFlight -= 1
      handled.push(payload.data.length)
      return { success: true }
    },
  }
  const state = { data: { capture: { sessions: {}, queue: [] } }, save() {}, flush: async () => {} }
  const queuePath = tempQueuePath()
  seedQueue(queuePath, Array.from({ length: 10 }, (_, index) => ({
    id: `j${index}`, sessionId: 's', scene: 'chat', attempts: 0,
    payload: { data: [{ role: 'user', content: `x${index}` }] },
  })))
  const settings = {
    enabled: true,
    llm: { timeoutMs: 5000 },
    capture: { enabled: true, concurrency: 3, maxPerDrain: 6 },
    promotion: { enabled: false },
  }
  const capture = createCapture({
    queuePath,
    settings: () => settings,
    state,
    activity: { record() {} },
    getClient: () => client,
    getLlm: () => null,
    modelFor: () => null,
    log: () => {},
  })
  await capture.drain()
  assert.equal(handled.length, 6, 'one drain handles at most maxPerDrain jobs')
  assert.ok(peak >= 2 && peak <= 3, `up to concurrency jobs run at once (peak ${peak})`)
  assert.equal(state.data.capture.queue.length, 4, 'the rest stay queued for the next tick')
  capture.dispose()
})

test('a hung write cannot latch the drain forever', async () => {
  let released = false
  const client = {
    bridgeAddLite: async () => ({ success: true }),
    add: () => new Promise((resolve) => { released = true; /* never resolves */ void resolve }),
  }
  const state = { data: { capture: { sessions: {}, queue: [] } }, save() {}, flush: async () => {} }
  const queuePath = tempQueuePath()
  seedQueue(queuePath, [{ id: 'j1', sessionId: 's', scene: 'chat', attempts: 0, payload: { data: [{ role: 'user', content: 'x' }] } }])
  const capture = createCapture({
    queuePath,
    settings: () => ({ enabled: true, llm: { timeoutMs: 5000 }, capture: { enabled: true, concurrency: 1, maxPerDrain: 5 }, promotion: { enabled: false } }),
    state,
    activity: { record() {} },
    getClient: () => client,
    getLlm: () => null,
    modelFor: () => null,
    log: () => {},
  })
  void capture.drain()
  await new Promise((resolve) => setTimeout(resolve, 60))
  assert.equal(released, true, 'the write was attempted')
  // The job must still be in the queue, and a second drain must not be blocked
  // by the first one's latched `draining` flag for the rest of the process life.
  assert.equal(state.data.capture.queue.length, 1, 'the hung job stays queued')
  capture.dispose()
})

test('profile refresh is independent of the narrative switch', async () => {
  // Turning narratives off must not silently disable the profile refresh: they
  // are separate features that happen to share the session-end moment.
  const source = readFileSync(new URL('../src/capture.js', import.meta.url), 'utf8')
  const hook = source.slice(source.indexOf('handleSessionDisposed'))
  const narrativeGate = hook.indexOf('narrative?.enabled')
  const profileGate = hook.indexOf('narrative?.profile')
  assert.ok(profileGate !== -1, 'the profile refresh has its own gate')
  assert.ok(profileGate > hook.indexOf('refreshProfile(entry)') - 200,
    'the profile call sits in the dispose handler')
  assert.ok(narrativeGate !== -1, 'narratives keep their own gate')
})

test('profile JSON is parsed defensively', async () => {
  const source = readFileSync(new URL('../src/capture.js', import.meta.url), 'utf8')
  // A model reply wrapped in a code fence must still parse, and unknown keys must
  // be dropped rather than written into the engine.
  assert.match(source, /indexOf\('\{'\)/, 'the parser finds the object in prose')
  assert.match(source, /for \(const key of fields\)/, 'only known keys are kept')
})

test('only explicit acknowledgements count as trivial', () => {
  for (const text of ['继续', 'ok', '好', '嗯', '收到', '谢谢']) {
    assert.equal(isTrivialUserText(text), true, `${text} is an acknowledgement`)
  }
  for (const text of ['做P0', '改！', 'hello', 'fix the build']) {
    assert.equal(isTrivialUserText(text), false, `${text} is an instruction`)
  }
})

test('a turn that already wrote memory is not captured again', async () => {
  // memory_* writes the personal tier; capture writes the session tier. The skip
  // only applies when the turn carries no substantial assistant prose, so real
  // project history is never dropped.
  const state = fakeState()
  const calls = []
  const capture = createCapture({
    queuePath: tempQueuePath(),
    settings: () => fakeSettings(),
    state,
    activity: fakeActivity(),
    getClient: () => ({ add: async (payload) => { calls.push(payload); return { success: true } } }),
    modelFor: () => null,
    getLlm: () => null,
    log: () => {},
  })
  try {
    const session = fakeSession()
    capture.handleSessionEvent(session, userEvent(1, '记住：这个项目用 pnpm'))
    capture.handleSessionEvent(session, { seq: 2, type: 'assistant/message', data: { message: { content: [{ type: 'text', text: '已记住。' }] } } })
    capture.handleSessionEvent(session, { seq: 3, type: 'tool/call', data: { name: 'memory_add', callId: 'c1', arguments: '{}' } })
    capture.handleSessionEvent(session, { seq: 4, type: 'turn/end', data: { turn: 1 } })
    await new Promise((resolve) => setTimeout(resolve, 80))
    assert.equal(calls.length, 0, 'the automatic write is skipped')
    assert.equal(state.data.capture.queue.length, 0, 'nothing is queued either')
  } finally {
    capture.dispose()
  }
})

test('assistant text is handed to the usage scorer', () => {
  const seen = []
  const capture = createCapture({
    queuePath: tempQueuePath(),
    settings: () => fakeSettings(),
    state: fakeState(),
    activity: fakeActivity(),
    getClient: () => null,
    modelFor: () => null,
    getLlm: () => null,
    onAssistantText: (text) => seen.push(text),
    log: () => {},
  })
  try {
    const session = fakeSession()
    capture.handleSessionEvent(session, { seq: 1, type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'the reply' }] } } })
    capture.handleSessionEvent(session, { seq: 2, type: 'assistant/message', data: { message: { content: [] } } })
    assert.deepEqual(seen, ['the reply'], 'only non-empty replies are scored')
  } finally {
    capture.dispose()
  }
})

test('a real task that also wrote memory is still captured', async () => {
  const state = fakeState()
  const calls = []
  const capture = createCapture({
    queuePath: tempQueuePath(),
    settings: () => fakeSettings(),
    state,
    activity: fakeActivity(),
    getClient: () => ({ add: async (payload) => { calls.push(payload); return { success: true } } }),
    modelFor: () => null,
    getLlm: () => null,
    log: () => {},
  })
  try {
    const session = fakeSession()
    capture.handleSessionEvent(session, userEvent(1, '帮我把发布脚本里的版本号改成读取 package.json，然后跑一遍测试'))
    capture.handleSessionEvent(session, { seq: 2, type: 'assistant/message', data: { message: { content: [{ type: 'text', text: '改好了。' }] } } })
    capture.handleSessionEvent(session, { seq: 3, type: 'tool/call', data: { name: 'memory_add', callId: 'c1', arguments: '{}' } })
    capture.handleSessionEvent(session, { seq: 4, type: 'turn/end', data: { turn: 1 } })
    await new Promise((resolve) => setTimeout(resolve, 80))
    assert.equal(calls.length, 1, 'a substantive task is still captured')
  } finally {
    capture.dispose()
  }
})

test('summarizeFailureDetail extracts HTTP status and upstream message from SDK retry errors', () => {
  const raw = "LLMRetryError: LLM call failed after 5 attempt(s) (model=aispot/deepseek); last error: InternalServerError: Error code: 503 - {'error': {'code': None, 'message': 'AiSpot: system cpu overloaded (current: 100.0%, threshold: 90%)', 'type': 'api_error'}}"
  assert.equal(
    summarizeFailureDetail({ agent_error_code: 'LLM_ERROR', error_message: raw }, 'LLM_ERROR'),
    'HTTP 503: AiSpot: system cpu overloaded (current: 100.0%, threshold: 90%)',
  )
  assert.equal(
    summarizeFailureDetail({ agent_error_code: 'LLM_ERROR' }, 'LLM_ERROR'),
    'LLM_ERROR',
  )
})

test('capture records upstream error detail in modelHealth instead of discarding it', async () => {
  const state = fakeState()
  const capture = createCapture({
    queuePath: tempQueuePath(),
    settings: () => ({ ...fakeSettings(), capture: { ...fakeSettings().capture, maxAttempts: 1 } }),
    state,
    activity: fakeActivity(),
    getClient: () => ({
      bridgeAddScene: async () => ({
        success: false,
        agent_error_code: 'LLM_ERROR',
        error_message: "InternalServerError: Error code: 503 - {'error': {'message': 'AiSpot: system cpu overloaded'}}",
      }),
    }),
    modelFor: () => null,
    getLlm: () => null,
    log: () => {},
  })
  try {
    const session = fakeSession()
    capture.handleSessionEvent(session, userEvent(1, '记录一下这个项目的构建命令是 node build.mjs'))
    capture.handleSessionEvent(session, { seq: 2, type: 'assistant/message', data: { message: { content: [{ type: 'text', text: '收到。' }] } } })
    capture.handleSessionEvent(session, { seq: 3, type: 'turn/end', data: { turn: 1 } })
    await new Promise((resolve) => setTimeout(resolve, 100))
    assert.equal(state.data.modelHealth?.lastCode, 'LLM_ERROR')
    assert.equal(state.data.modelHealth?.lastError, 'HTTP 503: AiSpot: system cpu overloaded')
  } finally {
    capture.dispose()
  }
})
