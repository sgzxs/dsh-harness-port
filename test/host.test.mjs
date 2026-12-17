import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import test from 'node:test'

import { apply, VERSION } from '../index.js'
import { analysisId } from '../lib/analysis.js'
import { defaultExecution } from '../lib/execution.js'

const settle = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms))

/** Small in-memory Host harness: no real models, files, or external services. */
function createHost({ store = new Map(), services = {} } = {}) {
  const effects = []
  const listeners = new Map()
  const registeredTools = new Map()
  const routes = []
  const tables = {
    get(name) {
      if (!store.has(name)) store.set(name, new Map())
      return store.get(name)
    },
  }
  const table = (name) => {
    const map = tables.get(name)
    const copy = (value) => structuredClone(value)
    return {
      get: (key) => {
        const value = map.get(key)
        return value === undefined ? undefined : copy(value)
      },
      put: async (key, value) => { map.set(key, copy(value)) },
      delete: async (key) => { map.delete(key) },
      entries: () => [...map.entries()].map(([key, value]) => [key, copy(value)])[Symbol.iterator](),
    }
  }
  const ctx = {
    effect(callback) {
      const cleanup = callback()
      if (typeof cleanup === 'function') effects.push(cleanup)
      return cleanup
    },
    on(event, callback) {
      if (!listeners.has(event)) listeners.set(event, new Set())
      listeners.get(event).add(callback)
      return () => listeners.get(event)?.delete(callback)
    },
    get(name) { return services[name] },
    tools: {
      register(definition) {
        if (registeredTools.has(definition.name)) throw new Error(`duplicate tool ${definition.name}`)
        registeredTools.set(definition.name, definition)
        return () => {
          if (registeredTools.get(definition.name) === definition) registeredTools.delete(definition.name)
        }
      },
    },
    fs: {},
    storageDomain: { open: async () => ({ table, close: async () => {} }) },
    webServer: {
      register(route) {
        routes.push(route)
        return () => {}
      },
    },
  }
  apply(ctx)
  return {
    store,
    registeredTools,
    routes,
    emit(event, payload) {
      for (const callback of listeners.get(event) ?? []) callback(payload)
    },
    async dispose() {
      for (const cleanup of effects.splice(0).reverse()) {
        try { await cleanup() } catch { /* already disposed */ }
      }
      await settle(10)
    },
  }
}

async function http(host, method, path, body) {
  const route = host.routes.find((item) => item.kind === 'prefix' && item.path === '/harness-port')
  assert.ok(route, 'HTTP API route was not registered')
  const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body), 'utf8')])
  req.method = method
  req.url = path
  req.headers = {}
  let status = 0
  let text = ''
  const res = {
    writeHead(code) { status = code },
    end(chunk) { if (chunk !== undefined) text += String(chunk) },
  }
  await route.handler(req, res)
  return { status, data: text === '' ? null : JSON.parse(text) }
}

function fakeScheduler() {
  const agents = new Map()
  let sequence = 0
  const calls = { create: [], rename: [], prompt: [], cancel: [], state: [] }
  const workspace = {
    id: 'workspace-test', title: '调度测试工作区', path: 'C:\\port-test-workspace',
    sessionIds: [], async status() { return 'ok' },
  }
  const controller = {
    async create({ workspaceId }) {
      calls.create.push({ workspaceId })
      const sessionId = `session-test-${++sequence}`
      workspace.sessionIds.push(sessionId)
      agents.set(sessionId, { id: sessionId, status: 'idle', session: { id: sessionId } })
      return { sessionId }
    },
    async rename({ sessionId, title }) {
      calls.rename.push({ sessionId, title })
      return { sessionId, title }
    },
    async prompt(request) {
      calls.prompt.push(structuredClone(request))
      const agent = agents.get(request.sessionId)
      assert.ok(agent, 'prompt target must be a real fake Session')
      agent.status = 'running'
      return { accepted: true }
    },
    cancel({ sessionId }) {
      calls.cancel.push(sessionId)
      const agent = agents.get(sessionId)
      if (agent) agent.status = 'idle'
      return { accepted: true }
    },
    async state({ sessionId }) {
      calls.state.push(sessionId)
      const agent = agents.get(sessionId)
      return { running: agent?.status === 'running', active: agent !== undefined }
    },
  }
  const services = {
    workspaceRegistry: { get: (id) => id === workspace.id ? workspace : undefined },
    sessionController: controller,
    agents: { get: (id) => agents.get(id) },
  }
  return { agents, calls, services, workspace }
}

