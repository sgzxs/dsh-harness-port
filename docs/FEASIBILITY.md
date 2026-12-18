# 跨 Harness 工具移植可行性验证报告

核查时间：2026-12-17（Asia/Shanghai）  
目标环境：DeepSeek Harness Desktop `0.3.0-rc.3`  
参考 harness：本机运行的 Qoder CN Desktop `0.6.8`，内置 qodercli worker `1.1.107-hotfix.5`

## 1. 结论

**可行，而且已经在本机 DSH 中完成了一次真实移植和运行验证。** 但移植单位是“一个工具的实现契约 + DSH 适配层”，不是把 Qoder 的工具 JSON schema 原封不动塞给 DSH 就结束。

本次实际交付并安装的 `dsh-harness-port` 插件，把 Qoder 的 `NotebookEdit` 做成 DSH 的 `notebook_edit`。安装后 DSH 的实时工具注册表从 106 项变成 107 项，并在当前会话中成功执行了 replace、insert、delete 三种真实文件修改。

另一个结论是：**不同工具的移植成本差异很大。**

- 自包含、输入输出明确的本地工具：可以小到约 200 行纯逻辑加一个薄 Host 适配器，性价比高。
- 依赖外部模型/API 的生成类工具：schema 和调用壳容易搬，但“效果一样”要靠等价的后端、额度、认证、结果处理，不只是插件代码。
- 与 harness 宿主 UI/运行时强绑定的能力，如 Qoder Canvas：目录工具本身很小，但实际“生成可编译、可实时预览、可交互的 `.canvas.tsx`”需要同时实现一套较大的 Host + Client 插件。只移植工具名或 `get_canvas_directories` 并不能得到等价能力。

## 2. 已实现原型的证据

### 2.1 插件结构

插件目录：`C:\Users\PS\.dsh\plugins\dsh-harness-port`

| 文件 | 作用 |
|---|---|
| `package.json` | 声明 `dsh.bundle.patch`，零运行依赖，无构建步骤 |
| `cordis.patch.yml` | 插入 `id: harness-port`，`name: dsh-harness-port` |
| `index.js` | Host 适配器：注册 `notebook_edit`，走 DSH `ctx.fs`、沙箱策略和事件 |
| `lib/notebook.js` | 纯函数：校验请求、定位 cell、执行 replace/insert/delete、序列化 |
| `test/notebook.test.mjs` | 11 项单元测试 |
| `test/live-result.test.mjs` | 2 项真实运行产物断言 |
| `test/fixtures/integration.ipynb` | 原始输入 fixture，已在验证后恢复 |
| `test/fixtures/integration.after-live.ipynb` | DSH 真实工具调用后的结果快照 |

### 2.2 工具从哪里来

在 Qoder CN 0.6.8 的 worker 运行时中，`NotebookEdit` 位于默认 28 个桌面工具 allowlist 内。其参数为：

| 参数 | 规则 |
|---|---|
| `notebook_path` | 必填字符串，`.ipynb`，说明要求绝对路径 |
| `cell_id` | 可选；先按真实 `cell.id` 精确查找，再解析 `cell-N` 为 0 起始索引 |
| `new_source` | 除 delete 外必填 |
| `cell_type` | `code` / `markdown`；insert 必填，replace 省略则保持原类型 |
| `edit_mode` | `replace`（默认）/ `insert` / `delete` |

原实现的关键行为也已对照：

- insert 有 `cell_id` 时插到那个 cell 之后；没有则插到开头；
- insert 需要 `cell_type`；对 nbformat > 4，或 4.x 且 minor >= 5，新 cell 生成 id；
- 新 code cell 带 `execution_count: null` 和 `outputs: []`；新 markdown cell 不带 code 输出字段；
- replace 一个 code cell 会清空原有 `execution_count` 与 `outputs`，其他 cell 不动；
- delete 不需要 `new_source`，只删除选中的 cell；
- JSON 用单空格缩进重新序列化，BOM 保留有对应处理。

### 2.3 DSH 适配方式

`index.js` 做的是薄适配，关键是复用 DSH 能力而不是自己造一套旁路：

1. `validateEditRequest(args)` 在触碰文件前校验路径、扩展名和参数组合。
2. `ctx.fs.resolve` 得到 DSH 的稳定文件 target；`ctx.fs.stat` / `readText` 读取。
3. `ctx.emit('fs/observed', target, { kind: 'present', version: info.version }, exec)` 把内部读取纳入 DSH 的 observed-state 策略。
4. 纯函数在内存计算修改，不写盘。
5. `ctx.waterfall('fs/edit-intent', target, exec, ...)` 获取 DSH 策略守卫。
6. `sandboxPolicy.resolve({ session: exec.agent.session })` 得到当前 session 的沙箱策略。
7. `ctx.fs.editText(target, { oldString, newString, replaceAll: false }, intent, exec.signal, policy)` 原子写入并使用取消信号。

因此模型可调用它，但写权限仍归 DSH 管。纯逻辑可脱离 Electron/DSH 用普通 Node 测试。

### 2.4 真实运行结果

安装后调用 `cordis_inspect` → Host `Tool.listTools`：总数为 **107**，包含 `notebook_edit`。

在 DSH 会话中直接调用新工具：

```text
1) replace load-data
   Updated cell load-data at index 0 (3 cells total).
   -> source 更新；execution_count=null；outputs=[]；metadata.tags=["keep-me"] 保留

2) insert markdown after intro
   Inserted cell dabb0b5d194fe4f0 at index 2 (4 cells total).
   -> 文件中出现新 id、新 markdown cell，其余 cell 顺移到索引 3

3) delete dabb0b5d194fe4f0
   Deleted cell dabb0b5d194fe4f0 (3 cells remain).
   -> 回到 3 个 cell；原 train cell 的 execution_count=4 与 outputs 原样保留
```

最终文件 `integration.after-live.ipynb` 还保留了原始 `metadata`、`nbformat=4.5`、未知顶层字段 `custom.must_survive=true`。`train` code cell 的原有输出没有被误清。

错误路径：

