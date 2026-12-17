/**
 * Deterministic portability analysis and playbooks for tools from other agent
 * harnesses. This module is intentionally independent from DSH and from the
 * source harness: the agent collects evidence, this module turns the declared
 * dependencies into a consistent port scope, and the Host adapter persists it.
 */

import { createHash } from 'node:crypto'

export const ANALYSIS_CATEGORIES = Object.freeze([
  'local',
  'external-service',
  'runtime-coupled',
  'host-ui',
])

export const REGISTRY_CATEGORIES = Object.freeze([...ANALYSIS_CATEGORIES, 'hybrid', 'unclassified'])

export const SIGNAL_DEFINITIONS = Object.freeze([
  { id: 'local-compute', label: '本地计算 / 数据变换' },
  { id: 'filesystem', label: '文件系统读写' },
  { id: 'network', label: '网络访问' },
  { id: 'external-api', label: '外部 API / 服务' },
  { id: 'model-provider', label: '模型 / 媒体生成服务' },
  { id: 'credentials', label: '密钥、账号或授权' },
  { id: 'subprocess', label: '子进程 / Shell / 终端' },
  { id: 'agent-loop', label: 'Agent Loop / 子代理 / 工作流' },
  { id: 'background-jobs', label: '后台任务 / 流式进度' },
  { id: 'session-state', label: '会话投影 / 会话事件' },
  { id: 'host-storage', label: '数据库 / 跨会话持久化' },
  { id: 'os-control', label: '桌面 / 键鼠 / 操作系统控制' },
  { id: 'notebook-kernel', label: 'Notebook / 代码内核执行' },
  { id: 'ui-renderer', label: '自定义 UI / 预览 / 渲染器' },
  { id: 'ui-interaction', label: 'UI 交互 / 标注 / 回传' },
  { id: 'client-state', label: '客户端状态 / 文件监听 / 快照' },
  { id: 'compiler', label: '编译 / 转译 / 打包运行时' },
])

export const SIGNAL_IDS = Object.freeze(SIGNAL_DEFINITIONS.map((item) => item.id))

const UI_SIGNALS = new Set(['ui-renderer', 'ui-interaction', 'client-state'])
const RUNTIME_SIGNALS = new Set([
  'subprocess', 'agent-loop', 'background-jobs', 'session-state', 'os-control', 'notebook-kernel',
])
const EXTERNAL_SIGNALS = new Set(['network', 'external-api', 'model-provider', 'credentials'])

export const CATEGORY_LABELS = Object.freeze({
  local: '本地自包含工具',
  'external-service': '外部服务依赖型',
  'runtime-coupled': '运行时耦合型',
  'host-ui': '宿主 UI 耦合型',
  hybrid: '混合型',
  unclassified: '待分析',
})

export const COMPLEXITY_LABELS = Object.freeze({
  low: '低',
  medium: '中',
  high: '高',
})

export class AnalysisInputError extends Error {
  constructor(message) {
    super(message)
    this.name = 'AnalysisInputError'
    this.code = 'INVALID_ANALYSIS_INPUT'
  }
}

function requireText(value, name) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new AnalysisInputError(`${name} must be a non-empty string.`)
  }
  return value.trim()
}

function slug(value) {
  const normalized = value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return normalized || 'item'
}

export function analysisId(harness, tool) {
  const readable = `${slug(harness)}--${slug(tool)}`.slice(0, 72)
  const digest = createHash('sha256').update(`${harness}\u0000${tool}`).digest('hex').slice(0, 8)
  return `${readable}-${digest}`
}

