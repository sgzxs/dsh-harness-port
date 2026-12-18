/**
 * DSH Harness Port Workbench — Host half.
 *
 * - Registers agent-facing analysis/planning tools.
 * - Persists a registry of ported tools and migration projects in a DSH
 *   storage domain.
 * - Registers/disposes the actual DSH tool of each enabled implemented port, so
 *   enable/disable is live model-tool availability, not a cosmetic flag.
 * - Serves same-origin HTTP + SSE for the Client management tab.
 */

import { randomUUID } from 'node:crypto'
import z from 'zod'
import {
  AnalysisInputError,
  CATEGORY_LABELS,
  COMPLEXITY_LABELS,
  REGISTRY_CATEGORIES,
  SIGNAL_IDS,
  ANALYSIS_CATEGORIES,
  analysisId,
  analyzeTarget,
  getPlaybook,
  projectProgress,
} from './lib/analysis.js'
import { createNotebookEditTool } from './lib/notebook-tool.js'
import {
  ACTIVE_EXECUTION,
  EDITABLE_TARGET_STATES,
  EXECUTION_STATES,
  IN_FLIGHT_STATES,
  defaultExecution,
  reconcilePlanStatus,
  reconcileWithLiveAgent,
  recoverWithoutLiveAgent,
} from './lib/execution.js'

export const name = 'harness-port'
export const inject = ['tools', 'fs', 'storageDomain', 'webServer']

export const VERSION = '0.3.0-beta.3'
const DOMAIN_NAME = 'harness_port'
const SEED_KEY = 'seeded-v1'
const PROJECT_STATUSES = ['planned', 'in-progress', 'verifying', 'done', 'blocked']

const TargetSchema = z.object({
  workspaceId: z.string(),
  workspaceTitle: z.string().default(''),
  workspacePath: z.string(),
  sessionMode: z.enum(['existing', 'new']),
  sessionId: z.string().nullable().default(null),
}).nullable().default(null)

const ExecutionSchema = z.object({
  state: z.enum(['idle', 'starting', 'running', 'pausing', 'paused', 'cancelling', 'cancelled', 'awaiting_review', 'failed']),
  sessionId: z.string().nullable().default(null),
  sessionTitle: z.string().nullable().default(null),
  workspaceId: z.string().nullable().default(null),
  workspaceTitle: z.string().nullable().default(null),
  workspacePath: z.string().nullable().default(null),
  runId: z.string().nullable().default(null),
  runCount: z.number().int().default(0),
  startedAt: z.number().nullable().default(null),
  lastPromptAt: z.number().nullable().default(null),
  pausedAt: z.number().nullable().default(null),
  completedAt: z.number().nullable().default(null),
  updatedAt: z.number().nullable().default(null),
  lastError: z.string().nullable().default(null),
  lastKnownAgentStatus: z.enum(['idle', 'running', 'unknown']).default('unknown'),
}).default(() => defaultExecution())

const ToolRecordSchema = z.object({
  displayName: z.string(),
  sourceHarness: z.string(),
  sourceTool: z.string(),
  sourceVersion: z.string().default(''),
  summary: z.string(),
  category: z.enum(['local', 'external-service', 'runtime-coupled', 'host-ui', 'hybrid', 'unclassified']),
  status: z.enum(['implemented', 'requested']),
  enabled: z.boolean(),
  verified: z.boolean(),
  dshTools: z.array(z.string()).default([]),
  implementation: z.string().nullable(),
  notes: z.string().default(''),
  target: TargetSchema,
  createdAt: z.number(),
  updatedAt: z.number(),
})

const ProjectSchema = z.object({
  title: z.string(),
  harness: z.string(),
  tool: z.string(),
  summary: z.string(),
  category: z.enum(['local', 'external-service', 'runtime-coupled', 'host-ui']),
  complexity: z.enum(['low', 'medium', 'high']),
  status: z.enum(['planned', 'in-progress', 'verifying', 'done', 'blocked']),
  completedSteps: z.array(z.string()).default([]),
  note: z.string().default(''),
  analysis: z.record(z.string(), z.unknown()),
  target: TargetSchema,
  execution: ExecutionSchema,
  createdAt: z.number(),
  updatedAt: z.number(),
})

const MetaSchema = z.object({ value: z.boolean() })

// defineDomain() is an identity/typing helper at runtime; a plain spec is the
// same value the storage facility consumes, which keeps this local bundle free
// of a runtime import of @deepseek-ai/dsh-storage-domain.
const DOMAIN_SPEC = {
  name: DOMAIN_NAME,
  version: 1,
  tables: {
    tools: { valueSchema: ToolRecordSchema },
    projects: { valueSchema: ProjectSchema },
    meta: { valueSchema: MetaSchema },
  },
}

const TEXT_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: { text: { type: 'string' } },
  required: ['text'],
}

class WorkbenchError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.name = 'WorkbenchError'
    this.status = status
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function defaultNotebookRecord(now = Date.now()) {
  return {
    displayName: 'Notebook Edit',
    sourceHarness: 'Qoder CN',
    sourceTool: 'NotebookEdit',
    sourceVersion: '0.6.8',
    summary: '在 DSH 中原生编辑 Jupyter Notebook 的单个 cell，支持替换、插入、删除，保留其余内容并清理被替换 code cell 的旧执行输出。',
    category: 'local',
    status: 'implemented',
    enabled: true,
    verified: true,
    dshTools: ['notebook_edit'],
    implementation: 'notebook_edit',
    notes: '已在 DSH Desktop 0.3.0-rc.3 中安装并真实调用验证；Qoder worker 版本 1.1.107-hotfix.5。',
    createdAt: now,
    updatedAt: now,
  }
}

function isResourceContention(error) {
  if (typeof error !== 'object' || error === null) return false
  if (error.code === 'already-open') return true
  return String(error.message ?? '').includes('duplicate') && String(error.message ?? '').includes('route')
}

function isToolRegistrationContention(error) {
  const message = String(error?.message ?? error)
  return /duplicate|already (?:registered|exists)|conflict|replaced/i.test(message)
}

async function openPortDomain(ctx) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await ctx.storageDomain.open(DOMAIN_SPEC)
    } catch (error) {
      if (attempt >= 10 || !isResourceContention(error)) throw error
      await sleep(25 * attempt)
    }
  }
}

function acquireTolerantly(ctx, label, acquire, attempts = 10) {
  let release
  let cancelled = false
  ctx.effect(() => () => {
    cancelled = true
    try { release?.() } catch { /* already disposed */ }
  }, `harness-port: release ${label}`)
  const attempt = (remaining) => {
    try {
      const disposer = acquire()
      if (cancelled) disposer()
      else release = disposer
    } catch (error) {
      if (remaining > 0 && isResourceContention(error)) {
        setTimeout(() => attempt(remaining - 1), 50)
        return
      }
      console.error(`[harness-port] ${label} unavailable:`, String(error))
    }
  }
  attempt(attempts)
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(body)
}