const project = (id, state, extra = {}) => ({
  title: 'Interrupted test plan', harness: 'Test harness', tool: 'InterruptedTask',
  summary: 'Synthetic plan for recovery.', category: 'local', complexity: 'low',
  status: 'in-progress', completedSteps: [], note: '', analysis: { steps: [{ id: 'contract', title: 'Contract' }] },
  target: null, execution: { ...defaultExecution(), state, sessionId: 'session-orphan', runId: 'run-orphan', runCount: 1, lastKnownAgentStatus: state === 'starting' ? 'unknown' : 'running' },
  createdAt: 1, updatedAt: 2, ...extra,
})

test('Host API drives a real start → pause → resume → awaiting-review → cancel state cycle', async () => {
  const fake = fakeScheduler()
  const host = createHost({ services: fake.services })
  try {
    assert.match(VERSION, /^0\.3\.0-beta\.\d+$/)
    assert.ok(host.registeredTools.has('port_analyze_target'))
    const analyze = host.registeredTools.get('port_analyze_target')
    const analyzed = await analyze.execute({
      harness: 'Host API test harness', tool: 'LifecycleProbe',
      summary: 'A local synthetic lifecycle probe used by the automated Host test.',
      signals: ['local-compute'], save: true,
    })
    assert.match(analyzed.text, /移植分析已保存为计划/)
    const id = analysisId('Host API test harness', 'LifecycleProbe')

    let response = await http(host, 'GET', '/harness-port/state')
    assert.equal(response.status, 200)
    assert.equal(response.data.version, VERSION)
    assert.equal(response.data.projects.find((item) => item.id === id).execution.state, 'idle')

    response = await http(host, 'POST', '/harness-port/projects/target', {
      id, target: { workspaceId: 'workspace-test', sessionMode: 'new', sessionId: null },
    })
    assert.equal(response.status, 200)
    assert.equal(response.data.project.target.workspaceId, 'workspace-test')

    response = await http(host, 'POST', '/harness-port/projects/control', { id, action: 'start' })
    assert.equal(response.status, 200)
    let current = response.data.state.projects.find((item) => item.id === id)
    assert.equal(current.execution.state, 'running')
    assert.equal(current.execution.runCount, 1)
    assert.equal(current.execution.sessionId, 'session-test-1')
    assert.equal(current.execution.sessionTitle, '移植 · LifecycleProbe')
    assert.equal(current.execution.lastKnownAgentStatus, 'running')
    assert.equal(fake.calls.create.length, 1)
    assert.equal(fake.calls.rename[0].title, '移植 · LifecycleProbe')
    assert.equal(fake.calls.prompt.length, 1)
    assert.equal(fake.calls.prompt[0].sessionId, 'session-test-1')
    assert.match(fake.calls.prompt[0].content[0].text, /Harness Port Workbench 指派/)
    assert.match(fake.calls.prompt[0].content[0].text, /只读检查|按已保存范围推进/)
    assert.ok(host.registeredTools.has('notebook_edit'), 'seeded managed tool should register')

    // Target is locked while an Agent owns the task.
    response = await http(host, 'POST', '/harness-port/projects/target', {
      id, target: { workspaceId: 'workspace-test', sessionMode: 'new' },
    })
    assert.equal(response.status, 409)

    response = await http(host, 'POST', '/harness-port/projects/control', { id, action: 'pause' })
    assert.equal(response.status, 200)
    await settle(50)
    response = await http(host, 'GET', '/harness-port/state')
    current = response.data.projects.find((item) => item.id === id)
    assert.equal(current.execution.state, 'paused')
    assert.equal(typeof current.execution.pausedAt, 'number')
    assert.equal(current.execution.lastKnownAgentStatus, 'idle')
    assert.equal(fake.calls.cancel.length, 1)

    response = await http(host, 'POST', '/harness-port/projects/control', { id, action: 'resume' })
    assert.equal(response.status, 200)
    current = response.data.state.projects.find((item) => item.id === id)
    assert.equal(current.execution.state, 'running')
    assert.equal(current.execution.runCount, 2)
    assert.equal(current.execution.sessionId, 'session-test-1', 'resume must keep the same Session')
    assert.equal(current.execution.pausedAt, null)
    assert.equal(fake.calls.prompt.length, 2)
    assert.match(fake.calls.prompt[1].content[0].text, /这是暂停\/待验收后的续作/)

    const agent = fake.agents.get('session-test-1')
    agent.status = 'idle'
    host.emit('agent/status', { agent })
    await settle(80)
    response = await http(host, 'GET', '/harness-port/state')
    current = response.data.projects.find((item) => item.id === id)
    assert.equal(current.execution.state, 'awaiting_review')
    assert.equal(current.execution.lastKnownAgentStatus, 'idle')
    assert.equal(typeof current.execution.completedAt, 'number')
    assert.equal(current.status, 'verifying', 'only reconciliation, not fake completion, may advance to review')
    assert.notEqual(current.status, 'done')

    response = await http(host, 'POST', '/harness-port/projects/control', { id, action: 'cancel' })
    assert.equal(response.status, 200)
    current = response.data.state.projects.find((item) => item.id === id)
    assert.equal(current.execution.state, 'cancelled')
    assert.equal(current.status, 'blocked')

    response = await http(host, 'POST', '/harness-port/projects/delete', { id })
    assert.equal(response.status, 200)
    assert.equal(response.data.state.projects.some((item) => item.id === id), false)
  } finally {
    await host.dispose()
  }
})