- 对 `package.json` 调用返回：`File must be a Jupyter notebook (.ipynb file). For editing other file types, use the Edit tool.`
- 对不存在 cell `does-not-exist` 调用返回：`Cell with ID "does-not-exist" not found in notebook.`；调用前后 SHA-256 都为 `35FDC0D8B493D1DF5C529B58B47CC1CAB3E60D59282222ED1981723B97C36534`。
- 另在临时 CRLF 换行 notebook 上调用后确认：仍是合法 JSON，CRLF 数量按内容变化，未出现孤立 LF，说明 `ctx.fs.editText` 的新行保留生效。

单元测试 11/11 通过；运行产物结构测试 2/2 通过。

### 2.5 安装时遇到的真实问题

第一次 `install_bundle` 的 pnpm 安装成功，但激活失败：

```text
ERR_MODULE_NOT_FOUND: Cannot find package '@deepseek-ai/dsh-tools'
```

原因是本地目录 bundle 在 profile 里是 symlink，运行时代码在 ASAR 内；一个裸 ESM import 并不会自动从 DSH 安装目录解析。把适配器改为 DSH `ctx.tools.register` 接受的原生 `ToolDefinition` 普通对象（不 import 运行时包，参数用 JSON Schema 声明、`validateEditRequest` 自检）后，再次 `set_plugin` 热重载返回 `application: "applied"`，新工具立即可调用。

这说明本地原型可以零依赖；但若走标准 `defineTool` + TypeScript + 客户端 bundle 的正式发布路线，就应按官方插件模板安装/打包所需依赖，不能假设裸 import 在本地链接插件里一定成功。

热重载那次还返回了一条 `subagent-local` 的旧 `toolFilter` 警告；它不涉及本插件，也没有阻止 `harness-port` 激活或 `notebook_edit` 调用。

## 3. 哪些工具适合先移植

| 类型 | 例子 | 移植可行性 | 主要工作 / 门槛 |
|---|---|---|---|
| 纯本地计算、文件操作 | **NotebookEdit（已证明）**、文本/结构化文件变换、特定格式检查器 | 高；小到中等 | 对照输入输出契约独立实现；适配 DSH fs/权限；补边界测试 |
| DSH 已有等价能力 | Qoder 的 Read/Write/Edit/Glob/Grep/Bash、WebSearch/WebFetch、AskUserQuestion、Skill、Agent、Get/Create/UpdateGoal 等 | 通常不值得重复移植 | 已有 DSH 工具覆盖；应考虑参数/行为差异后合并能力，而非注册重名工具 |
| 依赖外部服务/模型 | ImageGen、VideoGen、VideoGenRetrieve、ImageSearch，以及部分 Web 能力 | Schema 层容易，效果等价难 | 需要同类模型/搜索后端、密钥、配额、计费、内容策略、结果持久化；工具名不等于能力 |
| 与 agent loop/后台任务/代码执行深度耦合 | CodeMode、CodeModeWait、Monitor、TaskStop 等 | 中到高 | 要对应 DSH 的 tool loop、后台 jobs、PTY/进程管理和流式状态；普通工具壳不够 |
| 与宿主 UI 强集成 | **Canvas**、内联可视化、工作台交互面板 | 作为完整效果：高成本；作为纯工具：不成立 | 要同时写 Host 与 Client 插件、渲染器、编译/状态/回调协议；见下节 |

推荐筛选标准：先找 **DSH 没有、Qoder 默认已启用、功能边界清楚、可在本地验证结果** 的小工具。`NotebookEdit` 符合这四点。

## 4. Qoder Canvas 专项评估

### 4.1 实际组成

本机 Qoder CN 0.6.8 自带扩展 `qoder.canvas`，目录为 Qoder 安装目录下 `resources/extensions/qoder.canvas`。其元数据不是单纯的 Tool 声明：

- `.qoder-app-plugin/plugin.json` 注册节点入口 `dist/node/main.cjs`、浏览器视图入口 `dist/browser/view.cjs`；
- 申请权限包括 `telemetry.write`、`node.callService`、`mcp.registerInProcess`、`files.readSessionResource`、`chat.attachAnnotation`、`chat.createSession`、`chat.sendToSourceSession`；
- `contributes.views` 提供 `canvas-preview`，`contributes.filePreviewers` 声明 `.canvas.tsx` 后缀、`refreshPolicy: live`；
- `contributes.qoderAgentSdk.plugins` 把 `cli/canvas` 这个含技能和 SDK 声明的本地插件交给 agent。

实测文件体量与依赖：

- `dist/node/main.cjs`：约 **5.16 MB**，内含 MCP 注册、文件监听/状态持久化、React、`esbuild-wasm` 等；
- `dist/browser/view.cjs`：约 **39.6 KB**，是独立浏览器预览端；
- SDK 声明文件：**16 个，约 132.6 KB**，导出基础布局、图表、表格、Timeline、演示、Diff/review、hooks、状态、annotation、sendToChat 等大量 API；
- 另有 recipe 文档与 `qoder/canvas` 的组件/主题接口。

### 4.2 两种 Canvas 模式都依赖宿主

**Inline 模式**（对话内嵌交互式可视化）：

1. 使用 `builtin` MCP 上的 `present_visualization`（按需发现，不常驻初始工具）；
2. 从工具定义取 `visualizationOutputDirectory`，在应用托管目录写自包含 HTML 片段；
3. `mcp_call` 把 HTML 快照化；
4. Qoder 宿主在沙箱 iframe 里呈现，注入主题变量、自动高度等。

只有“写 HTML 文件”不能等价；还缺 MCP 工具注册/按需发现、会话级快照、安全 iframe 渲染、主题桥接和对话内嵌 UI。

**Artifact 模式**（独立可编辑 `.canvas.tsx` 看板/报告）：