async function readJsonBody(req, maxBytes = 128 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBytes) throw new WorkbenchError('request body is too large', 413)
    chunks.push(chunk)
  }
  if (size === 0) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new WorkbenchError('request body must be valid JSON', 400)
  }
}

function textTool(name, description, parameters, execute) {
  return {
    name,
    description,
    parameters,
    output: {
      schema: TEXT_OUTPUT_SCHEMA,
      render: (_args, value) => [{ type: 'text', text: value.text }],
    },
    execute,
  }
}

function nonEmpty(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new WorkbenchError(`${field} is required`)
  return value.trim()
}

function stringArrayOrEmpty(value) {
  return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : []
}

function formatAnalysisText(analysis, saved) {
  const lines = []
  lines.push(saved ? `移植分析已保存为计划：${analysis.id}` : `移植分析（未保存）：${analysis.id}`)
  lines.push(`目标：${analysis.title}`)
  lines.push(`分类：${analysis.categoryLabel}（${analysis.category}${analysis.hybrid ? `，混合耦合：${analysis.families.join(' + ')}` : ''}）`)
  lines.push(`复杂度：${analysis.complexityLabel}（${analysis.complexity}）`)
  lines.push(`信号：${analysis.signals.join(', ')}（依据：${analysis.signalBasis === 'heuristic' ? '启发式推断，需用源码/调用验证' : 'agent 声明'}）`)
  lines.push(`自包含判定：${analysis.selfContained.verdict} — ${analysis.selfContained.detail}`)
  lines.push(`结论：${analysis.verdict}`)
  lines.push('必须重实现的范围：')
  for (const item of analysis.mustReimplement) lines.push(`- ${item}`)
  lines.push('DSH 能力映射：')
  for (const item of analysis.dshCapabilities) lines.push(`- ${item}`)
  lines.push(`必需层次/步骤（${analysis.steps.length}）：`)
  for (const step of analysis.steps) lines.push(`- ${step.id}: ${step.title}`)
  if (analysis.risks.length > 0) {
    lines.push('主要风险：')
    for (const risk of analysis.risks) lines.push(`- ${risk}`)
  }
  lines.push(`下一步：调用 port_playbook(kind="${analysis.category}") 获取实施细则，再按步骤实现并调用 port_project_update 更新进度。`)
  return lines.join('\n')
}

function formatRegistry(snapshot) {
  const lines = [`Harness Port Workbench v${VERSION}`, `受管移植：${snapshot.tools.length}（启用 ${snapshot.stats.enabled}，停用 ${snapshot.stats.disabled}，待实现 ${snapshot.stats.requested}）`]
  if (snapshot.tools.length === 0) lines.push('(暂无受管移植)')
  for (const row of snapshot.tools) {
    lines.push(`- [${row.status}/${row.enabled ? 'enabled' : 'disabled'}${row.verified ? '/verified' : ''}] ${row.displayName} (${row.id}) — ${row.sourceHarness} · ${row.sourceTool} → ${row.dshTools.join(', ') || '尚未提供 DSH 工具'} [${row.category}]`)
  }
  lines.push(`移植计划：${snapshot.projects.length}`)
  if (snapshot.projects.length === 0) lines.push('(暂无分析计划)')
  for (const project of snapshot.projects) {
    lines.push(`- [${project.status}] ${project.title} (${project.id}) — ${project.category}/${project.complexity}，进度 ${project.progress.done}/${project.progress.total}`)
  }
  return lines.join('\n')
}