/** Heuristic suggestions only; callers are told when these, rather than explicit signals, were used. */
export function inferSignals(text) {
  const patterns = [
    ['ui-renderer', /\b(canvas|render(?:er|ing)?|preview|iframe|react|tsx|jsx|dashboard|visuali[sz](?:e|ation|ations|ed)?|chart|diagram|画布|可视化|预览|渲染|图表|看板)\b/i],
    ['ui-interaction', /\b(interactive|annotation|send.?to.?chat|feedback|clickable|controls?|交互|标注|回传|可交互)\b/i],
    ['compiler', /\b(compile[dsr]?|compiling|transpil\w*|esbuild|bundl(?:e|er|ing)|编译|转译)\b/i],
    ['model-provider', /\b(generate (?:images?|videos?|audio)|image generation|video generation|text.to.(?:image|video)|model provider|生成(?:图片|视频|图像)|文生(?:图|视频))\b/i],
    ['external-api', /\b(external api|search api|web search|image search|third.party api|remote api|外部服务|搜索服务)\b/i],
    ['credentials', /\b(api[ _-]?key|oauth|bearer token|credential|authentication|密钥|鉴权|登录)\b/i],
    ['network', /\b(http|https|fetch|websocket|network|联网|网络请求)\b/i],
    ['os-control', /\b(control (?:the )?(?:desktop|computer)|mouse|keyboard|screenshot|computer use|system input|桌面控制|键鼠|操作系统)\b/i],
    ['filesystem', /\b(notebook|\.ipynb|filesystem|file system|read (?:a )?file|write (?:a )?file|文件读写|文件系统)\b/i],
    ['subprocess', /\b(shell|terminal|subprocess|run command|终端|命令行|子进程)\b/i],
    ['notebook-kernel', /\b(kernel|execute cells?|run notebook|执行单元|内核)\b/i],
    ['agent-loop', /\b(agent loop|subagent|multi.?agent|workflow|tool invocation|代理循环|子代理|工作流)\b/i],
    ['background-jobs', /\b(background jobs?|background tasks?|long.running|streaming progress|后台任务|长任务)\b/i],
    ['host-storage', /\b(database|persist(?:ence|ent)?|storage|sidecar state|持久化|数据库|存储)\b/i],
    ['local-compute', /\b(convert|format|lint|validate|transform|parse|calculate|compute|转换|格式化|校验|解析|计算)\b/i],
  ]
  const found = new Set()
  for (const [id, pattern] of patterns) {
    if (pattern.test(text)) found.add(id)
  }
  if (found.size === 0) found.add('local-compute')
  return [...found]
}

function capabilityLines(signals) {
  const lines = ['`ctx.tools.register` 注册原生 ToolDefinition，并保持参数校验与错误契约一致']
  if (signals.has('filesystem')) lines.push('`ctx.fs`：resolve/stat/read/edit/write，并使用当前 session 的 sandboxPolicy 与取消信号')
  if (signals.has('host-storage')) lines.push('`ctx.storageDomain`：用 schema 校验的表持久化跨会话状态，不把插件私有状态塞进 Session 日志')
  if (signals.has('subprocess')) lines.push('`ctx.subprocess` / `ctx.jobs`：受控子进程、后台任务和取消；不要把长任务同步阻塞在工具调用里')
  if (signals.has('external-api') || signals.has('network') || signals.has('model-provider')) lines.push('独立的 provider 适配层 + Config/凭据：直接访问公开或自建服务，不复用原 harness 私有通道')
  if (signals.has('credentials')) lines.push('`ctx.credentials` 或引用环境变量的配置；不要把密钥硬编码进插件包')
  if (signals.has('agent-loop')) lines.push('DSH 工具事件与 agent 服务：按需使用 tools 注册/策略钩子，不假设原 harness 的 loop API 存在')
  if (signals.has('background-jobs')) lines.push('Host 端任务生命周期 + 可查询进度；对应 DSH 的后台 jobs 与前台查询工具')
  if (signals.has('session-state')) lines.push('从既有 Session 日志/投影获取状态，或存插件自有数据；不要追加未声明的日志事件类型')
  if (signals.has('os-control')) lines.push('DSH Computer Use 或自有受控 provider；输入/截图操作必须受 DSH 授权与平台能力约束')
  if (signals.has('notebook-kernel')) lines.push('独立管理 kernel 子进程与执行生命周期；这与纯 JSON Notebook 编辑是两种不同能力')
  if (signals.has('ui-renderer')) lines.push('DSH Client bundle：`dsh.client` + 闭包工厂 `lib/client.js`，通过 `ctx.slots` 占用合适 UI 位置')
  if (signals.has('ui-interaction')) lines.push('Client 交互事件 → Host HTTP/RPC/工具调用 → 客户端的明确协议，并处理重连、错误与权限')
  if (signals.has('client-state')) lines.push('客户端 store 与 Host 持久化/文件监听 API；区分界面瞬态与真正的业务状态')
  if (signals.has('compiler')) lines.push('插件自带的固定版本编译/转译运行时，以及模块白名单、缓存、错误定位；不能依赖原 harness 的编译器进程')
  return lines
}