1. Agent 调 `get_canvas_directories`，该工具由 Canvas 扩展的进程内 MCP Server `plugin:Canvas:artifacts` 提供；
2. 工具 handler 检查 `executionLocation === "local"`、合法 `sessionId`，用 `QODER_CONFIG_DIR` 计算并创建 `canvas/artifacts/<sessionId>`，返回 `{ artifactDirectory, formatViewerDirectory }`；
3. Agent 写 `.canvas.tsx`，只 import `qoder/canvas`，默认导出 React 组件，数据内嵌，不能网络/读任意运行时文件；
4. Canvas 宿主编译 TSX/JSX，映射 `qoder/canvas` SDK，实时渲染在 Qoder 文件预览侧栏；
5. 还有 sidecar `<name>.canvas.data.json` 状态持久化、watcher、annotation、把动作发回 agent 的通道。

证据就在 Qoder 随附技能文档 `cli/canvas/skills/canvas/SKILL.md` 与 `references/artifact.md` / `references/inline.md`。

### 4.3 如果只移植“tool”会怎样

其中 `get_canvas_directories` 自身很简单：无参数，创建目录并返回 JSON。在 DSH 写一个同名功能大约几十行。但是：

- 写出来的 `.canvas.tsx` 在 DSH 中没有东西负责编译成可运行 React；
- 没有 `qoder/canvas` 兼容组件库与主题 hook；
- 没有实时预览面板/刷新/安全隔离；
- 没有 sidecar 状态、annotation、sendToChat 等交互带来的“同样效果”。

因此它只能算“目录分配工具”，不是 Canvas。**Canvas 的难点在工具背后的宿主插件，而不是工具 schema。**

### 4.4 在 DSH 中做到等价需要什么

技术上是可做的，但应作为独立的中大型插件项目，建议拆成 Host 半与 Client 半：

**Host 半（Node，DSH bundle）**

- 工具/MCP：为会话分配受控 artifact 目录，注册 `get_canvas_directories` 等；
- TSX 编译/转换服务：集成 `esbuild` 或等价方案，限制可 import 模块，只允许本地/`qoder/canvas` 兼容层；
- 静态校验：默认导出、大小限制、禁用网络/外部依赖/动态 import；
- 文件监听、快照、sidecar 状态读写及冲突处理；
- 若需 annotation/agent 回传，接入 DSH 的会话/工具/事件或自有 client RPC。

**Client 半（Web 客户端 bundle）**

- 在 DSH Web 里注册预览面板/右侧栏或会话内嵌节点（slot），实现资源生命周期、错误回显、实时刷新；
- React 渲染环境与 `qoder/canvas` SDK shim（布局、表格、图表、主题等）；
- 沙箱 iframe/模块隔离、CSP 或无网络策略、主题变量注入、可访问性；
- 交互状态和文件双向同步、annotation/回传通道（若追求完整等价）。

可以先做一个受限 MVP，例如只支持“把单个自包含 `.canvas.tsx` 编译并显示为静态看板”，不做 annotation/回传与全部 SDK；但那已明显大于 `notebook_edit`，且属于新的 UI 产品能力，而不是简单搬一个 tool。

### 4.5 额外风险

- **许可证/可复制性**：Qoder 安装包里的 Canvas bundle 是压缩/混淆的专有发行物，没有可随意再分发的源码许可。应独立重写公开可见的契约，不复制其 bundle；如要直接复用 SDK/运行时代码，需要先确认授权。
- **版本兼容**：`qoder/canvas` SDK 是 Qoder 私有运行时接口；DSH 内需要稳定兼容层，而不是假设能直接 `import`。
- **安全边界**：Canvas 的核心价值之一是内联脚本执行同时不能连网/触碰宿主 DOM；DSH 侧必须在 iframe 隔离、CSP、模块解析和文件权限上做等价限制，不能直接执行模型任意 TSX 到主页面。

## 5. 可复用的移植方法

1. **选工具并先判层级**：是否有外部服务依赖？是否要宿主 UI/loop 配合？DSH 是否已有同类工具？
2. **固定版本的行为契约**：记录原 harness 版本、工具名、参数、默认值、返回值、错误分支、持久化副作用与权限要求。
3. **独立纯逻辑**：把业务变换做成不依赖 harness 的模块以便单测。
4. **薄适配层**：只做参数映射、文件/网络/存储接口接入、DSH 权限和取消信号；不要绕过 `ctx.fs` 等安全缝。
5. **注册工具并打包**：Host-only 小工具可零依赖 plain `ToolDefinition`；正式 TypeScript/Client/发布包按 DSH 官方模板带齐依赖和 manifest。
6. **三级验证**：纯逻辑单测 → module/界面注册 → 在真实 DSH 会话里调用并检查文件/输出/错误路径。
7. **明确差异**：无法复制原 harness 专有服务时，诚实标注“仅接口兼容”或“效果降级”，不要声称效果一致。

## 6. 建议的下一步

1. 本次 `notebook_edit` 原型保留在本机 `desktop` profile，可直接使用；若要做成正式包，再补 TypeScript/`defineTool` 构建、图标和本地化、发布 manifest 以及更广的 notebook 边界测试。
2. 继续移植时优先再选 1–2 个 DSH 缺口明显的小工具，验证“适配模板”可以复用；不要先复制大量 DSH 已有等价物。
3. 把 Canvas 单独立项：先定义要的是 Inline 还是 Artifact，以及 MVP 边界；从 Host 编译/校验 + Client 只读预览做起，而不是先做一个孤立的 `get_canvas_directories` 就宣称移植完成。

## 7. v0.2.0：从单个工具原型扩展为移植工作台

在完成上面的可行性验证之后，`dsh-harness-port` 已在同一目录继续开发到 `0.2.0`。目标从“证明一个工具可移植”扩展为“帮助 agent 判断该怎么移植，并对已经移植的工具进行真实生命周期管理”。

### 7.1 三个产品面

**A. 给 agent 的分析、规划与移植指导**

| 工具 | 行为 |
|---|---|
| `port_analyze_target` | 输入 harness/tool/summary 和可选 signals/evidence；用确定性规则分类、评估自包含方式、输出必须重实现的范围、DSH 能力映射、风险与步骤，并保存为 UI 可见计划 |
| `port_playbook` | 按 `local` / `external-service` / `runtime-coupled` / `host-ui` 返回针对性实施指南、安全边界与验收标准 |
| `port_project_update` | 更新计划状态、已完成步骤 id 和备注；标 done 会检查所有步骤是否完成 |
| `port_manage` | agent 也可执行 list/enable/disable/remove/request_add/restore_builtin |

