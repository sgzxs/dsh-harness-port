# DSH Harness Port Workbench

> 把其他 Agent Harness 的工具分析清楚、规划成路线，再交给 DeepSeek Harness（DSH）里的真实 Agent 执行与验收。

当前版本：**0.3.0-beta.3（Beta）**。已在 DeepSeek Harness Desktop `0.3.0-rc.3` 上完成真实 Agent 调度验证。

[在线展示页](https://sgzxs.github.io/dsh-harness-port/) · [展示页源码](docs/index.html) · [封面预览](docs/showcase-preview.png) · [GitHub](https://github.com/sgzxs/dsh-harness-port) · [npm](https://www.npmjs.com/package/dsh-harness-port)

## 面向谁

使用 DSH 的开发者、插件作者，以及希望把其他 Agent Harness 中的工具迁移到 DSH，或需要跟踪、调度这类移植任务的人。

## 它解决什么问题

跨 Harness 的工具迁移，难的不只是写代码。还需要拆清依赖边界、判断哪些部分必须重写、把计划持续推进并验证结果。Harness Port Workbench 把 **分析、计划、派发、控制、验收、工具管理** 放进同一个 DSH 原生工作台：

- **移植分析**：把工具行为、依赖信号与证据整理成可评审计划，给出自包含判断、DSH 能力映射、风险、步骤与验收清单。
- **真实执行**：把计划交给选定的 DSH 工作区里的真实 Agent，而不是只留下静态状态标签。
- **过程可控**：支持开始、暂停、恢复/继续、取消、重新开始与待验收，并可看到负责的 Session 与 Agent。
- **结果可管**：已实现工具拥有真实启用/停用开关，可删除、恢复、重新验证。

## 核心功能

### 1. 移植分析

- **`port_analyze_target`**：识别 `local`、`external-service`、`runtime-coupled`、`host-ui` 及混合耦合；输出是否可自包含、必须重实现的范围、DSH 能力映射、难度、风险和步骤。
- **`port_playbook`**：按耦合类型提供本地工具、外部服务、运行时桥接与宿主 UI 的实施方法。
- **`port_project_update`**：更新计划状态、已完成步骤与备注。

### 2. 真实 Agent 任务执行

每个移植计划绑定到 DSH 工作区与会话：

- 可选择任意已注册工作区；
- 可选择 **新建 Session** 或该工作区下的 **已有 Session**；
- 启动后显示负责 Agent、Session 标题/短 id、工作区、执行状态与最近错误；
- 新 Session 使用 DSH 默认 Agent 配置，由 `sessionController.prompt` 收到包含目标、范围、计划步骤、工作区和交付要求的任务提示。

任务执行状态：

| 状态 | 含义 |
|---|---|
| `idle` | 尚未分配 Agent |
| `starting` | 正在创建或确认 Session 并投递任务提示 |
| `running` | 负责 Agent 正在执行当前 turn |
| `pausing` | 已请求中止当前 turn，等待 Agent 空闲 |
| `paused` | Agent 已空闲，可由同一 Session 继续 |
| `awaiting_review` | Agent 完成当前 turn，等待用户验收或继续 |
| `cancelling` / `cancelled` | 正在取消 / 已终止任务 |
| `failed` | 启动、投递或中断恢复失败，可查看 `lastError` 后重试 |

- **暂停 / 取消**：通过 DSH `sessionController.cancel` 中止当前 turn。
- **恢复 / 继续**：向同一 Session 发送续作提示，不重做已完成步骤。
- **自动对账**：监听 `agent/status` 并定时对账。Agent 自然空闲后进入 `awaiting_review`，计划只推进到 `verifying`，不会自动标成 `done`。
- **重启恢复**：若持久化任务仍处于进行中，但没有 live Agent，则查询 DSH Session 状态：`running → awaiting_review`、`pausing → paused`、`cancelling → cancelled`，未确认的 `starting → failed`。
- **并发约束**：已有 Session 正在运行时会拒绝启动；一个 Session 同时只属于一个活动任务；活动或暂停期间锁定目标。

### 3. 受管工具

- DSH **插件 → 移植工具** 标签页集中展示工具与计划。
- 启用/停用会真实调用 `ctx.tools.register` 或其 disposer，改变模型可用工具表。
- 支持删除已实现工具、从内置记录恢复、登记待实现请求。
- 当前完整实现并验证的示例：**`notebook_edit`**。其他条目是计划或请求，不会自动变成可执行工具。

### 4. 原生 DSH 界面

- Switch：36×20、16px 圆形滑块、16px 行程。
- 按钮、输入框、下拉框沿用 DSH 尺寸与主题 token。
- 界面图标使用 DSH 的 `dsw-icon-*` 产品符号。
- 中英文文案、双语插件展示元数据与原创图标。
- 深色主题实拍验证；浅色主题基于同一组 DSH token。

### 5. PPT 式动态展示页

[在线展示页](https://sgzxs.github.io/dsh-harness-port/) 是一套 12 页全屏 Deck：

- 鼠标滚轮一次只换一页，触控板惯性不跳页；
- 方向键、空格、PageUp/PageDown、Home/End 可换页；
- 右侧进度圆点、页码、上一页/下一页按钮与页内 CTA 可跳页；
- 新页从下方淡入变清晰，离开页上移淡出，页内元素依次进场；
- 含数字滚动、粒子网络、四步流程、可点击的交互状态机演示；
- 桌面自动缩放到视口，小屏可在当前页内查看完整内容；
- 支持 `prefers-reduced-motion`。

## 安装

```powershell
dsh plugin --profile desktop add dsh-harness-port@0.3.0-beta.3
```

安装后打开 **插件 → 移植工具**。

## 快速上手

1. 点击 **添加移植目标** 或让 Agent 调用 `port_analyze_target` 保存分析计划；
2. 在添加表单或计划展开区选择工作区与新建/已有 Session；
3. 点击 **开始移植**，把这页计划交给负责 Agent；
4. 查看负责 Agent、执行状态与日志；可暂停、恢复、继续、取消或验收；
5. 完成的工具在 **受管工具** 中启用或停用。

## 架构

```text
DSH Plugins → 移植工具（src/client）
   │ HTTP /harness-port/*  + SSE /harness-port/events
   ▼
Host 插件（index.js）
   ├─ 分析工具 / port_project_update / port_manage
   ├─ ctx.storageDomain → tools / projects / meta
   ├─ ctx.workspaceRegistry.list()
   ├─ ctx.sessionController: list / create / rename / prompt / cancel / state
   ├─ ctx.agents.get(sessionId).status + agent/status + 周期对账
   └─ ctx.tools.register / dispose
```

| 文件 | 作用 |
|---|---|
| `index.js` | Host API、持久化、调度、工具注册 |
| `lib/execution.js` | 调度纯状态机、恢复策略、控制动作 |
| `lib/analysis.js` | 分析器与 playbooks |
| `lib/notebook.js` / `lib/notebook-tool.js` | 已验证的 Notebook Edit 实现 |
| `src/client/` | 原生风格工作台 UI 与中英文文案 |
| `docs/` | GitHub Pages 展示页与图标资源 |

## 开发与测试

```powershell
git clone https://github.com/sgzxs/dsh-harness-port.git
cd dsh-harness-port
npm install
npm run build:client
npm run typecheck
npm test
```

运行时依赖 `zod`；构建依赖 tsdown、lightningcss、typescript；React 由 DSH 客户端模块表提供。

自动化共 **38 项**：

- Notebook 核心逻辑 11 项 + 真实产物断言 2 项；
- 分析器 / playbook 9 项；
- 调度纯状态机 7 项；
- Host 集成 3 项（内存存储、真实 `apply(ctx)`、HTTP handler、模拟调度服务，覆盖 start/pause/resume/awaiting_review/cancel 与无 live Agent 的恢复）；
- 发布清单 6 项（版本导出、双语元数据、SVG 安全约束、Client 构建、展示页资源与公开发布内容检查）。

## 验证过的行为

在 DSH Desktop `0.3.0-rc.3` 上用一次只读验证任务实际创建 DSH Agent，完成：

- 新建 Session；
- 暂停与同一 Session 恢复；
- Agent 完成后实际调用 `port_project_update` 写回验证备注；
- 自动进入 `awaiting_review`；
- 取消与重新开始；
- 已有 Session 的复用；
- 热重载后注册表与计划仍在。

这些是 Beta 的功能验证，不替代你自己的验收，也不代表所有工具都能自动移植。

## Beta 边界

- 主要验证环境为 Windows + DSH Desktop `0.3.0-rc.3`；未覆盖所有 DSH 版本、操作系统、模型与工作区权限。
- 暂停是协作式取消当前 turn，不是进程/内存快照。恢复会开启新的 Agent turn，依赖同一 Session 历史与工作区现状。
- 目前只有 `notebook_edit` 是完整实现并验证的移植工具；Canvas 等计划仍是待实现规划。
- 浅色主题沿用 DSH token，未逐项实拍；高对比度与完整键盘/触屏审计仍有限。
- 对运行中任务做完整桌面重启恢复仍建议在维护窗口进一步观察；自动测试已覆盖全新 Host 实例从持久化数据恢复。

## License

MIT
