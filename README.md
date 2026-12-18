# DSH Harness Port Workbench

> 把其他 agent harness 的工具变成 DSH 自己的原生能力，并让移植任务真正交给 DSH 里的 Agent 执行。

当前版本：**0.3.0-beta.2（Beta）**。已在 DeepSeek Harness Desktop `0.3.0-rc.3` 中安装、热重载并完成真实 Agent 调度验证。`0.3.0-beta.1` 因公开截图包含本地 DSH 侧栏而弃用，并已移出 `beta`/`latest` 标签；旧 tarball 仍可能通过精确版本 URL 获取，请勿使用。

截图：[工作台与执行位置选择](docs/assets/workbench-dark.jpg) · [Plugin Manager 展示元数据与原创图标](docs/assets/plugin-details-beta.jpg) · [真实任务运行中](docs/assets/scheduler-running.jpg) · [已暂停](docs/assets/scheduler-paused.jpg) · [待验收/可继续](docs/assets/scheduler-awaiting-review.jpg)

> 隐私边界：仓库和 npm 包中的所有截图都只保留居中的插件内容区域，**已裁去 DSH 侧栏**（本地工作区与 Session 列表）。测试会强制检查公开图片的尺寸仅为插件区域，禁止再发布包含桌面侧栏的整窗截图。