分析器支持 17 种依赖信号：本地计算、文件系统、网络、外部 API、模型/媒体生成服务、凭据、子进程、agent loop、后台任务、会话状态、宿主存储、OS/桌面控制、Notebook kernel、UI 渲染、UI 交互、客户端状态、编译器。

分类优先级及成本提示：

- 只有本地计算/文件等：`local`，低复杂度；Host 逻辑 + DSH 适配即可。
- 有网络/模型/外部 API/凭据：`external-service`，中复杂度，且自包含判定为 **conditional**：运行时不需要原 harness，但仍需要等价外部服务与凭据。
- 有子进程/agent loop/jobs/session/kernel 等：`runtime-coupled`；必须桥接 DSH 运行时，不能只复制 schema。
- 有自定义渲染/可交互 UI/客户端状态：`host-ui`，高复杂度；必须同时做 Client bundle、渲染运行时、安全隔离等。
- 同时跨多个类别：`hybrid=true`，按最高成本的主类型给出结论，并列明所有耦合族。

不传 signals 时会从 tool、summary、evidence 的文本做启发式推断，输出明确标注 `basis: heuristic`。因此它不会把关键词猜测冒充已经证实的源码结论；agent 应阅读目标源码后用声明信号重跑并把证据写入计划。

**B. 持久化的移植工具注册表**

`ctx.storageDomain.open({ name: 'harness_port', version: 1, tables: { tools, projects, meta } })` 保存数据，zod 在每次写/读校验。当前工具记录包括来源、版本、原工具名、描述、category、status(`implemented`/`requested`)、enabled、verified、dshTools、implementation、notes、时间戳。初始只种入一个经过验证的 NotebookEdit 移植项，通过 `seeded-v1` meta 保证用户删除后不会在下次启动被偷偷加回；可显式 restore。

真实启停的关键实现：

- `syncRegistrations()` 只对 `status === implemented && enabled && implementation === 'notebook_edit'` 的注册行调用 `ctx.tools.register(createNotebookEditTool(ctx))`。
- 注册返回的 disposer 存在 `registered` map；当行被停用或删除时调用 disposer，模型工具表实时消失。
- 启用时若注册失败会回滚 `enabled`；HMR 旧实例尚未完全释放时对资源争用做有界重试。
- `requested` 行没有 `implementation`，启用被 409/工具错误拒绝，避免 UI 上看似启用但实际不能调用。

**C. DSH Plugins page 原生管理 UI**

Client 半导出 `apply(ctx)`，注册 `plugins.tab` 新标签 `移植工具`（id `harness-port`，order 30）。Host 提供同源 HTTP/SSE：

- `GET /harness-port/state`
- `POST /harness-port/tools/toggle`
- `POST /harness-port/tools/remove`
- `POST /harness-port/tools/add`
- `POST /harness-port/tools/restore`
- `GET /harness-port/events`

HTTP/SSE 仍受 DSH 的 web auth 保护；未认证命令行请求得到 401，未绕过认证。真实 UI 验证使用已认证的桌面窗口。

页面能力：统计卡（已启用/停用/待实现/计划数）；受管工具卡（状态、已验证标识、来源 → DSH 工具、分类、备注、无障碍 `role=switch` 开关、二次确认删除）；添加请求表单（harness、tool、summary、category、notes）及恢复内置示例；分析与计划折叠列表（状态/复杂度、进度条、信号、自包含判定、步骤完成标记、备注/证据）。所有颜色来自 `--dsw-alias-*` 主题 token，文案经 Client locale 服务提供中英文。

### 7.2 真实验证记录

1. `plugin_manager.set_plugin(include:harness-port)` 热重载：`application: "applied"`；`port_manage` 立即可调用。
2. 真实调用 `port_analyze_target` 分析 Qoder Canvas：自动识别 `ui-renderer, ui-interaction, compiler`；分类 host-ui、复杂度 high、自包含 requires-client-bundle；保存计划 `qoder-cn-0-6-8--canvas-cfa0dc12`。
3. 真实调用 `port_playbook(host-ui)`：返回 Canvas 专项指导，明确不能只实现 `get_canvas_directories`。
4. 真实调用 `port_project_update`：计划到 `in-progress`，完成 `contract` 1/9，UI 通过 SSE 自动从 0/9 更新到 1/9。
5. UI 点开关停用 Notebook Edit：统计变 0 启用/1 停用；随后调用 `notebook_edit` 得到 `Error: unknown tool "notebook_edit"`；再点启用，DSH 下发恢复后的工具 Schema，调用恢复成功。
6. UI 添加表单输入 `Test Harness 1.0`、`RemoteEcho`、摘要并提交：生成 requested 卡片，统计待实现 1；`port_manage list` 同步出现；尝试 enable 被拒绝并说明需先实现。随后 UI 二次确认删除成功，测试项已清理。
7. UI 二次确认删除内置 Notebook Edit：受管工具 0，直接调用 unknown tool；通过添加面板的“恢复内置 notebook_edit”恢复，工具重新出现并可调用。
8. 通过 `port_manage` 直接测试 list/disable/enable/request_add/remove/restore_builtin，全部通过；临时 `Dummy Harness · EchoTool` 请求已删除。
9. 多次 Host/Client 重组后状态仍在；最终状态保持 Notebook Edit 已启用、Canvas 计划 in-progress 1/9，无测试残留。

测试：`npm test` 共 22 项通过（11 Notebook 纯逻辑 + 2 live 产物 + 9 analysis/playbook）。真实运行截图保存为 `docs/assets/workbench-dark.jpg` 与 `docs/assets/canvas-plan-expanded-dark.jpg`。

### 7.3 工程经验与现有限制