function layersFor(signals, category) {
  const layers = [
    {
      id: 'contract',
      title: '行为契约与证据',
      required: true,
      items: [
        '记录源 harness 版本、工具名、参数、默认值、返回值、错误分支和副作用',
        '用 evidence 记录观察证据；把猜测与已证实行为分开',
        '列出 DSH 已有等价工具，避免重复实现',
      ],
    },
    {
      id: 'core',
      title: '独立核心逻辑',
      required: true,
      items: [
        '把算法/状态转换放进不依赖 harness 的纯模块',
        '运行时不启动、不 import、不读取原 harness 安装目录或私有对象',
        '为核心路径写可重复的单元测试',
      ],
    },
    {
      id: 'adapter',
      title: 'DSH Host 适配层',
      required: true,
      items: [
        '在 apply(ctx) 用 ctx.tools.register 注册工具，保持薄适配',
        '文件、存储、子进程等改用 DSH 服务，不绕开 sandbox/policy',
        '把错误归一为模型可读的普通工具错误；传递 exec.signal',
      ],
    },
    {
      id: 'policy',
      title: '权限、安全与生命周期',
      required: true,
      items: [
        '确认写入/网络/密钥/桌面操作在 DSH 下如何被约束',
        '处理取消、并发、重试、超时和失败时的可见反馈',
        '卸载/禁用时释放注册、路由、定时器和子进程',
      ],
    },
    {
      id: 'verification',
      title: '自动测试与真实 DSH 验证',
      required: true,
      items: [
        '纯逻辑单测覆盖成功、默认值、边界与错误路径',
        '安装到 DSH，检查工具 Schema，真实调用并核对副作用',
        '在源 harness 不参与运行的条件下复验自包含性',
      ],
    },
    {
      id: 'packaging',
      title: '打包、文档与可维护性',
      required: true,
      items: [
        '声明 dsh.bundle.patch，列出真正需要的 runtime dependencies 与文件白名单',
        '写清与源工具的相同点、有意差异和已知限制',
        '验证热重载/重启后的行为与版本兼容范围',
      ],
    },
  ]
  if (signals.has('network') || signals.has('external-api') || signals.has('model-provider') || signals.has('credentials')) {
    layers.push({
      id: 'providers',
      title: '外部能力与凭据',
      required: true,
      items: [
        '把外部服务封装成 provider；通过 Config 或 ctx.credentials 注入凭据',
        '定义超时、速率限制、失败重试和配额/计费提示',
        '验证网络 API 合同；用 mock 覆盖主流程；原 harness 私有 API 不可假定可用',
      ],
    })
  }
  if ([...signals].some((signal) => RUNTIME_SIGNALS.has(signal))) {
    layers.push({
      id: 'runtime-bridge',
      title: '运行时服务桥接',
      required: true,
      items: [
        '逐项把原 harness 的 loop/job/subprocess/session/os 能力映射到 DSH 服务',
        '为长任务与流式状态建立可恢复的宿主生命周期',
        '没有直接等价服务时，缩小功能范围或自建最小服务，不偷偷启动原 harness',
      ],
    })
  }
  if (UI_SIGNALS.has('ui-renderer') && signals.has('ui-renderer')) {
    layers.push({
      id: 'client-ui',
      title: 'DSH Client 插件与界面',
      required: true,
      items: [
        '新增 dsh.client 与预构建 lib/client.js，通过 ctx.slots 注册到已分配的 UI 位置',
        '使用 DSH 主题 token、locale、可访问控件；不要改宿主 DOM 或替换应用根',
        '提供加载、空、错误、禁用和删除确认等可操作状态',
      ],
    })
  }
  if (signals.has('compiler') || signals.has('client-state') || signals.has('ui-interaction')) {
    layers.push({
      id: 'render-runtime',
      title: '渲染 / 编译 / 交互运行时',
      required: true,
      items: [
        '把原工具背后的渲染器、SDK 或编译器重建为 DSH 可用的独立运行时',
        '定义 Host ↔ Client 数据与事件协议；区分瞬态 UI 状态和持久化状态',
        signals.has('compiler') ? '锁定编译器依赖版本，限制可 import 模块，并显示可定位的编译错误' : '为重复调用、刷新和并发变更保持状态一致',
      ],
    })
  }
  if (category === 'host-ui') {
    layers.push({
      id: 'ui-security',
      title: 'UI 隔离与安全边界',
      required: true,
      items: [
        '模型生成或远程加载的 UI 代码必须放在隔离环境（如 sandbox iframe）中',
        '默认禁止网络、宿主 DOM、localStorage 等越权访问；若需要回传，经窄化消息协议授权',
        '限制输入大小、路径范围与执行时间，失败不应拖垮宿主页面',
      ],
    })
  }
  return layers
}