test('a fresh Host instance reconciles a persisted in-flight task without a live Agent object', async () => {
  const id = 'interrupted-after-restart'
  const store = new Map([
    ['tools', new Map()],
    ['meta', new Map([['seeded-v1', { value: true }]])],
    ['projects', new Map([[id, project(id, 'running')]])],
  ])
  const stateCalls = []
  const services = {
    agents: { get: () => undefined },
    sessionController: {
      async state({ sessionId }) {
        stateCalls.push(sessionId)
        return { running: false, active: false }
      },
    },
  }
  const host = createHost({ store, services })
  try {
    let recovered
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await settle(10)
      recovered = store.get('projects').get(id)
      if (recovered?.execution?.state === 'awaiting_review') break
    }
    assert.equal(recovered.execution.state, 'awaiting_review')
    assert.equal(recovered.execution.lastKnownAgentStatus, 'idle')
    assert.equal(typeof recovered.execution.completedAt, 'number')
    assert.match(recovered.execution.lastError, /Host restarted while this task was in flight/)
    assert.equal(recovered.status, 'verifying')
    assert.equal(stateCalls[0], 'session-orphan')
    const response = await http(host, 'GET', '/harness-port/state')
    assert.equal(response.data.projects.find((item) => item.id === id).execution.state, 'awaiting_review')
  } finally {
    await host.dispose()
  }
})

test('restart recovery marks an unconfirmed starting handoff failed instead of pretending it still runs', async () => {
  const id = 'starting-after-restart'
  const store = new Map([
    ['tools', new Map()],
    ['meta', new Map([['seeded-v1', { value: true }]])],
    ['projects', new Map([[id, project(id, 'starting')]])],
  ])
  const services = {
    agents: { get: () => undefined },
    sessionController: { state: async () => ({ running: false, active: false }) },
  }
  const host = createHost({ store, services })
  try {
    let recovered
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await settle(10)
      recovered = store.get('projects').get(id)
      if (recovered?.execution?.state === 'failed') break
    }
    assert.equal(recovered.execution.state, 'failed')
    assert.equal(recovered.execution.lastKnownAgentStatus, 'idle')
    assert.match(recovered.execution.lastError, /Host restarted while this task was in flight/)
  } finally {
    await host.dispose()
  }
})