- 本地源码包需要 `zod` 运行依赖和 `tsdown/lightningcss` 构建设备依赖；在插件源码目录 `npm install` 后，Host 可直接 import zod。Client 的 React 等由 DSH 浏览器模块表提供，不能把重复 React 打进 bundle。
- `ctx.storageDomain.open` 与 `webServer.register` 在 HMR 新实例快启时可能和老实例释放竞争，因此使用有界重试及正确释放；否则同步 throw 可能成为 DSH fatal load failure。
- 最初添加表单调用 `analysisId` 时发现漏 import，真实 UI 立即显示后端错误；补充 import、重载并重试后成功。保留这条记录说明 UI 的错误回显和真实交互验证确实走了整条链路。
- 首版 requested 卡片没有删除操作，真实 UI 审查时发现后已补上，并修复删除后旧确认态残留的问题。
- 当前“添加”是记录可跟踪的 `requested` 条目，不执行任意用户代码，也不会自动生成完整实现；真正新增可调用工具仍需 agent 按 playbook 写代码、测试并接入 `implementation` 映射。后续可扩展为受控的 port 包目录/热加载机制，但必须增加签名、来源、权限和依赖校验。
- 当前只有 `notebook_edit` 进入运行时实现，其他类别的交付能力是分析、范围、指南与进度跟踪；Canvas 的完整渲染器并未在本次实现，不能将工作台的分析能力等同于自动完成一个 Canvas 克隆。

### 7.4 UI/UX 专家复审与修正

按插件验证规则，独立只读 subagent 审查了组件源码、样式、locale 与两张实拍截图。确认了层级清楚、主题 token-only、状态不只靠颜色等优点，同时指出几个真实缺陷；已完成以下修正并重新构建、热重载、截图验证：

1. **登记 ≠ 开始移植**：添加说明与成功提示明确“仅记录需求，不会自动启动实现”；requested 卡片新增“复制给 Agent 指令”按钮，生成包含请求 id、来源、摘要、备注和操作流程的可粘贴 prompt。没有假装 UI 已触发自动实现。
2. **指标与列表一致性**：顶部“待实现/待处理”现在包含没有匹配受管实现的未完成计划，避免出现“待实现 0，但计划里 Canvas 实现中”的矛盾；实测 Canvas + 临时请求时显示 2，删除请求后回到 1。
3. **计划语义与无障碍**：移除了 `<button>` 包住标题/进度条的嵌套交互结构，改为独立带 `aria-expanded`/`aria-controls`/可访问名的展开按钮；进度条有 label 与 `aria-valuetext`；步骤状态增加读屏文本；焦点轮廓按内部按钮调整。
4. **键盘与确认流程**：删除二次确认出现后自动聚焦确认按钮，支持 Escape 取消并回到删除按钮；新增表单展开/收起有 `aria-expanded`，打开时聚焦首个字段，关闭/成功后回焦添加按钮；开关 pending 用 `aria-disabled` 保持可聚焦。
5. **并发与错误状态**：从单个 busy 字符串改为按操作 id 的 busy 集合，不同操作不会互相提前解锁或误清 loading；后台 SSE 刷新失败改为可自动恢复的“列表可能过期”提示，不冒充用户操作失败。表单必填字段添加 `required` 并在修正输入时清除校验提示。

未全部实现的审查建议（作为后续打磨）：浅色主题/高对比度无实拍，仅确认 token-only；部分辅助字号仍较小；slot tab label 目前固定中文；未做完整键盘遍历与触控目标尺寸审计；复制到剪贴板的实际内容未在自动验证中粘贴回会话（只验证按钮与生成逻辑/界面）。

## 8. v0.3.0：从计划变成真正由 DSH Agent 执行的任务

v0.2 的 `status/plan` 只是人工规划状态，用户指出“实现中却没有负责 Agent、无法开始/暂停”。v0.3 已把这一层补齐。

### 8.1 DSH 原生调度接口

- 工作区与 Session：`ctx.workspaceRegistry.list()` 返回工作区及 `sessionIds/getSessionHeaders()`；`ctx.sessionController.list({}, signal)` 提供标题/运行状态摘要，供 UI 选择工作区和已有 Session，或选 `new` 新会话。
- 新建 Session：`sessionController.create({ workspaceId })`，随后 `rename({sessionId,title})` 标记为 `移植 · <tool>`；创建普通 DSH Session，不绕过 app 的 preset/tool 组装。
- 投递任务：`sessionController.prompt({requestId,sessionId,mode:'queue',content:[...]} , signal)` 把完整任务提示发给负责 Agent；它收到 DSH 正常工具集，可直接调用 `port_playbook/port_project_update` 等。
- 暂停/取消：`sessionController.cancel({sessionId})` 中止当前 turn；Host 观察 `ctx.agents.get(sessionId)?.status` 与 `agent/status`，进入 idle 后把对应状态从 `pausing/cancelling` 落到 `paused/cancelled`。`resume` 对同一 Session 再 `prompt` 续作。
- 状态对账：事件 + 2 秒轮询作为 HMR/事件丢失兜底；在每次状态写入前对项目/任务 runId 做校验，避免旧会话事件覆盖其他项目。
- 目标校验：工作区存在且目录有效；已有 Session 必须属于该工作区且不是 running；同一 Session 不能被另一个活动移植任务占用。只读/禁止修改等 summary/note 约束会写入任务提示要求 Agent 遵守。

### 8.2 数据与 UI

- 持久化新增目标 `{workspaceId,workspaceTitle,workspacePath,sessionMode,sessionId}` 与执行记录 `{state,sessionId,sessionTitle,workspace...,runId,runCount,startedAt,pausedAt,completedAt,lastError,lastKnownAgentStatus}`；旧记录靠 zod 默认值补全。
- “添加移植目标”与计划展开页都出现工作区下拉、Session 来源（新建/已有）、已有 Session 下拉（标题、短 id、运行中选项禁用）；目标可保存，活动/暂停后锁定不可换。
- 每个计划执行栏显示状态、负责 Agent/Session、workspace、错误，提供开始/暂停/恢复/继续/取消/重新开始等按钮；`awaiting_review` 在 Agent 自然结束 turn 后自动出现并提示可验收。
- 新增 `port_manage targets`、HTTP `/harness-port/targets`、`/projects/target`、`/projects/control`、`/projects/delete` 与 `port_manage project_remove`（只删计划，不删除真实 Session 历史）。