**动态展示页**：[在线访问](https://sgzxs.github.io/dsh-harness-port/) · [源码 docs/index.html](docs/index.html) · [封面预览](docs/showcase-preview.png) — 12 页全屏 PPT 式 Deck：滚轮/方向键/空格/触控一次换一页，页内元素分批入场，按总—分—总讲述问题、功能、真实运行与边界，并含可交互的任务状态机演示。

## 核心能力

### 1. 分析范围与指导移植

- **`port_analyze_target`**：把来源工具的行为/依赖分类为 `local`、`external-service`、`runtime-coupled`、`host-ui` 或混合耦合，输出自包含方式、必须重实现的范围、DSH 能力映射、风险与步骤，并保存为计划。
- **`port_playbook`**：按类型返回本地工具、外部服务、运行时桥接、宿主 UI（含 Canvas）的实施指南。
- **`port_project_update`**：更新规划状态、步骤完成情况和备注。

### 2. 真正启动、暂停、恢复、取消移植任务

每个移植计划底部的执行栏绑定真实 DSH Agent：

| 状态 | 含义 |
|---|---|
| `idle` | 尚未分配 Agent，未启动 |
| `starting` | Host 正在创建/选择 Session 并投递任务提示 |
| `running` | 负责 Agent 正在执行当前 turn |
| `pausing` | 已请求取消当前 turn，等待 Agent 进入空闲 |
| `paused` | Agent 已空闲，可由同一 Session 继续 |
| `awaiting_review` | Agent 已完成当前 turn，等待用户验收或继续 |
| `cancelling` / `cancelled` | 正在取消 / 已终止当前任务 |
| `failed` | 启动、投递失败，或重启时确认未完成 handoff；显示 `lastError`，可重试 |

- **Start / 开始移植**：要求已保存工作区和 Session。`new` 模式通过 DSH `sessionController.create({workspaceId})` 新建会话、重命名为 `移植 · <tool>`，再把目标、范围、进度、工作区、自包含要求和更新要求交给该 Session 的 Agent。
- **Pause / 暂停**：调用 DSH `sessionController.cancel({sessionId})` 中止当前 turn，等待 Agent 状态回到 `idle` 后标记 `paused`。这是协作式暂停：保留 Session 历史和文件现状，不假装做了进程快照。
- **Resume / 恢复**：向同一 Session 再发续作提示，要求从已有计划和文件状态继续，不重做已完成步骤。`awaiting_review` 也可“继续”。
- **Cancel / 取消**：运行中请求 DSH 取消；已暂停/待验收直接终止任务状态，计划显示受阻。之后可用原目标“重新开始”。
- **负责 Agent 可见**：执行栏显示实际负责的 Session/Agent（Session 标题与短 id、所属 workspace、当前执行状态、最近错误、待验收提示）。新 Session 会出现在 DSH 侧栏，可在真实对话查看输出。
- **状态来自真实运行时**：监听 `agent/status` 并每 2 秒对账在途任务；Agent 进入 `idle` 后自动转 `awaiting_review`（暂停/取消意图则转 `paused`/`cancelled`），不是人工点出来的假进度。
- **重启恢复**：若持久化的任务处于 in-flight 状态但已没有 live Agent 对象，Host 会查询 DSH `sessionController.state`：Session 已空闲时，`running → awaiting_review`（附中断说明，可检查后继续）、`pausing → paused`、`cancelling → cancelled`、未确认 handoff 的 `starting → failed`。不会把失联任务永远显示成运行中，也不会自动标 done。

### 3. 创建任务时选择工作区与 Session

- “添加移植目标”表单有 **选择执行位置**：可选任意 DSH 工作区，再选择 **新建 Session** 或该工作区下已有 Session；已有列表显示标题/短 id/运行状态，并禁用正在运行的会话。
- 已有计划展开后也可选择/保存执行位置；任务进入活动、暂停或待验收后锁定目标，避免把正在工作的 Agent 换掉。
- `port_manage(action="targets")` 可列出工作区与 Session；HTTP `/harness-port/targets` 供 UI 使用。
- 任务记录持久化 `target` 与 `execution`（runId、sessionId、sessionTitle、workspace、runCount、时间戳、lastError、lastKnownAgentStatus 等）。v0.2 旧数据通过 zod 默认值兼容。

### 4. 受管移植工具管理

- DSH **插件 → 移植工具** 标签页查看受管工具与计划。
- 工具的开关真实调用 `ctx.tools.register` / disposer；删除会注销实际工具；内置 `notebook_edit` 可恢复。
- 请求卡可“复制给 Agent 指令”；`requested` 只是需求登记，不是自动生成代码。**目前唯一已实现的移植工具是 `notebook_edit`**。
- `port_manage` 支持 `list / targets / enable / disable / remove / request_add / restore_builtin / project_remove`。删除计划不删除 Session 历史。

## 视觉与 DSH 原生风格

- **Switch**：36×20 胶囊、2px padding、16×16 圆形滑块、16px 行程、120ms 过渡；轨道 `--dsw-alias-border-l3` / `--dsw-alias-brand-primary`，滑块 `--dsw-alias-switch-thumb` / `--dsw-alias-label-primary-foreground`。外观由 `aria-checked` 驱动。
- **按钮**：主按钮 36px/14px/`--dsw-radius-md`/`--dsw-alias-button-primary-fill`；小按钮 28px/12px/`--dsw-radius-sm`；次按钮透明+内描边，hover 使用 `--dsw-alias-interactive-bg-hover`。
- **输入/下拉/文本域**：32px/14px、`--dsw-alias-border-l4`、`--dsw-alias-bg-layer-1`，聚焦边框 `--dsw-alias-state-business-primary`。
- **界面图标**：引用 ui-theme 的 `dsw-icon-<glyph>-<weight>` 原生产品符号（plus/trash/copy/check/chevron/play/pause/stop/refresh/agents/folder/plugin-pinwheel/project-add 等）。
- **插件图标与展示元数据**：新增原创 `icon.svg`、`locale/en.json`、`locale/zh.json`，实际在 Plugin Manager 列出和详情页渲染验证，标题/描述无诊断；详情页省略可选 `meta.detail`，按规范回退到本 README。
- 焦点环使用 `--dsw-focus-ring-width/color`；Client CSS 颜色全部来自 DSH 主题 token（0 字面色值）。
- CSS HMR 更新已有 `<style data-plugin-css>`，修复 v0.2 热重载保留旧样式的问题。

## 发布包与安装

- 包名：`dsh-harness-port`，版本：`0.3.0-beta.2`；`publishConfig: { access: "public" }`，不再设置 `private`。npm 预发布必须显式带 `--tag beta`（或 `npm run publish:beta`），否则默认可能上 `latest`。
- 发布包只包含运行所需的预构建 Host/Client、`lib/execution.js`、patch、locale、原图标、README、CHANGELOG、LICENSE 和 docs；不包含 `src/`、`test/`、lockfile 或 `node_modules`。
- `package.json` 的 `exports` 包含 `.`、`./client`、`./notebook`、`./locale/*.json`、`./icon`、`./package.json`。
- 本地发布包：`release/dsh-harness-port-0.3.0-beta.2.tgz`。从 tarball 在全新隔离 `DSH_HOME` 的 `verify` profile 安装成功，pnpm 只安装该包与 `zod`；`dsh --profile verify --dump-config` 确认 profile 挂载 `id: harness-port / name: dsh-harness-port`。
- 发布渠道：GitHub [sgzxs/dsh-harness-port](https://github.com/sgzxs/dsh-harness-port) 的 `main` 与标签 `v0.3.0-beta.2`，以及 npm 的 `dsh-harness-port@0.3.0-beta.2`（dist-tag `beta`）。包清单已补 `repository/homepage/bugs`；后续版本用 `npm run publish:beta` 发布。

## 自动检查与真实验证

```powershell
npm install
npm run build:client   # tsdown 0.23.10，无构建 warning
npm run typecheck      # tsc --noEmit，strict
npm test               # 38 项
npm run check          # typecheck + test
npm pack               # prepack 自动 check；prepare 自动构建 Client
```

自动化覆盖 38 项：

- Notebook 核心逻辑 11 + 真实产物断言 2；
- 分析器/playbook 9；
- 纯调度状态机 7（live Agent 对账、断开/重启恢复、计划状态、控制策略、时间戳不变量）；
- 新 Host 集成测试 3：用内存 domain、真实 `apply(ctx)`、真实 HTTP handler 和假 DSH 调度服务走完 **start → pause → resume → 自然 idle → awaiting_review → cancel → delete**；并用共享持久化 store 启动全新 Host 实例，验证无 live Agent 的 `running/starting` 任务恢复；
- 发布清单 6：版本/导出/whitelist、双语元数据、SVG 安全约束、CSS token-only、Client factory bundle、公开截图仅允许 704×925 的插件内容区域。

真实 DSH 验证（实际创建 DSH Agent，而非 mock）：

1. **新建 Session 路径**：UI 选择 `.dsh` + 新建 Session，点击开始。DSH 创建真实会话 `移植 · SchedulerSmoke`（短 id `a1af5fe`），侧栏出现并进入运行；计划显示运行中、负责 Agent、暂停/取消。
2. **暂停**：点击暂停后进入已暂停，负责 Agent 仍绑定同一 Session，按钮变恢复/取消。
3. **恢复**：同一 Session 再次运行；Agent 完成只读自检后通过 `port_project_update` 实际写入 `note=smoke-ok`，随后自动 `awaiting_review`。
4. **取消**：状态变已取消、计划受阻，按钮变重新开始。
5. **已有 Session 路径**：选择该工作区已有空闲会话并重新开始，实际再次运行成功并回到待验收。调试中修复了把 Session `active` 误判 busy 的问题，现在只有 `running` 或 live Agent `running` 才拒绝。
6. **清理**：临时 SchedulerSmoke 计划已删除；真实会话 `移植 · SchedulerSmoke` 留在 DSH 历史作为证据。

> 重启恢复由自动化“新 Host 实例 + 持久化数据 + 无 live Agent”测试验证。为避免中断当前工作会话，未在本次验收中强制关闭整个 DSH Desktop 进程重启；跨版本升级恢复仍需在真实重启窗口观察。

## 当前机器持久状态

- `notebook_edit`：已启用。
- Qoder Canvas：`planned` / `execution.state=idle`，规划进度 1/9（只完成 contract 分析），**没有启动 Canvas 实现**。
- Canvas 待执行位置在验证时保存为 `.dsh → 新建 Session`；可展开更改，只有点击“开始移植”才会真正创建 Agent、消耗模型额度并可能修改工作区文件。
- 临时 SchedulerSmoke 计划已删除，保留其会话历史。

## 架构与文件

```text
DSH Plugins > 移植工具（Client bundle, src/client/index.tsx）
   │  HTTP: /state /targets /tools/* /projects/{target,control,delete}
   │  SSE:  /harness-port/events
   ▼
Host 插件（index.js）
   ├─ 分析工具 + port_project_update + port_manage
   ├─ ctx.storageDomain harness_port: tools / projects / meta
   ├─ ctx.workspaceRegistry.list() → 工作区
   ├─ ctx.sessionController: list / create / rename / prompt / cancel / state
   ├─ ctx.agents.get(sessionId).status + agent/status 事件 + 2s reconcile
   ├─ lib/execution.js: 纯状态转换 / 重启恢复策略（Host 与测试共用）
   └─ 受管工具 ctx.tools.register / dispose
```

关键文件：`index.js`（Host API）、`lib/execution.js`（调度纯状态机）、`lib/analysis.js`（分析器与 playbooks）、`lib/notebook.js` + `lib/notebook-tool.js`（已验证移植工具）、`src/client/index.tsx` + `Workbench.module.css` + `locales.ts`（UI）。完整技术记录见 [docs/FEASIBILITY.md](docs/FEASIBILITY.md)，变更见 [CHANGELOG.md](CHANGELOG.md)。

运行时依赖仅 `zod`；构建依赖 tsdown/lightningcss/typescript；React 由 DSH 浏览器模块表提供。

## Beta 边界

- 主要验证环境：Windows + DSH `0.3.0-rc.3`；其他操作系统、其他 DSH 版本、不同模型/预设组合、只读工作区未全覆盖。
- 浅色主题仅确认全部 token 化，未实拍；未做完整键盘/高对比度/触屏审计。
- 暂停是协作式取消 DSH turn，不是冻结内存或进程快照；恢复发送新 turn，依赖同一 Session 与工作区现状。
- 只有 `notebook_edit` 是已实现工具；移植计划/请求不会凭空变成可执行代码。Canvas 仍是未启动计划。
- 实际 npm 发布、远程 Git 仓库创建不在本次自动操作内；tarball 已生成，可先本地/内测分发。