export function apply(ctx) {
  let disposed = false
  let handle
  /** @type {Map<string, { dispose: () => void, dshTool: string }>} */
  const registered = new Map()
  let writeChain = Promise.resolve()

  ctx.effect(() => () => {
    disposed = true
    for (const entry of registered.values()) {
      try { entry.dispose() } catch { /* already disposed */ }
    }
    registered.clear()
    if (handle !== undefined) void handle.close()
  }, 'harness-port: close registry and managed tools')

  const ready = openPortDomain(ctx).then(async (domain) => {
    if (disposed) {
      await domain.close()
      throw new Error('harness-port disposed while opening its storage domain')
    }
    handle = domain
    const tables = {
      tools: domain.table('tools'),
      projects: domain.table('projects'),
      meta: domain.table('meta'),
    }
    if (!tables.meta.get(SEED_KEY)?.value) {
      const now = Date.now()
      await tables.tools.put('notebook-edit', defaultNotebookRecord(now))
      await tables.meta.put(SEED_KEY, { value: true })
    }
    return tables
  })
  // Avoid an unhandled rejection being treated as fatal; every caller awaits ready.
  void ready.catch((error) => console.error('[harness-port] workbench initialization failed:', String(error)))

  const serial = (work) => {
    const run = writeChain.then(work, work)
    writeChain = run.then(() => undefined, () => undefined)
    return run
  }

  async function snapshot() {
    const { tools, projects } = await ready
    const toolRows = [...tools.entries()].map(([id, value]) => ({ id, ...value }))
      .sort((a, b) => Number(b.enabled) - Number(a.enabled) || a.createdAt - b.createdAt)
    const projectRows = [...projects.entries()].map(([id, value]) => ({ id, ...value, progress: projectProgress(value) }))
      .sort((a, b) => b.updatedAt - a.updatedAt)
    // "Pending" counts both explicit registry requests and analyzed plans that
    // do not yet have a matching managed implementation. This keeps the top
    // summary consistent with the two lists below it.
    const normalized = (value) => String(value).trim().toLowerCase().replace(/\s+/g, ' ')
    const planHasManagedTool = (project) => toolRows.some((row) => {
      const toolMatches = normalized(row.sourceTool) === normalized(project.tool)
      const harnessA = normalized(row.sourceHarness)
      const harnessB = normalized(project.harness)
      return toolMatches && (harnessA === harnessB || harnessB.startsWith(harnessA) || harnessA.startsWith(harnessB))
    })
    const pendingPlans = projectRows.filter((project) => project.status !== 'done' && !planHasManagedTool(project)).length
    const requestedRows = toolRows.filter((row) => row.status === 'requested').length
    return {
      product: 'Harness Port Workbench',
      version: VERSION,
      tools: toolRows,
      projects: projectRows,
      categories: REGISTRY_CATEGORIES,
      projectStatuses: PROJECT_STATUSES,
      executionStates: EXECUTION_STATES,
      stats: {
        total: toolRows.length,
        enabled: toolRows.filter((row) => row.status === 'implemented' && row.enabled).length,
        disabled: toolRows.filter((row) => row.status === 'implemented' && !row.enabled).length,
        requested: requestedRows + pendingPlans,
        requestedRows,
        pendingPlans,
        projects: projectRows.length,
      },
    }
  }

  async function syncRegistrations() {
    const { tools } = await ready
    if (disposed) return
    const desired = new Map()
    for (const [id, row] of tools.entries()) {
      if (row.status === 'implemented' && row.enabled && row.implementation === 'notebook_edit') desired.set(id, row)
    }
    for (const [id, entry] of [...registered.entries()]) {
      if (!desired.has(id) || entry.implementation !== desired.get(id).implementation) {
        try { entry.dispose() } catch { /* already disposed by HMR */ }
        registered.delete(id)
      }
    }
    for (const [id, row] of desired) {
      if (registered.has(id)) continue
      let lastError
      for (let attempt = 1; attempt <= 12; attempt += 1) {
        if (disposed) return
        try {
          const dispose = ctx.tools.register(createNotebookEditTool(ctx))
          registered.set(id, { dispose, implementation: row.implementation })
          lastError = undefined
          break
        } catch (error) {
          lastError = error
          if (attempt >= 12 || !isToolRegistrationContention(error)) break
          await sleep(40 * attempt)
        }
      }
      if (lastError !== undefined) throw lastError
    }
  }
  void ready.then(() => syncRegistrations()).catch((error) => console.error('[harness-port] managed tool sync failed:', String(error)))
  void ready.then(() => reconcileActive()).catch((error) => console.error('[harness-port] initial Agent reconcile failed:', String(error)))
  ctx.on('agent/status', (payload) => {
    const sessionId = String(payload?.agent?.session?.id ?? payload?.agent?.id ?? '')
    if (sessionId !== '') void reconcileSession(sessionId)
  })
  const reconcileTimer = setInterval(() => { void reconcileActive() }, 2000)
  reconcileTimer.unref?.()
  ctx.effect(() => () => clearInterval(reconcileTimer), 'harness-port: stop Agent status reconciliation')

  async function saveAnalysis(analysis) {
    const { tools, projects } = await ready
    const now = Date.now()
    const existing = projects.get(analysis.id)
    const validIds = new Set(analysis.steps.map((step) => step.id))
    const completed = existing ? existing.completedSteps.filter((id) => validIds.has(id)) : []
    const normalized = (value) => String(value).trim().toLowerCase().replace(/\s+/g, ' ')
    const requestedTarget = [...tools.entries()].map(([, row]) => row).find((row) => row.status === 'requested'
      && normalized(row.sourceTool) === normalized(analysis.tool)
      && normalized(row.sourceHarness) === normalized(analysis.harness))?.target ?? null
    const record = {
      title: analysis.title,
      harness: analysis.harness,
      tool: analysis.tool,
      summary: analysis.summary,
      category: analysis.category,
      complexity: analysis.complexity,
      status: existing?.status ?? 'planned',
      completedSteps: completed,
      note: existing?.note ?? '',
      analysis,
      target: existing?.target ?? requestedTarget,
      execution: existing?.execution ?? defaultExecution(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }
    await projects.put(analysis.id, record)
    return { id: analysis.id, ...record }
  }

  async function setToolEnabled(id, enabled) {
    return serial(async () => {
      const { tools } = await ready
      const row = tools.get(id)
      if (row === undefined) throw new WorkbenchError(`port not found: ${id}`, 404)
      if (enabled && (row.status !== 'implemented' || row.implementation === null)) {
        throw new WorkbenchError('This entry is a port request without an implementation yet; analyze and implement it before enabling.', 409)
      }
      if (row.enabled === enabled) {
        await syncRegistrations()
        return { id, ...row }
      }
      const updated = { ...row, enabled, updatedAt: Date.now() }
      await tools.put(id, updated)
      try {
        await syncRegistrations()
      } catch (error) {
        if (enabled) await tools.put(id, { ...row, enabled: false, updatedAt: Date.now() })
        throw error
      }
      return { id, ...updated }
    })
  }

  async function removeTool(id) {
    return serial(async () => {
      const { tools } = await ready
      const row = tools.get(id)
      if (row === undefined) throw new WorkbenchError(`port not found: ${id}`, 404)
      await tools.delete(id)
      await syncRegistrations()
      return { id, ...row }
    })
  }

  async function restoreBuiltin(id = 'notebook-edit') {
    if (id !== 'notebook-edit') throw new WorkbenchError(`unknown built-in implementation: ${id}`, 404)
    return serial(async () => {
      const { tools } = await ready
      const existing = tools.get(id)
      const now = Date.now()
      const record = defaultNotebookRecord(existing?.createdAt ?? now)
      record.updatedAt = now
      await tools.put(id, record)
      await syncRegistrations()
      return { id, ...record }
    })
  }

  function sessionTitleFromSummary(summary) {
    const title = summary?.projections?.values?.title
    return typeof title === 'string' && title.trim() !== '' ? title.trim() : null
  }

  async function listTargets() {
    const registry = ctx.get('workspaceRegistry')
    if (registry === undefined) {
      return { available: false, workspaces: [], warning: 'workspaceRegistry is unavailable in this DSH composition.' }
    }
    let summaries = []
    let warning = null
    const controller = ctx.get('sessionController')
    if (controller !== undefined) {
      try {
        const listed = await controller.list({}, AbortSignal.timeout(5000))
        summaries = Array.isArray(listed?.items) ? listed.items : []
      } catch (error) {
        warning = `Session title/activity lookup is temporarily unavailable: ${String(error?.message ?? error)}`
      }
    } else {
      warning = 'sessionController is unavailable; sessions are listed from workspace headers only.'
    }
    const byId = new Map(summaries.map((item) => [String(item.sessionId), item]))
    const workspaces = []
    for (const workspace of registry.list()) {
      let status = 'unknown'
      try { status = await workspace.status() } catch { /* status is informational */ }
      const headers = typeof workspace.getSessionHeaders === 'function' ? workspace.getSessionHeaders() : []
      const headerById = new Map(headers.map((header) => [String(header.id), header]))
      const sessions = [...workspace.sessionIds].map((id) => {
        const sessionId = String(id)
        const summary = byId.get(sessionId)
        const header = headerById.get(sessionId)
        return {
          id: sessionId,
          title: sessionTitleFromSummary(summary),
          running: Boolean(summary?.running),
          active: Boolean(summary?.running),
          agentAvailable: Boolean(summary?.agentAvailable),
          blank: Boolean(summary?.blank),
          updatedAt: typeof summary?.updatedAt === 'number' ? summary.updatedAt : null,
          createdAt: typeof header?.createdAt === 'number' ? header.createdAt : null,
          origin: summary?.origin ?? header?.origin ?? null,
        }
      }).sort((a, b) => (b.updatedAt ?? b.createdAt ?? 0) - (a.updatedAt ?? a.createdAt ?? 0))
      workspaces.push({
        id: String(workspace.id),
        title: workspace.title,
        path: workspace.path,
        status,
        sessions,
      })
    }
    return { available: true, workspaces, warning }
  }

  async function resolveTargetInput(input) {
    if (input === null || typeof input !== 'object') throw new WorkbenchError('target must include workspaceId and sessionMode')
    const workspaceId = nonEmpty(input.workspaceId, 'workspaceId')
    const sessionMode = input.sessionMode
    if (sessionMode !== 'new' && sessionMode !== 'existing') throw new WorkbenchError('sessionMode must be new or existing')
    const registry = ctx.get('workspaceRegistry')
    if (registry === undefined) throw new WorkbenchError('workspaceRegistry is unavailable in this DSH composition', 503)
    const workspace = registry.get(workspaceId)
    if (workspace === undefined) throw new WorkbenchError(`workspace not found: ${workspaceId}`, 404)
    let status = 'unknown'
    try { status = await workspace.status() } catch { /* let start report fs problems */ }
    if (status === 'missing-dir') throw new WorkbenchError(`workspace directory is missing: ${workspace.path}`, 409)
    let sessionId = null
    if (sessionMode === 'existing') {
      sessionId = nonEmpty(input.sessionId, 'sessionId')
      if (!workspace.sessionIds.includes(sessionId)) {
        throw new WorkbenchError(`session "${sessionId}" does not belong to workspace "${workspace.title}"`, 400)
      }
    }
    return {
      workspaceId: String(workspace.id),
      workspaceTitle: workspace.title,
      workspacePath: workspace.path,
      sessionMode,
      sessionId,
    }
  }

  async function addRequest(input) {
    const harness = nonEmpty(input.harness, 'harness')
    const tool = nonEmpty(input.tool, 'tool')
    const category = input.category ?? 'unclassified'
    if (!REGISTRY_CATEGORIES.includes(category)) throw new WorkbenchError(`category must be one of: ${REGISTRY_CATEGORIES.join(', ')}`)
    if (input.summary !== undefined && typeof input.summary !== 'string') throw new WorkbenchError('summary must be a string')
    if (input.notes !== undefined && typeof input.notes !== 'string') throw new WorkbenchError('notes must be a string')
    let target = null
    if (input.target !== undefined && input.target !== null) target = await resolveTargetInput(input.target)
    return serial(async () => {
      const { tools } = await ready
      const id = analysisId(harness, tool)
      if (tools.get(id) !== undefined) throw new WorkbenchError(`a port entry for ${harness} · ${tool} already exists (${id})`, 409)
      const now = Date.now()
      const record = {
        displayName: tool,
        sourceHarness: harness,
        sourceTool: tool,
        sourceVersion: '',
        summary: input.summary?.trim() || '待分析：尚未记录该工具的具体行为与依赖。',
        category,
        status: 'requested',
        enabled: false,
        verified: false,
        dshTools: [],
        implementation: null,
        notes: input.notes?.trim() || '',
        target,
        createdAt: now,
        updatedAt: now,
      }
      await tools.put(id, record)
      return { id, ...record }
    })
  }

  async function updateProject(args) {
    const id = nonEmpty(args.id, 'id')
    return serial(async () => {
      const { projects } = await ready
      const project = projects.get(id)
      if (project === undefined) throw new WorkbenchError(`project not found: ${id}`, 404)
      const steps = Array.isArray(project.analysis.steps) ? project.analysis.steps.map((step) => step.id) : []
      let completed = project.completedSteps
      if (args.completedSteps !== undefined) {
        if (!Array.isArray(args.completedSteps) || args.completedSteps.some((step) => typeof step !== 'string')) {
          throw new WorkbenchError('completedSteps must be an array of step ids')
        }
        const unknown = args.completedSteps.filter((step) => !steps.includes(step))
        if (unknown.length > 0) throw new WorkbenchError(`unknown step id(s): ${unknown.join(', ')}. Valid steps: ${steps.join(', ')}`)
        completed = [...new Set(args.completedSteps)]
      }
      let status = project.status
      if (args.status !== undefined) {
        if (!PROJECT_STATUSES.includes(args.status)) throw new WorkbenchError(`status must be one of: ${PROJECT_STATUSES.join(', ')}`)
        status = args.status
      }
      if (status === 'done') {
        const missing = steps.filter((step) => !completed.includes(step))
        if (missing.length > 0) throw new WorkbenchError(`cannot mark done with incomplete steps: ${missing.join(', ')}`)
      }
      if (args.note !== undefined && typeof args.note !== 'string') throw new WorkbenchError('note must be a string')
      const next = {
        ...project,
        status,
        completedSteps: completed,
        note: args.note === undefined ? project.note : args.note,
        updatedAt: Date.now(),
      }
      await projects.put(id, next)
      return { id, ...next, progress: projectProgress(next) }
    })
  }

  function taskPrompt(project, execution, phase) {
    const steps = Array.isArray(project.analysis?.steps) ? project.analysis.steps : []
    const completed = new Set(project.completedSteps ?? [])
    const checklist = steps.map((step) => `${completed.has(step.id) ? '[x]' : '[ ]'} ${step.id}: ${step.title}`).join('\n')
    const mode = phase === 'resume'
      ? '这是暂停/待验收后的续作。先检查工作区现状与计划，从中断处继续，不要重做已完成且仍有效的步骤。'
      : '这是正式启动的移植任务。请开始执行并持续推进，不要只回复计划。'
    return `你是 Harness Port Workbench 指派负责本项目移植的 DSH Agent。\n\n${mode}\n\n任务计划 ID：${project.id}\n目标：${project.title}\n分类：${project.category}（复杂度 ${project.complexity}）\n摘要：${project.summary}\n自包含判定：${project.analysis?.selfContained?.detail ?? project.analysis?.verdict ?? ''}\n工作区：${execution.workspacePath}（${execution.workspaceTitle}）\n负责会话：${execution.sessionId}\n\n当前规划进度：${completed.size}/${steps.length}\n${checklist}\n\n要求：\n1. 先调用 port_playbook(kind="${project.category}")，必要时重新读取源码与计划；按已保存范围推进。\n2. 只在上述工作区内实施。代码必须能在 DSH 中独立运行，不得把原 harness 的进程、安装目录或私有 API 当作运行时依赖；使用 DSH 自己的 ctx.fs/ctx.tools/storageDomain 等服务。\n3. 先完成一个可真实运行、可验证的最小端到端切片，再扩展。写测试并安装/热重载到 DSH 实际调用验证。\n4. 每完成一个阶段，调用 port_project_update 更新 completedSteps、status 和 note。不要虚报完成；未经验证的步骤保持未完成。\n5. 如果 summary、note 或 evidence 明确限定为只读检查、自检或禁止修改文件，必须严格遵守该范围边界。\n6. 如果用户通过 Workbench 暂停或取消，当前 turn 可能被中止。保持文件和计划可恢复；恢复时会让你在同一个会话继续。\n7. 最终交付时报告修改文件、验证证据、仍存在的限制；只有真实通过验收才把计划标为 done。\n\n本消息由 Harness Port Workbench 发出，代表用户明确启动的项目任务。`
  }

  async function reconcileProject(id) {
    try {
      return await serial(async () => {
        const { projects } = await ready
        const project = projects.get(id)
        if (project === undefined) return
        const execution = project.execution ?? defaultExecution()
        const sessionId = execution.sessionId
        if (!sessionId) return
        const now = Date.now()
        const agent = ctx.get('agents')?.get?.(sessionId)
        let outcome
        if (agent !== undefined && (agent.status === 'idle' || agent.status === 'running')) {
          outcome = reconcileWithLiveAgent(execution, agent.status, now)
        } else if (IN_FLIGHT_STATES.has(execution.state)) {
          // A Host/Desktop restart may leave persisted "running" state with no
          // live Agent object. Ask DSH for the persisted Session state instead
          // of displaying a phantom running Agent forever.
          const controller = ctx.get('sessionController')
          if (controller === undefined) return
          let sessionState
          try {
            sessionState = await controller.state({ sessionId }, AbortSignal.timeout(5000))
          } catch (error) {
            console.log(`[harness-port] restart recovery deferred for ${id}:`, String(error))
            return
          }
          outcome = recoverWithoutLiveAgent(execution, sessionState.running === true, now)
        } else return
        if (!outcome.changed) return
        const nextExecution = outcome.execution
        const nextStatus = reconcilePlanStatus(project.status, nextExecution.state)
        const next = { ...project, execution: nextExecution, status: nextStatus, updatedAt: now }
        await projects.put(id, next)
        return { id, ...next, progress: projectProgress(next) }
      })
    } catch (error) {
      console.error(`[harness-port] reconcile ${id} failed:`, String(error))
    }
  }

  async function reconcileSession(sessionId) {
    try {
      const { projects } = await ready
      for (const [id, project] of projects.entries()) {
        if (project.execution?.sessionId === sessionId) await reconcileProject(id)
      }
    } catch (error) {
      console.error('[harness-port] session status reconcile failed:', String(error))
    }
  }

  async function reconcileActive() {
    try {
      const { projects } = await ready
      for (const [id, project] of projects.entries()) {
        if (IN_FLIGHT_STATES.has(project.execution?.state)) await reconcileProject(id)
      }
    } catch (error) {
      console.error('[harness-port] periodic reconcile failed:', String(error))
    }
  }

  async function setProjectTarget(id, input) {
    const target = await resolveTargetInput(input)
    return serial(async () => {
      const { projects } = await ready
      const project = projects.get(id)
      if (project === undefined) throw new WorkbenchError(`project not found: ${id}`, 404)
      if (!EDITABLE_TARGET_STATES.has(project.execution?.state ?? 'idle')) {
        throw new WorkbenchError('Execution location cannot be changed while this task has a live or paused Agent assignment.', 409)
      }
      const next = { ...project, target, updatedAt: Date.now() }
      await projects.put(id, next)
      return { id, ...next, progress: projectProgress(next) }
    })
  }

  async function startProject(id) {
    return serial(async () => {
      const { projects } = await ready
      const project = projects.get(id)
      if (project === undefined) throw new WorkbenchError(`project not found: ${id}`, 404)
      const previous = project.execution ?? defaultExecution()
      if (!EDITABLE_TARGET_STATES.has(previous.state)) {
        if (previous.state === 'paused' || previous.state === 'awaiting_review') throw new WorkbenchError('This task already has an assigned Agent. Use resume to continue it.', 409)
        throw new WorkbenchError(`Cannot start a task whose Agent is ${previous.state}.`, 409)
      }
      if (!project.target) throw new WorkbenchError('Choose and save a workspace and session target before starting.', 400)
      const registry = ctx.get('workspaceRegistry')
      const controller = ctx.get('sessionController')
      if (registry === undefined || controller === undefined) throw new WorkbenchError('DSH workspace/session runtime is unavailable.', 503)
      const workspace = registry.get(project.target.workspaceId)
      if (workspace === undefined) throw new WorkbenchError('The selected workspace no longer exists. Choose another target.', 409)
      let target
      try { target = await resolveTargetInput(project.target) } catch (error) {
        if (error instanceof WorkbenchError) throw error
        throw new WorkbenchError(String(error?.message ?? error), 409)
      }

      const now = Date.now()
      let sessionId
      let sessionTitle = null
      if (target.sessionMode === 'new') {
        try {
          const created = await controller.create({ workspaceId: target.workspaceId })
          sessionId = String(created.sessionId)
          const proposed = `移植 · ${project.tool}`.slice(0, 80)
          try {
            const renamed = await controller.rename({ sessionId, title: proposed })
            sessionTitle = renamed.title
          } catch (error) {
            console.log('[harness-port] new session rename skipped:', String(error))
          }
        } catch (error) {
          throw new WorkbenchError(`Could not create the new Session: ${String(error?.message ?? error)}`, 502)
        }
      } else {
        sessionId = target.sessionId
        if (!workspace.sessionIds.includes(sessionId)) throw new WorkbenchError('The selected Session no longer belongs to this workspace.', 409)
        const liveAgent = ctx.get('agents')?.get?.(sessionId)
        try {
          const titleSnapshot = liveAgent ? ctx.get('sessionTitle')?.get?.(liveAgent.session) : undefined
          if (titleSnapshot?.title) sessionTitle = titleSnapshot.title
        } catch { /* title is presentation-only */ }
        try {
          const state = await controller.state({ sessionId }, AbortSignal.timeout(5000))
          const liveStatus = liveAgent?.status
          if (state.running || liveStatus === 'running') throw new WorkbenchError('The selected Session is busy. Choose an idle Session or create a new one.', 409)
        } catch (error) {
          if (error instanceof WorkbenchError) throw error
          throw new WorkbenchError(`Could not check Session state: ${String(error?.message ?? error)}`, 502)
        }
        for (const [otherId, other] of projects.entries()) {
          if (otherId !== id && other.execution?.sessionId === sessionId && ACTIVE_EXECUTION.has(other.execution.state)) {
            throw new WorkbenchError('That Session is already assigned to another active port task.', 409)
          }
        }
      }

      const runId = randomUUID()
      let execution = {
        ...defaultExecution(),
        state: 'starting',
        sessionId,
        sessionTitle,
        workspaceId: target.workspaceId,
        workspaceTitle: target.workspaceTitle,
        workspacePath: target.workspacePath,
        runId,
        runCount: (previous.runCount ?? 0) + 1,
        startedAt: now,
        lastPromptAt: now,
        updatedAt: now,
        lastKnownAgentStatus: 'running',
      }
      let saved = { ...project, target, status: 'in-progress', execution, updatedAt: now }
      await projects.put(id, saved)
      try {
        const accepted = await controller.prompt({
          requestId: `harness-port-${randomUUID()}`,
          sessionId,
          mode: 'queue',
          content: [{ type: 'text', text: taskPrompt(saved, execution, 'start') }],
        }, AbortSignal.timeout(30000))
        if (!accepted?.accepted) throw new Error('The Session did not accept the prompt.')
        const updatedAt = Date.now()
        execution = { ...execution, state: 'running', lastPromptAt: updatedAt, updatedAt }
        saved = { ...saved, execution, updatedAt }
        await projects.put(id, saved)
        setTimeout(() => { void reconcileProject(id) }, 0)
        return { id, ...saved, progress: projectProgress(saved) }
      } catch (error) {
        const updatedAt = Date.now()
        execution = { ...execution, state: 'failed', lastError: String(error?.message ?? error), updatedAt }
        saved = { ...saved, execution, updatedAt }
        await projects.put(id, saved)
        throw new WorkbenchError(`Could not hand the task to the assigned Agent: ${String(error?.message ?? error)}`, 502)
      }
    })
  }

  async function pauseProject(id) {
    const result = await serial(async () => {
      const { projects } = await ready
      const project = projects.get(id)
      if (project === undefined) throw new WorkbenchError(`project not found: ${id}`, 404)
      const execution = project.execution ?? defaultExecution()
      if (execution.state !== 'running' && execution.state !== 'starting') {
        throw new WorkbenchError(`Only a running task can be paused (current: ${execution.state}).`, 409)
      }
      const controller = ctx.get('sessionController')
      if (controller === undefined) throw new WorkbenchError('sessionController is unavailable.', 503)
      const now = Date.now()
      let nextExecution = { ...execution, state: 'pausing', updatedAt: now, lastError: null }
      const next = { ...project, execution: nextExecution, updatedAt: now }
      await projects.put(id, next)
      try {
        const cancelled = controller.cancel({ sessionId: execution.sessionId })
        if (!cancelled?.accepted) throw new Error('Cancellation was not accepted.')
      } catch (error) {
        const message = String(error?.message ?? error)
        const agent = ctx.get('agents')?.get?.(execution.sessionId)
        if (agent?.status === 'idle') {
          nextExecution = { ...nextExecution, state: 'paused', pausedAt: Date.now(), lastKnownAgentStatus: 'idle', updatedAt: Date.now() }
          await projects.put(id, { ...next, execution: nextExecution, updatedAt: Date.now() })
          return { id, ...next, execution: nextExecution, progress: projectProgress(next) }
        }
        nextExecution = { ...nextExecution, state: 'failed', lastError: message, updatedAt: Date.now() }
        await projects.put(id, { ...next, execution: nextExecution, updatedAt: Date.now() })
        throw new WorkbenchError(`Pause request failed: ${message}`, 502)
      }
      return { id, ...next, execution: nextExecution, progress: projectProgress(next) }
    })
    setTimeout(() => { void reconcileProject(id) }, 0)
    return result
  }

  async function resumeProject(id) {
    const result = await serial(async () => {
      const { projects } = await ready
      const project = projects.get(id)
      if (project === undefined) throw new WorkbenchError(`project not found: ${id}`, 404)
      const previous = project.execution ?? defaultExecution()
      if (previous.state !== 'paused' && previous.state !== 'awaiting_review') {
        throw new WorkbenchError(`Only a paused or awaiting-review task can be resumed (current: ${previous.state}).`, 409)
      }
      const controller = ctx.get('sessionController')
      if (controller === undefined) throw new WorkbenchError('sessionController is unavailable.', 503)
      if (!previous.sessionId) throw new WorkbenchError('This task has no assigned Session to resume.', 409)
      const live = ctx.get('agents')?.get?.(previous.sessionId)
      if (live?.status === 'running') throw new WorkbenchError('The assigned Agent is already running.', 409)
      const now = Date.now()
      let execution = {
        ...previous,
        state: 'starting',
        lastError: null,
        pausedAt: null,
        completedAt: null,
        runId: randomUUID(),
        runCount: (previous.runCount ?? 0) + 1,
        lastPromptAt: now,
        updatedAt: now,
        lastKnownAgentStatus: 'running',
      }
      let saved = { ...project, execution, updatedAt: now }
      await projects.put(id, saved)
      try {
        const accepted = await controller.prompt({
          requestId: `harness-port-${randomUUID()}`,
          sessionId: previous.sessionId,
          mode: 'queue',
          content: [{ type: 'text', text: taskPrompt(saved, execution, 'resume') }],
        }, AbortSignal.timeout(30000))
        if (!accepted?.accepted) throw new Error('The Session did not accept the resume prompt.')
        const updatedAt = Date.now()
        execution = { ...execution, state: 'running', lastPromptAt: updatedAt, updatedAt }
        saved = { ...saved, execution, updatedAt }
        await projects.put(id, saved)
        return { id, ...saved, progress: projectProgress(saved) }
      } catch (error) {
        const updatedAt = Date.now()
        execution = { ...execution, state: 'failed', lastError: String(error?.message ?? error), updatedAt }
        saved = { ...saved, execution, updatedAt }
        await projects.put(id, saved)
        throw new WorkbenchError(`Could not resume the assigned Agent: ${String(error?.message ?? error)}`, 502)
      }
    })
    setTimeout(() => { void reconcileProject(id) }, 0)
    return result
  }

  async function cancelProject(id) {
    const result = await serial(async () => {
      const { projects } = await ready
      const project = projects.get(id)
      if (project === undefined) throw new WorkbenchError(`project not found: ${id}`, 404)
      const execution = project.execution ?? defaultExecution()
      if (!ACTIVE_EXECUTION.has(execution.state)) throw new WorkbenchError(`Task is not active (current: ${execution.state}).`, 409)
      const now = Date.now()
      if (execution.state === 'paused' || execution.state === 'awaiting_review') {
        const nextExecution = { ...execution, state: 'cancelled', completedAt: now, updatedAt: now, lastKnownAgentStatus: 'idle' }
        const next = { ...project, status: project.status === 'done' ? 'done' : 'blocked', execution: nextExecution, updatedAt: now }
        await projects.put(id, next)
        return { id, ...next, progress: projectProgress(next) }
      }
      const controller = ctx.get('sessionController')
      if (controller === undefined) throw new WorkbenchError('sessionController is unavailable.', 503)
      const nextExecution = { ...execution, state: 'cancelling', updatedAt: now, lastError: null }
      const next = { ...project, status: project.status === 'done' ? 'done' : 'blocked', execution: nextExecution, updatedAt: now }
      await projects.put(id, next)
      try {
        const cancelled = controller.cancel({ sessionId: execution.sessionId })
        if (!cancelled?.accepted) throw new Error('Cancellation was not accepted.')
      } catch (error) {
        const message = String(error?.message ?? error)
        const agent = ctx.get('agents')?.get?.(execution.sessionId)
        if (agent?.status === 'idle') {
          const stopped = { ...nextExecution, state: 'cancelled', completedAt: Date.now(), lastKnownAgentStatus: 'idle', updatedAt: Date.now() }
          await projects.put(id, { ...next, execution: stopped, updatedAt: Date.now() })
          return { id, ...next, execution: stopped, progress: projectProgress(next) }
        }
        const failed = { ...nextExecution, state: 'failed', lastError: message, updatedAt: Date.now() }
        await projects.put(id, { ...next, execution: failed, updatedAt: Date.now() })
        throw new WorkbenchError(`Cancel request failed: ${message}`, 502)
      }
      return { id, ...next, progress: projectProgress(next) }
    })
    setTimeout(() => { void reconcileProject(id) }, 0)
    return result
  }

  async function deleteProject(id) {
    return serial(async () => {
      const { projects } = await ready
      const project = projects.get(id)
      if (project === undefined) throw new WorkbenchError(`project not found: ${id}`, 404)
      const state = project.execution?.state ?? 'idle'
      if (['starting', 'running', 'pausing', 'paused', 'awaiting_review', 'cancelling'].includes(state)) {
        throw new WorkbenchError(`Cannot delete a plan with an assigned Agent (state: ${state}). Cancel it first.`, 409)
      }
      await projects.delete(id)
      return { id, ...project, progress: projectProgress(project) }
    })
  }

  // ---- Always-on workbench agent tools ----
  ctx.tools.register(textTool(
    'port_analyze_target',
    'Analyze a tool from another agent harness and produce a deterministic DSH port scope. The result classifies coupling (local / external-service / runtime-coupled / host-ui / hybrid), states whether and how it can run self-contained in DSH, lists what must be reimplemented, maps required DSH services, and creates a tracked migration checklist visible in the Harness Port UI. Use after inspecting the target tool; pass dependency signals supported by evidence, or let the summary trigger heuristic inference and then verify it.',
    {
      type: 'object',
      additionalProperties: false,
      required: ['harness', 'tool', 'summary'],
      properties: {
        harness: { type: 'string', description: 'Source harness and version when known, for example "Qoder CN 0.6.8".' },
        tool: { type: 'string', description: 'Original tool name, for example NotebookEdit or Canvas.' },
        summary: { type: 'string', description: 'What the target tool does, including observable inputs, outputs and user-visible effects.' },
        signals: {
          type: 'array',
          items: { type: 'string', enum: [...SIGNAL_IDS] },
          description: 'Observed dependency/coupling signals. If omitted, signals are inferred heuristically from tool, summary and evidence.',
        },
        evidence: { type: 'string', description: 'Concrete evidence such as source paths, manifests, schema/tool definitions, observed calls and versions.' },
        save: { type: 'boolean', description: 'Save/update the visible migration plan. Defaults to true.' },
      },
    },
    async (args) => {
      try {
        const analysis = analyzeTarget(args)
        let saved = false
        if (args.save !== false) {
          await serial(() => saveAnalysis(analysis))
          saved = true
        }
        return { text: formatAnalysisText(analysis, saved) }
      } catch (error) {
        if (error instanceof AnalysisInputError) throw new Error(error.message)
        throw error
      }
    },
  ))

  ctx.tools.register(textTool(
    'port_playbook',
    'Get the concrete DSH porting playbook for a coupling category. Covers local tools, external-service tools, runtime-coupled tools, and host-UI plugins (for example Qoder Canvas), with implementation layers, security boundaries and acceptance checks.',
    {
      type: 'object',
      additionalProperties: false,
      properties: {
        kind: { type: 'string', enum: ['local', 'external-service', 'runtime-coupled', 'host-ui', 'all'], description: 'Coupling category returned by port_analyze_target; default all is the general overview.' },
      },
    },
    async (args) => {
      try { return { text: getPlaybook(args.kind ?? 'all') } } catch (error) {
        if (error instanceof AnalysisInputError) throw new Error(error.message)
        throw error
      }
    },
  ))

  ctx.tools.register(textTool(
    'port_project_update',
    'Advance a saved Harness Port migration plan: set its status, mark completed checklist step ids, or record a note. Step ids come from port_analyze_target/port_manage list. Marking done requires every required step to be completed.',
    {
      type: 'object',
      additionalProperties: false,
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Migration plan id returned by port_analyze_target.' },
        status: { type: 'string', enum: PROJECT_STATUSES, description: 'New plan status.' },
        completedSteps: { type: 'array', items: { type: 'string' }, description: 'Complete set of completed step ids. Unknown ids are rejected.' },
        note: { type: 'string', description: 'Optional implementation notes, decisions or blockers.' },
      },
    },
    async (args) => {
      try {
        const project = await updateProject(args)
        return { text: `Project ${project.id} updated: status=${project.status}, progress=${project.progress.done}/${project.progress.total}${project.note ? `, note=${project.note}` : ''}` }
      } catch (error) {
        if (error instanceof WorkbenchError) throw new Error(error.message)
        throw error
      }
    },
  ))

  ctx.tools.register(textTool(
    'port_manage',
    'Manage the Harness Port registry. Actions: list shows tracked ports and plans; targets lists DSH workspaces and their sessions available for task execution; enable/disable requires id and toggles the actual DSH tool registration; remove deletes the registry entry and unregisters its tool; request_add records a desired port from harness/tool/summary/notes for later analysis; restore_builtin restores the bundled verified notebook_edit entry (id defaults to notebook-edit); project_remove deletes an idle/cancelled/failed migration plan by id.',
    {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ['list', 'targets', 'enable', 'disable', 'remove', 'request_add', 'restore_builtin', 'project_remove'], description: 'Registry, plan, or target discovery operation.' },
        id: { type: 'string', description: 'Registry entry id for enable/disable/remove/restore_builtin. restore_builtin defaults to notebook-edit.' },
        harness: { type: 'string', description: 'request_add: source harness name/version.' },
        tool: { type: 'string', description: 'request_add: source tool name.' },
        summary: { type: 'string', description: 'request_add: optional behavior summary. Defaults to a pending-analysis placeholder.' },
        category: { type: 'string', enum: REGISTRY_CATEGORIES, description: 'request_add: optional preliminary coupling category; default unclassified.' },
        notes: { type: 'string', description: 'request_add: optional request notes.' },
      },
    },
    async (args) => {
      try {
        const action = args.action
        if (action === 'list') return { text: formatRegistry(await snapshot()) }
        if (action === 'targets') {
          const targets = await listTargets()
          if (!targets.available) return { text: targets.warning }
          const lines = ['可选执行位置（workspace → sessions）：']
          for (const workspace of targets.workspaces) {
            lines.push(`- ${workspace.title} [${workspace.id}] ${workspace.path}${workspace.status === 'missing-dir' ? ' (目录缺失)' : ''}`)
            if (workspace.sessions.length === 0) lines.push('    (没有已有 Session，可新建)')
            for (const session of workspace.sessions) {
              lines.push(`    · ${session.title ?? '(无标题)'} [${session.id}]${session.running ? ' (运行中)' : ''}${session.blank ? ' (空白)' : ''}`)
            }
          }
          if (targets.warning) lines.push(`提示：${targets.warning}`)
          return { text: lines.join('\n') }
        }
        if (action === 'enable' || action === 'disable') {
          const id = nonEmpty(args.id, 'id')
          const row = await setToolEnabled(id, action === 'enable')
          return { text: `Port ${id} is now ${row.enabled ? 'enabled' : 'disabled'}${row.dshTools?.length ? ` (${row.dshTools.join(', ')})` : ''}.` }
        }
        if (action === 'remove') {
          const id = nonEmpty(args.id, 'id')
          const old = await removeTool(id)
          return { text: `Removed port ${id} (${old.displayName}).${old.implementation ? ' Its DSH tool registration was disposed.' : ''}` }
        }
        if (action === 'project_remove') {
          const id = nonEmpty(args.id, 'id')
          const old = await deleteProject(id)
          return { text: `Removed migration plan ${id} (${old.title}). The responsible Session and its history are not deleted.` }
        }
        if (action === 'request_add') {
          const row = await addRequest(args)
          return { text: `Recorded port request: ${row.id} — ${row.sourceHarness} · ${row.sourceTool} (status=requested, not yet callable). Next: inspect the target with port_analyze_target.` }
        }
        if (action === 'restore_builtin') {
          const row = await restoreBuiltin(args.id ?? 'notebook-edit')
          return { text: `Restored and enabled ${row.id}: ${row.sourceHarness} · ${row.sourceTool} → ${row.dshTools.join(', ')}.` }
        }
        throw new Error(`unknown action: ${action}`)
      } catch (error) {
        if (error instanceof WorkbenchError) throw new Error(error.message)
        throw error
      }
    },
  ))

  // ---- HTTP API for the Plugins > Harness Port tab ----
  acquireTolerantly(ctx, 'the /harness-port HTTP API', () => ctx.webServer.register({
    kind: 'prefix',
    path: '/harness-port',
    handler: async (req, res) => {
      const pathname = new URL(req.url ?? '/', 'http://local').pathname
      try {
        if (req.method === 'GET' && pathname === '/harness-port/state') {
          return sendJson(res, 200, await snapshot())
        }
        if (req.method === 'GET' && pathname === '/harness-port/targets') {
          return sendJson(res, 200, await listTargets())
        }
        if (req.method !== 'POST') return sendJson(res, 404, { error: 'unknown harness-port route' })
        const body = await readJsonBody(req)
        if (pathname === '/harness-port/tools/toggle') {
          if (typeof body.id !== 'string' || typeof body.enabled !== 'boolean') return sendJson(res, 400, { error: 'id and enabled(boolean) are required' })
          const row = await setToolEnabled(body.id, body.enabled)
          return sendJson(res, 200, { ok: true, tool: row, state: await snapshot() })
        }
        if (pathname === '/harness-port/tools/remove') {
          if (typeof body.id !== 'string') return sendJson(res, 400, { error: 'id is required' })
          const old = await removeTool(body.id)
          return sendJson(res, 200, { ok: true, removed: old.id, state: await snapshot() })
        }
        if (pathname === '/harness-port/tools/add') {
          const row = await addRequest(body)
          return sendJson(res, 201, { ok: true, tool: row, state: await snapshot() })
        }
        if (pathname === '/harness-port/tools/restore') {
          const row = await restoreBuiltin(typeof body.id === 'string' ? body.id : 'notebook-edit')
          return sendJson(res, 200, { ok: true, tool: row, state: await snapshot() })
        }
        if (pathname === '/harness-port/projects/target') {
          if (typeof body.id !== 'string') return sendJson(res, 400, { error: 'id is required' })
          const project = await setProjectTarget(body.id, body.target)
          return sendJson(res, 200, { ok: true, project, state: await snapshot() })
        }
        if (pathname === '/harness-port/projects/control') {
          if (typeof body.id !== 'string') return sendJson(res, 400, { error: 'id is required' })
          const handlers = { start: startProject, pause: pauseProject, resume: resumeProject, cancel: cancelProject }
          const handler = handlers[body.action]
          if (typeof handler !== 'function') return sendJson(res, 400, { error: 'action must be start, pause, resume, or cancel' })
          const project = await handler(body.id)
          return sendJson(res, 200, { ok: true, project, state: await snapshot() })
        }
        if (pathname === '/harness-port/projects/delete') {
          if (typeof body.id !== 'string') return sendJson(res, 400, { error: 'id is required' })
          const project = await deleteProject(body.id)
          return sendJson(res, 200, { ok: true, project, state: await snapshot() })
        }
        return sendJson(res, 404, { error: 'unknown harness-port route' })
      } catch (error) {
        const status = error instanceof WorkbenchError ? error.status : 500
        if (status === 500) console.error('[harness-port] api error:', String(error))
        return sendJson(res, status, { error: error instanceof Error ? error.message : String(error) })
      }
    },
  }))

  const connections = new Set()
  const connect = (res) => {
    res.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache',
      connection: 'keep-alive',
    })
    res.write(': connected\n\n')
    connections.add(res)
    res.on('close', () => connections.delete(res))
  }
  acquireTolerantly(ctx, 'the /harness-port/events SSE channel', () => ctx.webServer.register({
    kind: 'exact',
    path: '/harness-port/events',
    handler: (req, res) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405)
        res.end()
        return
      }
      connect(res)
    },
  }))
  ctx.effect(() => () => {
    for (const res of connections) {
      try { res.end() } catch { /* channel already closed */ }
    }
    connections.clear()
  }, 'harness-port: close SSE connections')

  ctx.on('domain/changed', (change) => {
    if (change.domain !== DOMAIN_NAME) return
    const frame = `data: ${JSON.stringify({ type: 'ports-changed' })}\n\n`
    for (const res of connections) {
      try { res.write(frame) } catch { connections.delete(res) }
    }
  })
}