### 8.3 真实运行验证（非 mock）

为验证调度链路，创建临时只读自检计划 `Harness Port Workbench Self Test · SchedulerSmoke`，摘要/证据明确禁止修改文件。

1. UI 选择 `.dsh` + 新建 Session，保存后点击开始。DSH 创建真实会话 `移植 · SchedulerSmoke`（短 id `a1af5fe`），侧栏出现该会话并显示运行；计划执行态 `running`、负责 Agent 显示新 Session 名称、按钮暂停/取消。截图 `docs/assets/scheduler-running.jpg`。
2. 点击暂停后变 `paused`，无继续运行的 turn；按钮变恢复/取消。截图 `scheduler-paused.jpg`。
3. 点击恢复后同会话再次 `running`；Agent 完成只读自检并实际通过 `port_project_update` 写入 `note=smoke-ok`，随后自动 `awaiting_review`，计划状态自动 `verifying`，按钮继续/取消。截图 `scheduler-awaiting-review.jpg`。
4. 取消后 `cancelled`，计划状态 `blocked`，出现重新开始。
5. 目标改为该工作区已有会话 `移植 · SchedulerSmoke · a1af5fe`，保存后重新开始；实际在既有 Session 中再次运行并回到 `awaiting_review`，证明“已有 Session”路径可用。过程中发现并修复了把 SessionState.active 当 busy 的 bug，现在只在 `running` 或 live Agent status==='running' 时拒绝。
6. 临时计划已用 `port_manage project_remove` 删除；真实会话历史按要求保留，作为可见验证证据。

最终保留：Notebook Edit 启用；Canvas 计划 planned/idle 1/9，目标为 `.dsh → 新建 Session`，**未启动 Canvas**；`移植 · SchedulerSmoke` 会话仅历史证据。

### 8.4 DSH 原生风格对齐

对照 `dsh-client-ui-primitives` 的 Button/Input/Switch 源码与用户截图：

- Switch 改为 DSH 精确尺寸/轨道/滑块 token/行程/过渡，并继续由 `role=switch`、`aria-checked` 驱动。
- 主/次/小按钮使用原生高度、字号、圆角、hover/disabled token；输入框/下拉/文本域使用原生 Input 的 32px/14px/边框/聚焦 token。
- 图标改用 ui-theme 文档级 `dsw-icon-<glyph>-<weight>` 原生符号（plus/trash/copy/check/chevron/play/pause/stop/refresh/agents/folder/plugin-pinwheel/project-add 等），不再自制线框。
- 全部 CSS 颜色仍为 DSH 主题 token / color-mix；0 字面色。`tsdown` 的 CSS HMR 注入改为更新已有 style 标签，避免热重载残留旧样式。
- 真实深色截图见 docs/assets/workbench-dark.jpg（包含选择好的 `.dsh → 新建 Session` 和开始按钮）。浅色仅 token-only 推断，尚未实拍。

### 8.5 边界

- 暂停是 DSH turn 协作式取消，不是保存内存/进程快照；如果某个工具明确忽略取消，需要等它到达安全点。恢复是对同一 Session 的新 turn，并依赖 Session 历史与工作区文件继续。
- 本次只启动了只读 smoke Agent，没有启动 Canvas 实现；Canvas 的完整移植仍需要真实 Agent 持续工作与验收，会消耗额度并修改代码。
- 新建 smoke 会话保留在 DSH 历史中；删除计划不会删除会话日志。

## 9. v0.3.0-beta.1 发布收尾

### 9.1 版本与包元数据

- 版本统一为 `0.3.0-beta.1`（package、lockfile、Host `VERSION`、README、CHANGELOG）。公开预发布使用 `publishConfig:{access:"public"}` 并移除 `private:true`；npm 的发布 tag 需显式 `npm publish --tag beta`（提供 `npm run publish:beta`），dry-run 证实不会仅凭 publishConfig 自动用 beta tag。
- 新增 `locale/zh.json`、`locale/en.json` 的 `meta.title/description`：说明功能、入口、开始任务会消耗额度并可能改文件、暂停是取消当前 turn、关闭插件不取消已运行 Session。按 dsh-doc 的 plugin-details 指南，可选单图 detail 省略，详情页使用本包 README fallback。
- 新增原创 `icon.svg`（36×36、透明、无文字/脚本/外链，蓝色目标框+青绿色进入箭头与圆点）。导出 `./locale/*.json` 和 `./icon`，files 白名单含 locale、icon、CHANGELOG、docs/runtime/README/LICENSE；不含 src、test、lockfile、node_modules。
- 真实 DSH Plugin Manager（中文环境）实拍确认列表行与详情页均使用新原创图标、标题、description，无 metadata diagnostic；详情页渲染 README。截图 `docs/assets/plugin-details-beta.jpg`。英文 locale JSON 经结构/内容自动测试，未切换整个 DSH UI 到英文实拍。
- 最初检查时 `sgzxs/dsh-harness-port` 尚不存在，因此先留空仓库链接；用户随后创建该 GitHub 仓库并要求发布，包清单已补真实的 `repository/homepage/bugs` URL。该 beta.1 曾发布到仓库与 npm，但随后因截图包含本地侧栏而撤回并由 beta.2 取代，见第 10 节。

### 9.2 类型、构建、代码质量

- 删除 Client 中未使用的旧 `PlanCard`（旧渲染器），将新组件恢复名 `PlanCard`；移除旧 switch 选择器及 `switchOn` 死 class；移除 `.switch` 旧 CSS 覆盖定义。
- 新增 strict `tsconfig.json`、`src/client/css.d.ts`、`npm run typecheck`、`npm run check`、`prepare`/`prepack` 生命周期。`tsc --noEmit` 通过。
- tsdown 从 0.13.5 升级到 0.23.10；旧版 `Invalid key define` warning 消失。配置迁到新 API：`deps.neverBundle` 替代 deprecated external/noExternal，`platform:"neutral"` 适配 closure 内 CJS，无 warning 构建。产物仍为 `window.__ModuleLoader__.load({id:"dsh-harness-port", factory:require=>...})`。
- Client CSS 全为 DSH token；真实 HMR 后 UI 正常，版本显示 `0.3.0-beta.1`，Canvas 仍 idle/1-of-9 未误启动。