function categoryDecision(signals) {
  const external = [...signals].some((signal) => EXTERNAL_SIGNALS.has(signal) && signal !== 'credentials')
    || (signals.has('credentials') && (signals.has('network') || signals.has('external-api') || signals.has('model-provider')))
  const runtime = [...signals].some((signal) => RUNTIME_SIGNALS.has(signal))
  const ui = [...signals].some((signal) => UI_SIGNALS.has(signal))
  const coupled = [...signals].some((signal) => ['ui-renderer', 'ui-interaction', 'client-state', 'compiler'].includes(signal))
  let category = 'local'
  if (ui) category = 'host-ui'
  else if (runtime) category = 'runtime-coupled'
  else if (external) category = 'external-service'
  const families = []
  if (coupled) families.push('host-ui')
  if (runtime) families.push('runtime-coupled')
  if (external) families.push('external-service')
  if (families.length === 0) families.push('local')
  return { category, families, hybrid: families.length > 1 }
}

export function analyzeTarget(input, now = Date.now()) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new AnalysisInputError('Target description must be an object.')
  }
  const harness = requireText(input.harness, 'harness')
  const tool = requireText(input.tool, 'tool')
  const summary = requireText(input.summary, 'summary')
  let signals
  let basis
  if (input.signals !== undefined) {
    if (!Array.isArray(input.signals) || input.signals.some((signal) => typeof signal !== 'string' || !SIGNAL_IDS.includes(signal))) {
      throw new AnalysisInputError(`signals must be an array containing only: ${SIGNAL_IDS.join(', ')}`)
    }
    signals = [...new Set(input.signals)]
    basis = 'declared'
  } else {
    signals = inferSignals(`${tool}\n${summary}\n${input.evidence ?? ''}`)
    basis = 'heuristic'
  }
  if (signals.length === 0) signals = ['local-compute']
  const signalSet = new Set(signals)
  const decision = categoryDecision(signalSet)
  const { category, families, hybrid } = decision
  const hasUiRuntime = signalSet.has('compiler') && (signalSet.has('ui-renderer') || signalSet.has('ui-interaction'))
  const complexity = category === 'host-ui' || hasUiRuntime || hybrid ? 'high' : category === 'local' ? 'low' : 'medium'

  let verdict
  let selfContained
  if (category === 'local') {
    verdict = '可在 DSH 内自包含运行：把核心逻辑搬进独立模块，再做轻量 Host 适配，无需原 harness。'
    selfContained = { verdict: 'yes', detail: '没有外部服务或前端运行时依赖；需要 DSH 提供的基础服务时通过 ctx 访问。' }
  } else if (category === 'external-service') {
    verdict = '可以作为 DSH 原生工具运行，但效果依赖外部服务；需要自己的 provider、凭据和错误处理，不能调用原 harness 私有后端。'
    selfContained = { verdict: 'conditional', detail: '运行时不依赖原 harness；外部网络/模型/搜索服务仍是独立依赖，离线或缺少凭据时能力会降级。' }
  } else if (category === 'runtime-coupled') {
    verdict = '需要把 loop/job/subprocess/session 等能力显式映射到 DSH 服务或自建最小运行时；只搬 schema 会是空壳。'
    selfContained = { verdict: 'requires-adaptation', detail: '不是引用原 harness 进程，而是重写其所依赖的运行时合同到 DSH 或插件内部。' }
  } else {
    verdict = '工具入口只是表层：必须同时实现 DSH Client 插件/渲染运行时，才能得到完整用户体验；这是较大的独立插件工程。'
    selfContained = { verdict: 'requires-client-bundle', detail: 'Host 端的工具/目录/编译服务与 Client 端渲染器都属于移植范围，不能只注册一个 tool。' }
  }
  if (hybrid) verdict += ` 同时具有：${families.join(' + ')} 耦合。`

  const layers = layersFor(signalSet, category)
  const steps = layers.map((layer) => ({ id: layer.id, title: layer.title }))
  const mustReimplement = [
    '核心算法或状态转换（独立于原 harness）',
    'DSH 工具定义、参数校验与错误到模型结果的映射',
    '权限/取消/生命周期到 DSH 服务的适配',
  ]
  if (signalSet.has('network') || signalSet.has('external-api') || signalSet.has('model-provider') || signalSet.has('credentials')) {
    mustReimplement.push('外部服务调用与结果归一化；仅当协议公开且已授权才可复用同一服务')
  }
  if ([...signalSet].some((signal) => RUNTIME_SIGNALS.has(signal))) mustReimplement.push('运行时桥接：loop、后台任务、子进程、会话/桌面能力')
  if (UI_SIGNALS.has('ui-renderer') && signalSet.has('ui-renderer')) mustReimplement.push('Client UI 与渲染/预览面板（预构建 lib/client.js 并通过 slots 注册）')
  if (signalSet.has('compiler')) mustReimplement.push('编译/转译运行时与模块隔离，不得要求原 harness 程序存在')
  if (signalSet.has('ui-interaction')) mustReimplement.push('客户端交互、状态同步、回传协议与权限边界')
  if (signalSet.has('os-control')) mustReimplement.push('桌面/键鼠输入层与权限处理（优先映射 DSH Computer Use）')

  const risks = []
  if (category === 'external-service') risks.push('只复制工具名而不同时取得等价后端，会得到“能调用但效果不同”的降级品。')
  if (category === 'runtime-coupled') risks.push('原 harness 的并发/取消/会话语义可能与 DSH 不同；需逐项验证而非假定等价。')
  if (category === 'host-ui') risks.push('只实现工具函数不会出现可用的可视化或交互界面；用户感知不到完整效果。')
  if (signalSet.has('os-control')) risks.push('桌面控制与常规文件工具权限模型不同，需遵守用户授权和隐私边界。')
  if (signalSet.has('compiler')) risks.push('执行模型生成的 TSX/JSX 有代码执行风险，必须沙箱、CSP 和依赖白名单。')
  risks.push('源 harness 的安装包可能是闭源/混淆的；移植应重写行为，不复制未获许可的代码或资产。')

  return {
    schemaVersion: 1,
    id: analysisId(harness, tool),
    harness,
    tool,
    title: `${harness} · ${tool}`,
    summary,
    evidence: typeof input.evidence === 'string' ? input.evidence.trim() : '',
    generatedAt: now,
    signals,
    signalBasis: basis,
    signalLabels: signals.map((id) => SIGNAL_DEFINITIONS.find((item) => item.id === id)?.label ?? id),
    category,
    categoryLabel: CATEGORY_LABELS[category],
    families,
    hybrid,
    complexity,
    complexityLabel: COMPLEXITY_LABELS[complexity],
    verdict,
    selfContained,
    requiredLayers: layers,
    steps,
    mustReimplement: [...new Set(mustReimplement)],
    dshCapabilities: capabilityLines(signalSet),
    risks,
  }
}