### 9.3 调度器自动化与重启恢复实现

- 新 `lib/execution.js` 抽出 Host 与测试共用的纯状态机：live Agent idle/running 对账、时间戳/完成标志清理、无 live Agent 恢复、计划状态推进（只可进 verifying，绝不自动 done）、各状态允许的控制动作。
- Host `reconcileProject`：有 live Agent 用其 status；没有 live Agent 但持久化状态仍 in-flight 时，查询 `sessionController.state`：
  - 仍 running → 保留 in-flight 状态，仅更新观测；不会凭空把暂停意图改为运行。
  - 已 idle：running → awaiting_review，写中断说明与 completedAt；pausing → paused；cancelling → cancelled；starting 且 handoff 未确认 → failed（明确错误可重试）。
- 新 `test/execution.test.mjs` 7 项纯状态机测试；新 `test/host.test.mjs` 3 项 Host 集成测试：内存 domain、真实 `apply(ctx)`、真实 HTTP handler、假调度服务走 start→pause→resume→agent idle 事件→awaiting_review→cancel→delete；共享持久化 store 全新 Host 实例验证 running/starting 的失联恢复。新 `test/release.test.mjs` 5 项发布清单测试。
- 累计 37 项测试通过（11+2+9+7+3+5）。需要诚实区分：恢复测试是“全新 Host 实例 + 持久化 store + 无 live Agent”的自动化；没有强制退出当前 DSH Desktop 做完整进程树重启实测，以免中断当前工作会话。真实 DSH Agent 的 start/pause/resume/awaiting/cancel 曾用 SchedulerSmoke 实际验证（见第 8 节）。

### 9.4 打包与隔离安装实测

- 实际执行 `npm pack --pack-destination release --json`，生命周期 prepack/check 与 prepare/build 均成功；tarball `release/dsh-harness-port-0.3.0-beta.1.tgz`，包内仅白名单文件（无 src/test/node_modules/lockfile）。
- 使用 Desktop DSH 的 `0.3.0-rc.3` CLI 作为 Node 进程，设置全新隔离 `DSH_HOME=C:\Users\PS\.dsh\tmp\harness-release-probe\home-clean-beta1`，安装 tarball 到 `verify` profile：pnpm 添加该包与 zod 共 2 个包，profile dependencies 与 dsh.profile.bundles 均包含 `dsh-harness-port`；随后 `--profile verify --dump-config` 成功并输出 `id: harness-port / name: dsh-harness-port`。这验证发布包可干净安装并挂载，不是只验证开发目录 symlink。
- 临时隔离 DSH_HOME 仅用于测试，不修改正式 desktop profile 的安装来源。当前正式 profile 仍为本地链接开发版（已热重载 beta.1）用于本轮；若要从 tarball 安装到正式 profile，需用户确认替换安装来源。

## 10. v0.3.0-beta.2：截图隐私清理

### 10.1 问题与范围

- beta.1 的公开 `docs/assets/*.jpg` 是从完整 1764×959 DSH 窗口截取。虽然内容是插件 UI，但左侧同时包含用户的本地工作区、Session 标题列表与名字，这是不应发布的本地信息。
- 发布渠道中受影响对象：GitHub commit `f4ba636…` / tag `v0.3.0-beta.1` 的截图 blob，以及 npm `dsh-harness-port@0.3.0-beta.1` tarball 内的同批图片。README 的图片链接本身只引用 `docs/assets/`，没有把侧栏文本转写成文字。
- 修复目标：只保留居中插件内容；不可仅删链接或替换最新提交而让旧 commit/tarball 仍可访问。

### 10.2 裁切与防回归

- 用 Pillow 对被发布的 6 张 JPEG 统一裁切为 `box=(620, 30, 1324, 955)`，输出 **704×925**、JPEG quality 90、optimize，重新编码去除原始元数据。新图只含插件内容区域（含插件标题/标签页、状态卡），完全不含左侧栏；裁切后已逐张视觉检查。
- `test/release.test.mjs` 增加独立隐私回归测试：docs/assets 的图片文件名必须在白名单内，每个 JPEG 解码尺寸必须恰为 `704×925` 且小于 110 KiB；README 必须含裁切说明。发布检查从 37 项增至 **38 项**。
- README 与 CHANGELOG 说明 beta.1 因截图泄露而弃用；beta.2 运行时代码相对 beta.1 仅 `VERSION` 字符串改变，功能不变。

### 10.3 历史、包与版本处置

- 版本升至 `0.3.0-beta.2`（package/lockfile/Host VERSION/TEST/README/CHANGELOG）；重新打包 beta.2。
- Git（已实际完成）：把裁切图与 beta.2 清理合并进新的发布根提交 `c5b7408…`（父提交仍为仓库最初的 LICENSE-only commit），删除旧 tag `v0.3.0-beta.1`、创建 `v0.3.0-beta.2`，带 lease 的 force push 替换 `main`。随后验证发现 GitHub raw CDN 仍按旧 commit URL 返回缓存旧图；因此将原仓库设为私有并改名为 `sgzxs/dsh-harness-port-history-quarantine-20261217`，在原公开 URL `sgzxs/dsh-harness-port` 重建干净公开仓库并推送同一 `main` 与 `v0.3.0-beta.2`。之后旧 commit 的 GitHub HTML/API 返回 404/422，raw URL 的短暂缓存也随后返回 404；私有隔离仓库等用户自行删除。
- npm（已实际完成）：发布并校验 `dsh-harness-port@0.3.0-beta.2`（38 项检查、512 字节 SHA 摘要与官方 tarball 六个裁切图一致），把 `beta` 与 `latest` 均指向 beta.2。对 beta.1 执行 `npm deprecate` 成功（WITHDRAWN 警告）；尝试 `npm unpublish dsh-harness-port@0.3.0-beta.1 --force` 被 npm 以 403 拒绝：当前保存的是 granular access token 且绕过 2FA，不允许 unpublish。交互式 `npm login --auth-type=web` 后账号 `auth-and-writes` 仍要求认证器 OTP，用户无法完成该步，选择暂时保留弃用状态。**因此 npm 上 beta.1 的旧 tarball 仍可通过精确 URL 下载，尚未彻底删除；文档不得声称已从 npm 移除。**
- 本地 `release/dsh-harness-port-0.3.0-beta.1.tgz` 与临时完整截图均删除；最终 `release` 只保留从 registry 下载核对的 beta.2 官方 tarball 与其 SHA-256（`e0a34d…` 之前的 beta.1 已移除，beta.2 为 `d7882b…` 的 SHA-256，registry 以 SHA-512 integrity/shasum 核对）。临时隔离 DSH_HOME、注册表安装验证目录与日志均已清理。

## 11. 动态功能展示页（Unreleased）

- `docs/index.html` + `docs/showcase.css`（从原单页提取的组件语言）+ `docs/deck.css`（PPT deck 层）+ `docs/deck.js`（换页控制器），零外部字体/库；图片只引用同目录 `assets/` 的原创图标和已裁切实拍图。已部署 GitHub Pages：<https://sgzxs.github.io/dsh-harness-port/>；GitHub repo homepage 与 README 顶部链接指向该页。
- **用户反馈修正**：原先长网页连续滚动不符合期望。v2 改为 12 页全屏 PPT 式 Deck：①封面 ②四个数字 ③三个痛点 ④四步流水线 ⑤分析+路线 ⑥目标+负责 Agent ⑦任务控制 ⑧工具+原生 UI ⑨交互演示 ⑩真实运行证据 ⑪边界 ⑫总结/安装。header 导航、CTA、右侧 12 个进度圆点、底部上下页按钮都可直接跳页。
- 换页：`wheel` 监听 `preventDefault()`，整次手势只消费一次（阈值28、transition/inertia 期间 consumed，滚轮停260ms才解锁）；一次滚轮实测只前进1页，连续6个惯性事件仍只前进1页。键盘 ArrowDown/Right/PageDown/Space 下一页，ArrowUp/Left/PageUp 上一页，Home/End 首尾；触控左右滑/到边界后上下滑换页。方向感知 transition：离开页上移缩小模糊，新页从下移入放大变清晰（0.84s），旧页/新页前后类由 goTo 维护。非当前页 `aria-hidden` + `inert`，防误聚焦。 URL hash 用 replaceState 同步，支持直接深链进入某页。
- 页内动效重新设计为“每次进入新页触发”：给该页 `.reveal` 清除后再按序添加 `in`，封面逐项/统计/功能卡片按各自 `--delay` 展示；数字每次进入重新 count-up；四步流水线自动高亮；粒子网络只在封面活动时运行；旋转渐变光环/浮动标签/打字轮换保留；聚光卡片跟随指针；目标 Session 模式脉冲；工具 Switch 可点。所有动态尊重 `prefers-reduced-motion`。
- 适配：桌面 `fitActiveSlide()` 用 `inner.offsetHeight` 测量自然高度（不能用 rect，避免受父级入场缩放影响），高于可用区域时等比缩小（最小.58），并在 transition 结束时复测；1440×900 的 proof 页自动 scale(.958442)，1366×768 的 proof 缩小到约.8，demo 等也全部 fits。≤900px 移动端不缩放，active slide 可纵向滚动查看全文；修复 flex center 导致长内容顶部超出的问题（移动端 align-items:flex-start，仅 compact outro center）；dots/help 隐去，底部上下按钮保留。
- 交互状态机（明确标记为模拟、不调用真实 Agent）：默认 running，可暂停（pausing→paused）、恢复/继续（同 Session、RUN 递增）、模拟 Agent 完成当前 turn（→awaiting_review）、取消（→cancelled）、取消后重新开始、重置；同步更新 execution.json、事件日志、按钮可用性、状态节点与说明。Chrome CDP 自动点击验证：pausing/paused/running RUN#2/awaiting_review/cancelled/restart running/reset idle，全部通过。
- 截图轮播 5 张（运行、暂停、待验收、工作台、插件详情），只在 proof 页活动时自动切换并在 hover/focus 时暂停，可点 tab/前后箭头；实测 5s 后从 paused 自动切到 awaiting；工具开关演示可切换 aria-checked 与文案。复制安装命令在受限 file:// 环境会选中命令并提示 Ctrl+C。
- 验证：Chrome 158 headless via CDP（真实 Input.dispatchMouseEvent wheel）：初始12 slides/12 dots/47 reveals，初始仅9个reveal激活，其余inert；一次wheel立即从top→numbers，settle count `02/12`；连续6个wheel惯性只到why；ArrowDown→pipeline、ArrowUp→why、End→get-started、Home→top；CTA→features；header nav→proof。12页逐页验证 `ALL_FIT true`、`ALL_REVEALS true`、无横向溢出、0 JS错误。1366×768 `COMPACT_ALL_FIT true`。390×844 fresh mobile：visual/body/doc/deck/active width均390，dots/help隐藏、next/prev可用，active slide scrollHeight可滚且从顶部开始，截图确认标题不再被裁切。Chrome CDP desktop/mob screenshots用于审阅，未把含私人信息的整窗图入库。
- `test/release.test.mjs` 更新校验：展示页本地图片引用存在、禁止外链 `<img>`；`deck.css` 含 `.slide.is-active` 与 reduced-motion；`deck.js` 含 wheel监听、方向 goTo、inert；index 有12个slide section、引用 deck.css/deck.js。
- GitHub Git 传输一度 TLS 失败，使用 GitHub Git Data API 创建同样的 tree/commit 并 fast-forward `refs/heads/main`，返回 commit hash 与本地 `e2f1c54…` 完全一致；随后通过 Pages API 从 `main:/docs` 启用站点，等待 status built，HTTP 200 验证页面与 assets 可达。PPT deck 更新也通过同一 Git Data API 提交/发布到 `main`，等待 Pages 重新构建后复核在线页面、deck 资源与 HTTP 200。