const PLAYBOOKS = {
  local: `# 本地自包含工具移植 Playbook

适用：纯计算、解析/格式化、本地文件或结构化文档编辑。示例：Qoder NotebookEdit → DSH notebook_edit。

1. **固定行为契约**：从原 harness 的源码/schema/真实调用中记录参数、默认值、错误与副作用；标注版本和证据。
2. **抽出纯核心**：把算法写成不依赖 harness 的模块；不要 import 原 SDK、不要启动原程序、不要读它的安装目录。
3. **定义 DSH 工具**：用 ctx.tools.register 提供 name/description/parameters/output/execute；参数名尽量沿用，工具名采用 DSH 的小写风格。
4. **接 DSH 服务**：文件走 ctx.fs，保留 sandboxPolicy、取消信号和版本守卫；状态用 ctx.storageDomain；不要绕开宿主权限。
5. **覆盖边界**：默认值、非法参数、不存在目标、BOM/换行、只读/并发、失败时无副作用。
6. **三级验证**：纯单测 → 安装并看 Tool.listTools → 用真实 DSH 调用检查产物与错误；最后确认原 harness 未运行也工作。
7. **管理接入**：把 verified=true 的条目注册到移植注册表，让用户可启用/停用/删除。

验收：原 harness 进程与文件完全移除后，DSH 仍可安装并完成相同核心操作。`,

  'external-service': `# 外部服务依赖型工具移植 Playbook

适用：图像/视频生成、图片搜索、远程知识库、模型 API 等。工具壳容易复制，效果等价取决于后端。

1. 先拆 API 合同：请求/响应、模型名、参数限制、文件/URL 生命周期、限流、计费与内容政策。
2. 判断服务可达性：只有公开或自建且获授权的 API 才能作为 DSH 自包含实现的 provider；原 harness 私有网关不能假定可复用。
3. 在 Host 中做 provider 接口 + 配置/凭据：凭据放 ctx.credentials 或由环境变量注入 Config，不硬编码、不落日志。
4. 工具参数保持兼容，但显式报告降级：缺凭据、配额耗尽、超时、内容拦截、返回类型不支持都变成可读错误。
5. 测试分两层：mock provider 测工具契约；少量真实调用测端到端质量。不要用“schema 一样”代替“效果一样”。
6. 注册表分类 external-service；在 UI/文档中写清需要哪个服务与凭据，可停用避免误调用或产生费用。`,

  'runtime-coupled': `# 运行时耦合型工具移植 Playbook

适用：CodeMode、Monitor、TaskStop、后台任务、Notebook kernel 执行、其他依赖 agent loop/子进程的能力。

1. 画出原工具生命周期：谁创建、何时启动、如何取消、输出如何流式返回、失败后状态如何清理。
2. 找 DSH 对等层：工具循环→ctx.tools/事件钩子/agent 服务；后台任务→ctx.jobs；子进程→ctx.subprocess；持久状态→ctx.storageDomain；桌面/键鼠→Computer Use。
3. 若没有直接等价服务：只实现完成目标所需的最小生命周期，不把原 harness 二进制作为后台依赖。
4. 设置超时、取消、并发上限和清理；工具返回的句柄/任务 id 要能继续查询或终止。
5. 用可控长任务验证：立即返回、流式进度、取消、超时、重启后状态。
6. 难以完全等价时诚实缩小范围（例如仅同步执行），并标明差异。`,

  'host-ui': `# 宿主 UI 耦合型工具移植 Playbook

典型：Qoder Canvas。工具调用只是入口，真正的效果来自配套 Host + Client 运行时。

1. **同时定义两层范围**：Host 工具/服务（目录分配、编译校验、持久化、监听）+ DSH Client bundle（预览面板、React 渲染、交互、状态）。
2. **先决定 MVP 表面**：Inline（会话内嵌）还是 Artifact（独立可预览产物）。不要只做 get_canvas_directories 就宣称 Canvas 已移植。
3. **工具只是入口**：工具执行结果、文件位置和宿主渲染必须有明确协议；模型写出的 UI 源文件不是用户可见的最终结果。
4. **重建渲染/编译运行时**：固定编译器版本，解析原 SDK import 到 DSH 自己的兼容层；缺 SDK 组件时缩小支持范围并明确报错。
5. **Client 插件**：在 package.json 声明 dsh.client，生成 window.__ModuleLoader__ 闭包工厂；用 ctx.slots 注册到已分配的 UI 位置，使用主题 token 与 locale。
6. **状态与交互**：文件监听/刷新、取消编译、错误显示、保存与冲突处理；annotation/sendToChat 等回传须有显式 RPC 与权限。
7. **安全隔离**：执行生成代码默认放在 sandbox iframe，禁网络/宿主 DOM/localStorage；严格校验文件路径与大小、限制依赖。
8. **分层验收**：先验证“生成→编译通过→可预览”，再验证交互/状态/标注。UI 要实际打开检查，不能只看工具返回成功。
9. 如工作量过大，拆成独立插件项目与阶段；先交付受限而真实的预览，再扩 SDK 与回传能力。`,

  all: `# 通用移植流程

1. 观察目标：参数、返回、错误、副作用、宿主耦合、外部依赖；保留证据。
2. 调用 port_analyze_target 生成结构化移植范围与检查清单。
3. 按主类型调用 port_playbook：local / external-service / runtime-coupled / host-ui。
4. 实现独立 core、DSH Host 适配与必要 Client/外部 provider；绝不把原 harness 作为运行时依赖。
5. 单测 + 真实 DSH 调用 + 原 harness 不参与的自包含验证。
6. 将已验证能力登记进注册表，并通过 UI 或 port_manage 管理启停/删除。`,
}

export function getPlaybook(kind = 'all') {
  if (typeof kind !== 'string' || !(kind in PLAYBOOKS)) {
    throw new AnalysisInputError(`kind must be one of: ${Object.keys(PLAYBOOKS).join(', ')}`)
  }
  return PLAYBOOKS[kind]
}

export function projectProgress(project) {
  const total = Array.isArray(project.analysis?.steps) ? project.analysis.steps.length : 0
  const done = Array.isArray(project.completedSteps) ? project.completedSteps.length : 0
  return { done, total, percent: total === 0 ? 0 : Math.round((Math.min(done, total) / total) * 100) }
}
