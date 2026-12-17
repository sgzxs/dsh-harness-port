window.__ModuleLoader__.load({
	id: "dsh-harness-port",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		// src/client/locales.ts
		const zh = {
			"tab.label": "移植工具",
			"hero.eyebrow": "DSH HARNESS PORT WORKBENCH",
			"hero.title": "移植工作台",
			"hero.subtitle": "把其他 harness 的工具变成 DSH 自己的原生能力：先分析真正需要重实现的边界，再实现、验证和管理启停。",
			"hero.add": "添加移植目标",
			"stats.enabled": "已启用",
			"stats.disabled": "已停用",
			"stats.requested": "待实现",
			"stats.plans": "分析计划",
			"error.title": "操作没有完成",
			"error.retry": "重试",
			"loading": "正在读取移植注册表…",
			"section.tools": "受管移植工具",
			"section.toolsHint": "启停会真实注册或移除对应的 DSH 工具，不只是改一个标签。",
			"section.plans": "分析与移植计划",
			"section.plansHint": "由 agent 调用 port_analyze_target 生成；展开可查看范围、风险和步骤进度。",
			"tool.enabled": "已启用",
			"tool.disabled": "已停用",
			"tool.requested": "待分析 / 待实现",
			"tool.verified": "已验证",
			"tool.unverified": "未验证",
			"tool.noTool": "尚未提供 DSH 工具",
			"tool.delete": "删除",
			"tool.deleteConfirm": "确认删除",
			"tool.cancel": "取消",
			"tool.deleteHint": "删除注册并从模型工具中移除；内置 notebook_edit 可从“添加移植目标”恢复。",
			"tool.requestHint": "仅登记需求，不会自动开始移植。复制指令交给 Agent，由它分析、实现并验证后再启用。",
			"empty.tools.title": "注册表里还没有工具",
			"empty.tools.body": "点击“添加移植目标”记录想从其他 harness 移植的工具；也可以恢复内置的 notebook_edit 示例。",
			"empty.plans.title": "还没有分析计划",
			"empty.plans.body": "让 agent 调用 port_analyze_target，例如分析 Qoder Canvas 真正依赖哪些宿主能力。",
			"category.local": "本地自包含",
			"category.external-service": "外部服务",
			"category.runtime-coupled": "运行时耦合",
			"category.host-ui": "宿主 UI 耦合",
			"category.hybrid": "混合耦合",
			"category.unclassified": "待分析",
			"plan.emptyBody": "暂无说明",
			"plan.complexity": "复杂度",
			"plan.signals": "依赖信号",
			"plan.steps": "移植步骤",
			"plan.verdict": "自包含判定",
			"plan.evidence": "证据",
			"plan.note": "备注",
			"plan.progress": "完成进度",
			"complexity.low": "低",
			"complexity.medium": "中",
			"complexity.high": "高",
			"status.planned": "已规划",
			"status.in-progress": "实现中",
			"status.verifying": "验证中",
			"status.done": "已完成",
			"status.blocked": "受阻",
			"add.title": "添加一个想移植的工具",
			"add.subtitle": "这里只登记“待分析 / 待实现”请求，不会自动启动实现。添加后复制指令给 Agent，由它分析、实现并接入真实 DSH 工具。",
			"add.harness": "来源 harness",
			"add.harnessPlaceholder": "例如 Qoder CN 0.6.8",
			"add.tool": "目标工具名",
			"add.toolPlaceholder": "例如 Canvas 或 NotebookEdit",
			"add.summary": "它做什么",
			"add.summaryPlaceholder": "可选：描述输入、输出和用户可见效果",
			"add.category": "初步分类",
			"add.notes": "补充说明",
			"add.notesPlaceholder": "可选：想移植的原因、关注点或验收目标",
			"add.submit": "登记移植请求",
			"add.submitting": "正在登记…",
			"add.cancel": "收起",
			"add.validation": "请填写来源 harness 和目标工具名。",
			"add.restore": "恢复内置 notebook_edit",
			"add.restoreHint": "重新注册只读状态下的已验证示例工具。",
			"notice.enabled": "已启用并注册到当前 DSH 工具表。",
			"notice.disabled": "已停用，模型不再看到对应工具。",
			"notice.removed": "已从注册表删除并移除工具注册。",
			"notice.requested": "移植请求已登记（仅记录需求，不会自动启动实现）；可在请求卡复制给 Agent 的指令。",
			"notice.restored": "已恢复并启用内置 notebook_edit。",
			"notice.copied": "已复制给 Agent 的指令；粘贴到会话即可继续。",
			"notice.copyFailed": "复制失败，请重试或手动告知 Agent 请求的工具与来源。",
			"error.stale": "实时刷新暂时失败，当前列表可能不是最新。",
			"tool.copyPrompt": "复制给 Agent 指令",
			"tool.copied": "已复制指令",
			"a11y.togglePlan": "展开或收起移植计划",
			"plan.stepDone": "已完成",
			"plan.stepPending": "未完成",
			"add.restoring": "正在恢复…",
			"a11y.toggleTool": "启用或停用移植工具",
			"a11y.removeTool": "删除移植工具",
			"a11y.openAdd": "添加移植目标",
			"a11y.refresh": "刷新注册表",
			"target.label": "执行位置",
			"target.addTitle": "选择执行位置",
			"target.none": "未设置",
			"target.workspace": "工作区",
			"target.chooseWorkspace": "选择工作区…",
			"target.chooseWorkspaceHint": "先选择工作区，再决定在该工作区下新建 Session 还是使用已有 Session。",
			"target.missingDir": "目录缺失",
			"target.sessionMode": "Session 来源",
			"target.newSession": "新建 Session",
			"target.existingSession": "已有 Session",
			"target.session": "选择 Session",
			"target.chooseSession": "选择 Session…",
			"target.untitled": "未命名 Session",
			"target.running": "运行中",
			"target.noSessions": "该工作区下没有可用的已有 Session，请选择“新建 Session”",
			"target.unavailable": "当前无法读取 DSH 工作区或 Session 列表。",
			"target.title": "执行位置（工作区与负责 Session）",
			"target.save": "保存执行位置",
			"target.saving": "正在保存…",
			"target.current": "当前",
			"target.notSet": "尚未设置",
			"add.validationTarget": "请选择工作区；如果使用已有 Session，还需要选择具体 Session。",
			"exec.idle": "未启动",
			"exec.starting": "正在启动",
			"exec.running": "运行中",
			"exec.pausing": "正在暂停",
			"exec.paused": "已暂停",
			"exec.cancelling": "正在取消",
			"exec.cancelled": "已取消",
			"exec.awaitingReview": "待验收 / 可继续",
			"exec.failed": "启动失败",
			"exec.agent": "负责 Agent",
			"exec.sessionAgent": "Session Agent",
			"exec.noAgent": "尚未分配 — 点击“开始移植”后才会派出 DSH Agent",
			"exec.awaitingHint": "负责 Agent 已完成当前 turn，等待你验收或让它继续。",
			"exec.lastError": "最近错误",
			"exec.start": "开始移植",
			"exec.restart": "重新开始",
			"exec.resume": "恢复",
			"exec.continue": "继续",
			"exec.pause": "暂停",
			"exec.cancel": "取消",
			"exec.working": "处理中…",
			"exec.targetRequired": "请先展开计划，选择并保存工作区和 Session，才能开始移植。",
			"notice.starting": "已向负责 Agent 发出启动指令，正在更新执行状态。",
			"notice.pauseRequested": "已请求暂停；等待负责 Agent 结束当前 turn 后进入已暂停。",
			"notice.resuming": "已向负责 Agent 发出继续指令。",
			"notice.cancelRequested": "已请求取消当前任务。",
			"notice.targetSaved": "执行位置已保存；开始移植时将使用该工作区与 Session。",
			"exec.session": "Session"
		};
		const en = {
			"tab.label": "Tool port",
			"hero.eyebrow": "DSH HARNESS PORT WORKBENCH",
			"hero.title": "Port Workbench",
			"hero.subtitle": "Turn tools from other harnesses into native DSH capabilities: analyze what must be rebuilt, deliver it, verify it, then enable or disable it.",
			"hero.add": "Add target tool",
			"stats.enabled": "Enabled",
			"stats.disabled": "Disabled",
			"stats.requested": "Pending",
			"stats.plans": "Plans",
			"error.title": "Operation failed",
			"error.retry": "Retry",
			"loading": "Reading the port registry…",
			"section.tools": "Managed ported tools",
			"section.toolsHint": "Enable/disable really registers or removes the DSH tool, not just a label.",
			"section.plans": "Analysis & migration plans",
			"section.plansHint": "Created by the agent with port_analyze_target. Expand to inspect scope, risks and progress.",
			"tool.enabled": "Enabled",
			"tool.disabled": "Disabled",
			"tool.requested": "Requested",
			"tool.verified": "Verified",
			"tool.unverified": "Unverified",
			"tool.noTool": "No DSH tool yet",
			"tool.delete": "Delete",
			"tool.deleteConfirm": "Confirm delete",
			"tool.cancel": "Cancel",
			"tool.deleteHint": "Delete the registry entry and unregister its model tool. The bundled notebook_edit example can be restored from Add target tool.",
			"tool.requestHint": "Registration only; porting does not start automatically. Copy the instructions to the agent, implement and verify, then enable.",
			"empty.tools.title": "No ports registered",
			"empty.tools.body": "Use Add target tool to request a port, or restore the bundled notebook_edit example.",
			"empty.plans.title": "No analysis plans yet",
			"empty.plans.body": "Ask the agent to call port_analyze_target, for example to analyze which host capabilities Qoder Canvas actually needs.",
			"category.local": "Local & self-contained",
			"category.external-service": "External service",
			"category.runtime-coupled": "Runtime-coupled",
			"category.host-ui": "Host UI-coupled",
			"category.hybrid": "Hybrid",
			"category.unclassified": "Unclassified",
			"plan.emptyBody": "No summary",
			"plan.complexity": "Complexity",
			"plan.signals": "Signals",
			"plan.steps": "Port steps",
			"plan.verdict": "Self-contained verdict",
			"plan.evidence": "Evidence",
			"plan.note": "Note",
			"plan.progress": "Progress",
			"complexity.low": "Low",
			"complexity.medium": "Medium",
			"complexity.high": "High",
			"status.planned": "Planned",
			"status.in-progress": "In progress",
			"status.verifying": "Verifying",
			"status.done": "Done",
			"status.blocked": "Blocked",
			"add.title": "Add a tool to port",
			"add.subtitle": "This only records a pending request; it does not start implementation. Copy the generated instructions to the agent, then implement and verify before enabling.",
			"add.harness": "Source harness",
			"add.harnessPlaceholder": "e.g. Qoder CN 0.6.8",
			"add.tool": "Target tool name",
			"add.toolPlaceholder": "e.g. Canvas or NotebookEdit",
			"add.summary": "What it does",
			"add.summaryPlaceholder": "Optional: inputs, outputs and user-visible effect",
			"add.category": "Preliminary category",
			"add.notes": "Notes",
			"add.notesPlaceholder": "Optional: why port it, concerns or acceptance goals",
			"add.submit": "Record port request",
			"add.submitting": "Recording…",
			"add.cancel": "Close",
			"add.validation": "Source harness and target tool name are required.",
			"add.restore": "Restore bundled notebook_edit",
			"add.restoreHint": "Re-register the verified example as an enabled managed tool.",
			"notice.enabled": "Enabled and registered in the live DSH tool table.",
			"notice.disabled": "Disabled; the model no longer sees the tool.",
			"notice.removed": "Removed from the registry and unregistered.",
			"notice.requested": "Port request recorded only; implementation did not start. Use the card to copy agent instructions.",
			"notice.restored": "Restored and enabled bundled notebook_edit.",
			"notice.copied": "Agent instructions copied. Paste them into a conversation to continue.",
			"notice.copyFailed": "Copy failed. Retry or tell the agent the requested harness and tool manually.",
			"error.stale": "Live refresh failed temporarily; the list may be out of date.",
			"tool.copyPrompt": "Copy agent instructions",
			"tool.copied": "Instructions copied",
			"a11y.togglePlan": "Expand or collapse migration plan",
			"plan.stepDone": "Completed",
			"plan.stepPending": "Not completed",
			"add.restoring": "Restoring…",
			"a11y.toggleTool": "Enable or disable ported tool",
			"a11y.removeTool": "Delete ported tool",
			"a11y.openAdd": "Add target tool",
			"a11y.refresh": "Refresh registry",
			"target.label": "Execution location",
			"target.addTitle": "Choose execution location",
			"target.none": "Not set",
			"target.workspace": "Workspace",
			"target.chooseWorkspace": "Choose a workspace…",
			"target.chooseWorkspaceHint": "Choose a workspace first, then use a new Session there or an existing Session.",
			"target.missingDir": "directory missing",
			"target.sessionMode": "Session source",
			"target.newSession": "New Session",
			"target.existingSession": "Existing Session",
			"target.session": "Choose Session",
			"target.chooseSession": "Choose a Session…",
			"target.untitled": "Untitled Session",
			"target.running": "running",
			"target.noSessions": "No existing idle Session in this workspace; choose New Session",
			"target.unavailable": "DSH workspaces or sessions are unavailable right now.",
			"target.title": "Execution location (workspace and responsible Session)",
			"target.save": "Save location",
			"target.saving": "Saving…",
			"target.current": "Current",
			"target.notSet": "Not set",
			"add.validationTarget": "Choose a workspace, and choose a concrete Session when using an existing one.",
			"exec.idle": "Not started",
			"exec.starting": "Starting",
			"exec.running": "Running",
			"exec.pausing": "Pausing",
			"exec.paused": "Paused",
			"exec.cancelling": "Cancelling",
			"exec.cancelled": "Cancelled",
			"exec.awaitingReview": "Awaiting review / resumable",
			"exec.failed": "Start failed",
			"exec.agent": "Responsible agent",
			"exec.sessionAgent": "Session Agent",
			"exec.noAgent": "Not assigned yet — an Agent is dispatched only after Start.",
			"exec.awaitingHint": "The assigned Agent finished its current turn and is waiting for review or another instruction.",
			"exec.lastError": "Last error",
			"exec.start": "Start port",
			"exec.restart": "Restart",
			"exec.resume": "Resume",
			"exec.continue": "Continue",
			"exec.pause": "Pause",
			"exec.cancel": "Cancel",
			"exec.working": "Working…",
			"exec.targetRequired": "Expand the plan and save a workspace and Session before starting.",
			"notice.starting": "Start instructions sent to the responsible Agent; refreshing execution state.",
			"notice.pauseRequested": "Pause requested; waiting for the Agent to finish the current turn.",
			"notice.resuming": "Resume instructions sent to the responsible Agent.",
			"notice.cancelRequested": "Cancellation of the current task was requested.",
			"notice.targetSaved": "Execution location saved; Start will use this workspace and Session.",
			"exec.session": "Session"
		};
		// \0dsh-hp-css:C:\Users\PS\.dsh\plugins\dsh-harness-port\src\client\Workbench.module.css.mjs
		const css = "._8rjvJW_root{box-sizing:border-box;background:var(--dsw-alias-bg-base);width:100%;height:100%;color:var(--dsw-alias-label-primary);padding:28px clamp(18px,4vw,46px) 64px;font-family:inherit;font-size:13px;line-height:1.5;overflow-y:auto}._8rjvJW_root *,._8rjvJW_root :before,._8rjvJW_root :after{box-sizing:border-box}._8rjvJW_hero{justify-content:space-between;align-items:flex-start;gap:24px;max-width:1080px;margin:0 auto 24px;display:flex}._8rjvJW_heroCopy{max-width:760px}._8rjvJW_eyebrow{color:var(--dsw-alias-brand-primary);letter-spacing:.115em;align-items:center;gap:9px;font-size:11px;font-weight:600;display:flex}._8rjvJW_version{border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);letter-spacing:.02em;border-radius:999px;padding:1px 7px;font-size:10.5px;font-weight:500}._8rjvJW_title{letter-spacing:-.02em;margin:10px 0;font-size:30px;font-weight:600;line-height:1.2}._8rjvJW_subtitle{max-width:720px;color:var(--dsw-alias-label-secondary);margin:0;font-size:13.5px;line-height:1.75}._8rjvJW_primaryButton,._8rjvJW_secondaryButton,._8rjvJW_dangerButton,._8rjvJW_ghostDanger,._8rjvJW_linkButton,._8rjvJW_iconButton{font:inherit;cursor:pointer;border-radius:9px;transition:background .14s,border-color .14s,color .14s,opacity .14s}._8rjvJW_primaryButton{white-space:nowrap;color:var(--dsw-alias-bg-base);background:var(--dsw-alias-brand-primary);border:none;justify-content:center;align-items:center;gap:7px;padding:9px 15px;font-size:12.5px;font-weight:600;display:inline-flex}._8rjvJW_primaryButton:hover:not(:disabled){filter:brightness(1.06)}._8rjvJW_primaryButton:disabled,._8rjvJW_secondaryButton:disabled,._8rjvJW_dangerButton:disabled,._8rjvJW_ghostDanger:disabled,._8rjvJW_linkButton:disabled,._8rjvJW_iconButton:disabled{opacity:.5;cursor:default}._8rjvJW_secondaryButton{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);padding:6px 11px;font-size:12px}._8rjvJW_secondaryButton:hover:not(:disabled){border-color:var(--dsw-alias-border-l2)}._8rjvJW_dangerButton{border:1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-bg-base);padding:6px 11px;font-size:12px;font-weight:600}._8rjvJW_ghostDanger{color:var(--dsw-alias-label-secondary);background:0 0;border:1px solid #0000;align-items:center;gap:5px;padding:6px 8px;font-size:12px;display:inline-flex}._8rjvJW_linkButton{color:var(--dsw-alias-brand-primary);text-underline-offset:3px;background:0 0;border:none;padding:2px 4px;font-size:12px;font-weight:600;text-decoration:underline}._8rjvJW_iconButton{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);width:30px;height:30px;color:var(--dsw-alias-label-secondary);font-size:20px;line-height:1}._8rjvJW_statsGrid{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;max-width:1080px;margin:0 auto 20px;display:grid}._8rjvJW_statCard{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:12px;align-items:baseline;gap:9px;padding:14px 16px;display:flex}._8rjvJW_statEnabled{border-color:color-mix(in srgb, var(--dsw-alias-state-success-primary) 32%, var(--dsw-alias-border-l1))}._8rjvJW_statValue{letter-spacing:-.02em;font-variant-numeric:tabular-nums;font-size:24px;font-weight:600;line-height:1.1}._8rjvJW_statEnabled ._8rjvJW_statValue{color:var(--dsw-alias-state-success-primary)}._8rjvJW_statLabel{color:var(--dsw-alias-label-secondary);font-size:12px}._8rjvJW_noticeBanner,._8rjvJW_errorBanner,._8rjvJW_staleBanner{border-radius:10px;align-items:center;gap:9px;max-width:1080px;margin:0 auto 16px;padding:10px 14px;font-size:12.5px;line-height:1.55;display:flex}._8rjvJW_noticeBanner{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 9%, var(--dsw-alias-bg-layer-1));border:1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 25%, transparent)}._8rjvJW_noticeIcon{display:inline-flex}._8rjvJW_errorBanner{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1));border:1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 28%, transparent);justify-content:space-between}._8rjvJW_staleBanner{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, var(--dsw-alias-bg-layer-1));border:1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 26%, transparent);justify-content:space-between}._8rjvJW_addPanel{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:14px;max-width:1080px;margin:0 auto 24px;padding:20px 22px}._8rjvJW_addHeader{justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:16px;display:flex}._8rjvJW_addTitle{margin:0 0 4px;font-size:16px;font-weight:600}._8rjvJW_addSubtitle{color:var(--dsw-alias-label-secondary);margin:0;font-size:12.5px;line-height:1.65}._8rjvJW_formGrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;display:grid}._8rjvJW_field{flex-direction:column;gap:6px;min-width:0;display:flex}._8rjvJW_field b{color:var(--dsw-alias-state-error-primary);font-weight:600}._8rjvJW_fieldWide{grid-column:1/-1}._8rjvJW_field input,._8rjvJW_field textarea,._8rjvJW_field select{width:100%;font:inherit;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);resize:vertical;border-radius:8px;padding:8px 10px;font-size:12.5px}._8rjvJW_addFooter{flex-wrap:wrap;align-items:center;gap:9px;margin-top:16px;display:flex}._8rjvJW_restoreBox{text-align:right;flex-direction:column;align-items:flex-end;gap:2px;max-width:310px;margin-left:auto;display:flex}._8rjvJW_restoreBox span{color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.45}._8rjvJW_section{max-width:1080px;margin:0 auto 30px}._8rjvJW_sectionHead{justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:12px;display:flex}._8rjvJW_sectionTitle{letter-spacing:-.005em;align-items:center;gap:8px;margin:0 0 4px;font-size:16px;font-weight:600;display:flex}._8rjvJW_count{background:var(--dsw-alias-bg-layer-2);min-width:22px;height:20px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;border-radius:999px;justify-content:center;align-items:center;padding:0 7px;font-size:11px;font-weight:500;display:inline-flex}._8rjvJW_sectionHint{color:var(--dsw-alias-label-secondary);margin:0;font-size:12px;line-height:1.6}._8rjvJW_toolList,._8rjvJW_planList{flex-direction:column;gap:10px;display:flex}._8rjvJW_toolCard{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:14px;justify-content:space-between;align-items:center;gap:20px;padding:18px 20px;transition:border-color .14s,background .14s;display:flex}._8rjvJW_toolCard:hover{border-color:var(--dsw-alias-border-l2)}._8rjvJW_toolCardRequested{background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 3%, var(--dsw-alias-bg-layer-1));border-style:dashed}._8rjvJW_toolMain{flex:1;align-items:flex-start;gap:13px;min-width:0;display:flex}._8rjvJW_toolIcon{background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);width:40px;height:40px;color:var(--dsw-alias-label-secondary);border-radius:11px;flex:0 0 40px;justify-content:center;align-items:center;display:inline-flex}._8rjvJW_toolIconActive{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 28%, var(--dsw-alias-border-l1));background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-1))}._8rjvJW_toolBody{flex:1;min-width:0}._8rjvJW_toolTitleRow{flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:5px;display:flex}._8rjvJW_toolName{margin:0;font-size:15px;font-weight:600;line-height:1.35}._8rjvJW_statusBadge{border:1px solid #0000;border-radius:999px;align-items:center;gap:5px;height:22px;padding:0 8px;font-size:11px;font-weight:600;line-height:1;display:inline-flex}._8rjvJW_statusDot{background:currentColor;border-radius:50%;width:5px;height:5px}._8rjvJW_statusEnabled{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 11%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-state-success-primary) 22%, transparent)}._8rjvJW_statusDisabled{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1)}._8rjvJW_statusRequested{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 24%, transparent)}._8rjvJW_verifiedBadge{color:var(--dsw-alias-state-success-primary);align-items:center;gap:3px;font-size:11px;font-weight:500;display:inline-flex}._8rjvJW_toolSummary{color:var(--dsw-alias-label-secondary);margin:0 0 9px;font-size:12.5px;line-height:1.65}._8rjvJW_metaRow{color:var(--dsw-alias-label-secondary);flex-wrap:wrap;align-items:center;gap:6px;font-size:11.5px;display:flex}._8rjvJW_metaRow svg{opacity:.55;flex:none}._8rjvJW_sourceTag{background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary);border-radius:5px;padding:2px 7px;font-size:11px;font-weight:500}._8rjvJW_sourceTool{color:var(--dsw-alias-label-primary)}._8rjvJW_toolCode{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);color:var(--dsw-alias-brand-primary);border-radius:5px;padding:2px 7px;font-family:Cascadia Code,Consolas,ui-monospace,monospace;font-size:11px}._8rjvJW_mutedSmall{color:var(--dsw-alias-label-secondary);font-size:11px}._8rjvJW_toolFoot{flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px;display:flex}._8rjvJW_categoryChip{white-space:nowrap;border:1px solid #0000;border-radius:999px;align-items:center;padding:2px 8px;font-size:10.5px;font-weight:500;line-height:1.5;display:inline-flex}._8rjvJW_catLocal{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent)}._8rjvJW_catExternal{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent)}._8rjvJW_catRuntime{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 11%, transparent)}._8rjvJW_catHostUi{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l2)}._8rjvJW_catHybrid{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 7%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 25%, transparent)}._8rjvJW_catUnclassified{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1)}._8rjvJW_toolNote{text-overflow:ellipsis;white-space:nowrap;min-width:0;max-width:390px;color:var(--dsw-alias-label-secondary);font-size:11px;overflow:hidden}._8rjvJW_idText{color:var(--dsw-alias-label-secondary);opacity:.72;margin-left:auto;font-family:Cascadia Code,Consolas,ui-monospace,monospace;font-size:10.5px}._8rjvJW_toolActions{flex:none;justify-content:flex-end;align-items:center;gap:16px;display:flex}._8rjvJW_toggleWrap{align-items:center;gap:8px;display:flex}._8rjvJW_confirmBox{flex-direction:column;align-items:flex-end;gap:4px;max-width:265px;display:flex}._8rjvJW_confirmButtons{align-items:center;gap:5px;display:flex}._8rjvJW_confirmHint{color:var(--dsw-alias-label-secondary);text-align:right;font-size:10.5px;line-height:1.45}._8rjvJW_requestSide{max-width:250px;color:var(--dsw-alias-label-secondary);text-align:right;flex-direction:column;flex:none;align-items:flex-end;gap:8px;font-size:11.5px;line-height:1.55;display:flex}._8rjvJW_requestActions{flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:6px;display:flex}._8rjvJW_copyButton{border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 28%, transparent);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent);color:var(--dsw-alias-brand-primary);font:inherit;cursor:pointer;border-radius:7px;align-items:center;gap:5px;padding:5px 9px;font-size:11.5px;font-weight:500;display:inline-flex}._8rjvJW_planCard{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:14px;transition:border-color .14s;overflow:hidden}._8rjvJW_planCard:hover{border-color:var(--dsw-alias-border-l2)}._8rjvJW_planHead{width:100%;color:inherit;text-align:left;background:0 0;border:none;grid-template-columns:minmax(0,1fr) 176px auto;align-items:center;gap:22px;padding:16px 18px;display:grid}._8rjvJW_planToggle{width:32px;height:32px;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:1px solid #0000;border-radius:8px;justify-content:center;align-items:center;padding:0;display:inline-flex}._8rjvJW_planToggle:hover{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1)}._8rjvJW_root ._8rjvJW_planToggle:focus-visible{outline-offset:-2px}._8rjvJW_planHeading{align-items:center;gap:11px;min-width:0;display:flex}._8rjvJW_planGlyph{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, var(--dsw-alias-bg-layer-2));width:34px;height:34px;color:var(--dsw-alias-brand-primary);border-radius:9px;flex:0 0 34px;justify-content:center;align-items:center;display:inline-flex}._8rjvJW_planTitleBlock{min-width:0}._8rjvJW_planTitleRow{flex-wrap:wrap;align-items:center;gap:7px;display:flex}._8rjvJW_planTitleRow h3{margin:0;font-size:13.5px;font-weight:600;line-height:1.45}._8rjvJW_planStatus{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);border-radius:999px;align-items:center;padding:1px 7px;font-size:10.5px;font-weight:500;display:inline-flex}._8rjvJW_planStatusPlanned{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2)}._8rjvJW_planStatusProgress{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent)}._8rjvJW_planStatusVerifying{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 11%, transparent)}._8rjvJW_planStatusDone{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 11%, transparent)}._8rjvJW_planStatusBlocked{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent)}._8rjvJW_planSubRow{flex-wrap:wrap;align-items:center;gap:9px;margin-top:6px;display:flex}._8rjvJW_metaText{color:var(--dsw-alias-label-secondary);font-size:11px}._8rjvJW_planProgress{min-width:0}._8rjvJW_progressLabel{color:var(--dsw-alias-label-secondary);justify-content:space-between;gap:8px;margin-bottom:5px;font-size:10.5px;display:flex}._8rjvJW_progressTrack{background:var(--dsw-alias-bg-layer-2);border-radius:999px;height:5px;overflow:hidden}._8rjvJW_progressFill{border-radius:inherit;background:var(--dsw-alias-brand-primary);height:100%;transition:width .22s}._8rjvJW_chevron{color:var(--dsw-alias-label-secondary);transition:transform .16s}._8rjvJW_chevronOpen{transform:rotate(180deg)}._8rjvJW_planDetails{border-top:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 38%, transparent);padding:16px 20px 20px 63px}._8rjvJW_verdict{color:var(--dsw-alias-label-primary);margin:0 0 8px;font-size:12.5px;line-height:1.7}._8rjvJW_verdict strong,._8rjvJW_planNote strong{color:var(--dsw-alias-label-secondary);font-weight:600}._8rjvJW_planSummary{max-width:72ch;color:var(--dsw-alias-label-secondary);margin:0 0 15px;font-size:12.5px;line-height:1.65}._8rjvJW_detailGrid{grid-template-columns:minmax(0,1fr) 190px;gap:18px;margin-bottom:15px;display:grid}._8rjvJW_detailLabel{color:var(--dsw-alias-label-secondary);letter-spacing:.015em;margin:0 0 7px;font-size:11px;font-weight:600}._8rjvJW_detailValue{color:var(--dsw-alias-label-primary);font-size:12px;line-height:1.55}._8rjvJW_signalWrap{flex-wrap:wrap;align-items:center;gap:5px;display:flex}._8rjvJW_signal{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);border-radius:5px;padding:2px 6px;font-family:Cascadia Code,Consolas,ui-monospace,monospace;font-size:10.5px}._8rjvJW_stepList{gap:5px;margin:0 0 13px;padding:0;list-style:none;display:grid}._8rjvJW_stepItem{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:8px;align-items:center;gap:8px;padding:6px 9px;display:flex}._8rjvJW_stepMark{border:1px solid var(--dsw-alias-border-l2);color:#0000;border-radius:50%;flex:0 0 17px;justify-content:center;align-items:center;width:17px;height:17px;display:inline-flex}._8rjvJW_stepDone ._8rjvJW_stepMark{color:var(--dsw-alias-bg-base);border-color:var(--dsw-alias-state-success-primary);background:var(--dsw-alias-state-success-primary)}._8rjvJW_stepTitle{color:var(--dsw-alias-label-primary);flex:1;font-size:12px}._8rjvJW_stepDone ._8rjvJW_stepTitle{color:var(--dsw-alias-label-secondary)}._8rjvJW_stepId{color:var(--dsw-alias-label-secondary);opacity:.78;font-family:Cascadia Code,Consolas,ui-monospace,monospace;font-size:10px}._8rjvJW_planNote{color:var(--dsw-alias-label-secondary);word-break:break-word;margin:8px 0 0;font-size:11.5px;line-height:1.65}._8rjvJW_emptyState{text-align:center;border:1px dashed var(--dsw-alias-border-l2);background:color-mix(in srgb, var(--dsw-alias-bg-layer-1) 68%, transparent);border-radius:14px;padding:28px 24px}._8rjvJW_emptyTitle{color:var(--dsw-alias-label-primary);margin-bottom:5px;font-size:13px;font-weight:600}._8rjvJW_emptyState p{max-width:600px;color:var(--dsw-alias-label-secondary);margin:0 auto;font-size:12px;line-height:1.7}._8rjvJW_loading{max-width:1080px;color:var(--dsw-alias-label-secondary);margin:0 auto 14px;padding:50px 0;font-size:13px}._8rjvJW_loadingError{border:1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 28%, transparent);background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1));max-width:1080px;color:var(--dsw-alias-state-error-primary);border-radius:10px;margin:0 auto 12px;padding:12px 14px;font-size:12.5px}@media (width<=800px){._8rjvJW_root{padding:22px 16px 48px}._8rjvJW_hero{flex-direction:column;gap:14px}._8rjvJW_title{font-size:26px}._8rjvJW_statsGrid{grid-template-columns:repeat(2,minmax(0,1fr))}._8rjvJW_formGrid{grid-template-columns:1fr}._8rjvJW_fieldWide{grid-column:auto}._8rjvJW_restoreBox{text-align:left;flex:100%;align-items:flex-start;max-width:none;margin-left:0}._8rjvJW_toolCard{flex-direction:column;align-items:stretch;gap:14px}._8rjvJW_toolActions{border-top:1px solid var(--dsw-alias-border-l1);justify-content:space-between;padding-top:12px}._8rjvJW_confirmHint{text-align:left}._8rjvJW_confirmBox{align-items:flex-start;max-width:none}._8rjvJW_requestSide{text-align:left;align-items:flex-start;max-width:none}._8rjvJW_requestActions{justify-content:flex-start}._8rjvJW_planHead{grid-template-columns:minmax(0,1fr) auto;gap:12px 14px}._8rjvJW_planProgress{grid-area:2/1/auto/-1}._8rjvJW_planDetails{padding:14px 16px 18px}._8rjvJW_detailGrid{grid-template-columns:1fr;gap:12px}._8rjvJW_toolNote{max-width:260px}}@media (prefers-reduced-motion:reduce){._8rjvJW_root *,._8rjvJW_root :before,._8rjvJW_root :after{transition:none!important;animation:none!important}}._8rjvJW_root button:focus-visible,._8rjvJW_root input:focus-visible,._8rjvJW_root textarea:focus-visible,._8rjvJW_root select:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}._8rjvJW_primaryButton,._8rjvJW_secondaryButton,._8rjvJW_dangerButton,._8rjvJW_ghostDanger,._8rjvJW_linkButton,._8rjvJW_iconButton{border-radius:var(--dsw-radius-md);font:inherit;cursor:pointer;transition:background .12s,color .12s,opacity .12s}._8rjvJW_primaryButton{border-radius:var(--dsw-radius-md);background:var(--dsw-alias-button-primary-fill);height:36px;color:var(--dsw-alias-label-primary-foreground);border:none;justify-content:center;align-items:center;gap:4px;padding:0 14px;font-size:14px;font-weight:500;line-height:22px;display:inline-flex}._8rjvJW_primaryButton:hover:not(:disabled){filter:none;background:var(--dsw-alias-button-primary-hover)}._8rjvJW_primaryButton:disabled,._8rjvJW_secondaryButton:disabled,._8rjvJW_dangerButton:disabled,._8rjvJW_ghostDanger:disabled,._8rjvJW_linkButton:disabled,._8rjvJW_iconButton:disabled,._8rjvJW_outlineDangerButton:disabled{opacity:.4;cursor:not-allowed}._8rjvJW_secondaryButton{border-radius:var(--dsw-radius-md);height:36px;box-shadow:inset 0 0 0 var(--dsh-hairline-width,.5px) var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary);background:0 0;border:none;justify-content:center;align-items:center;gap:4px;padding:0 14px;font-size:14px;font-weight:500;line-height:22px;display:inline-flex}._8rjvJW_secondaryButton:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);border-color:#0000}._8rjvJW_dangerButton{border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-state-error-primary);height:28px;color:var(--dsw-alias-label-primary-foreground);border:none;justify-content:center;align-items:center;padding:0 10px;font-size:12px;font-weight:500;line-height:18px;display:inline-flex}._8rjvJW_ghostDanger{border-radius:var(--dsw-radius-sm);height:28px;color:var(--dsw-alias-label-secondary);background:0 0;border:none;align-items:center;gap:4px;padding:0 8px;font-size:12px;line-height:18px;display:inline-flex}._8rjvJW_ghostDanger:hover:not(:disabled){color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-interactive-bg-hover);border-color:#0000}._8rjvJW_linkButton{height:24px;color:var(--dsw-alias-state-business-primary);background:0 0;border:none;align-items:center;padding:0 4px;font-size:12px;font-weight:500;text-decoration:none;display:inline-flex}._8rjvJW_linkButton:hover:not(:disabled){text-underline-offset:3px;text-decoration:underline}._8rjvJW_iconButton{border-radius:var(--dsw-radius-sm);width:28px;height:28px;color:var(--dsw-alias-label-secondary);background:0 0;border:none;justify-content:center;align-items:center;font-size:18px;line-height:1;display:inline-flex}._8rjvJW_iconButton:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}._8rjvJW_smallButton{border-radius:var(--dsw-radius-sm);gap:4px;height:28px;padding:0 10px;font-size:12px;line-height:18px}._8rjvJW_outlineDangerButton{box-shadow:inset 0 0 0 var(--dsh-hairline-width,.5px) color-mix(in srgb, var(--dsw-alias-state-error-primary) 52%, transparent);color:var(--dsw-alias-state-error-primary);font:inherit;cursor:pointer;background:0 0;border:none;justify-content:center;align-items:center;gap:4px;font-weight:500;transition:background .12s,opacity .12s;display:inline-flex}._8rjvJW_outlineDangerButton:hover:not(:disabled){background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent)}._8rjvJW_root ._8rjvJW_field input:focus-visible,._8rjvJW_root ._8rjvJW_field textarea:focus-visible,._8rjvJW_root ._8rjvJW_field select:focus-visible{outline:none}._8rjvJW_field>span{color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:500}._8rjvJW_field input,._8rjvJW_field textarea,._8rjvJW_field select{width:100%;min-height:32px;font:inherit;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);resize:vertical;padding:0 8px;font-size:14px;line-height:22px}._8rjvJW_field input{height:32px}._8rjvJW_field select{height:32px;padding:0 8px}._8rjvJW_field textarea{height:auto;padding:6px 8px;line-height:1.55}._8rjvJW_field input::placeholder,._8rjvJW_field textarea::placeholder{color:var(--dsw-alias-label-tertiary);opacity:1}._8rjvJW_field input:focus,._8rjvJW_field textarea:focus,._8rjvJW_field select:focus{border-color:var(--dsw-alias-state-business-primary)}._8rjvJW_field select:disabled,._8rjvJW_field input:disabled{opacity:.5;cursor:not-allowed}._8rjvJW_copyButton{border-radius:var(--dsw-radius-sm);height:28px;box-shadow:inset 0 0 0 var(--dsh-hairline-width,.5px) var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary);font:inherit;cursor:pointer;background:0 0;border:none;align-items:center;gap:4px;padding:0 10px;font-size:12px;font-weight:500;line-height:18px;display:inline-flex}._8rjvJW_copyButton:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}._8rjvJW_copyButton:disabled{opacity:.4;cursor:not-allowed}._8rjvJW_switch{box-sizing:border-box;corner-shape:round;background:var(--dsw-alias-border-l3);cursor:pointer;border:0;border-radius:999px;flex:none;width:36px;height:20px;padding:2px;transition:background .12s;position:relative}._8rjvJW_switch[aria-checked=true]{background:var(--dsw-alias-brand-primary)}._8rjvJW_switch[aria-disabled=true]{cursor:default;opacity:.5}._8rjvJW_switchThumb{corner-shape:round;background:var(--dsw-alias-switch-thumb);width:16px;height:16px;box-shadow:none;border-radius:50%;transition:transform .12s;display:block}._8rjvJW_switch[aria-checked=true] ._8rjvJW_switchThumb{background:var(--dsw-alias-label-primary-foreground);transform:translate(16px)}._8rjvJW_switchLabel{color:var(--dsw-alias-label-secondary);min-width:42px;font-size:12px}._8rjvJW_formSectionTitle{border-top:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary);align-items:center;gap:6px;margin:18px 0 10px;padding-top:16px;font-size:13px;font-weight:500;display:flex}._8rjvJW_toolTarget{color:var(--dsw-alias-label-secondary);align-items:center;gap:5px;margin-top:7px;font-size:11.5px;line-height:1.5;display:flex}._8rjvJW_toolTarget svg,._8rjvJW_executionAgent svg,._8rjvJW_executionTarget svg,._8rjvJW_formSectionTitle svg,._8rjvJW_targetHint svg{color:var(--dsw-alias-label-tertiary);flex:none}._8rjvJW_targetEditor{flex-direction:column;gap:8px;display:flex}._8rjvJW_targetGrid{grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:12px;display:grid}._8rjvJW_targetHint{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;align-items:flex-start;gap:5px;font-size:11.5px;line-height:1.55;display:flex}._8rjvJW_targetWarning{color:var(--dsw-alias-state-warn-primary);font-size:11.5px;line-height:1.55}._8rjvJW_targetSection{border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);margin:14px 0 16px;padding:12px 14px}._8rjvJW_targetActions{flex-wrap:wrap;align-items:center;gap:10px;margin-top:10px;display:flex}._8rjvJW_targetSaved{color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.5}._8rjvJW_executionBar{border-top:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 30%, transparent);justify-content:space-between;align-items:center;gap:16px;padding:10px 18px 12px;display:flex}._8rjvJW_executionInfo{align-items:flex-start;gap:10px;min-width:0;display:flex}._8rjvJW_execBadge{white-space:nowrap;border:1px solid #0000;border-radius:999px;flex:none;align-items:center;gap:5px;height:22px;padding:0 8px;font-size:11px;font-weight:500;line-height:1;display:inline-flex}._8rjvJW_execIdle{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1)}._8rjvJW_execRunning{color:var(--dsw-alias-state-business-primary);background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-state-business-primary) 22%, transparent)}._8rjvJW_execWarn{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 24%, transparent)}._8rjvJW_execSuccess{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-state-success-primary) 22%, transparent)}._8rjvJW_execPaused{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 22%, transparent)}._8rjvJW_execFailed{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent);border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 24%, transparent)}._8rjvJW_executionText{flex-direction:column;gap:3px;min-width:0;display:flex}._8rjvJW_executionAgent{color:var(--dsw-alias-label-primary);flex-wrap:wrap;align-items:center;gap:4px;font-size:12px;line-height:1.55;display:flex}._8rjvJW_executionAgent strong{color:var(--dsw-alias-label-secondary);font-weight:500}._8rjvJW_executionTarget{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;align-items:flex-start;gap:4px;font-size:11.5px;line-height:1.55;display:flex}._8rjvJW_executionHint{color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.5}._8rjvJW_executionError{color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere;font-size:11.5px;line-height:1.5}._8rjvJW_executionActions{flex-wrap:wrap;flex:none;justify-content:flex-end;align-items:center;gap:6px;display:flex}._8rjvJW_executionPending{color:var(--dsw-alias-label-secondary);font-size:11.5px}._8rjvJW_executionNeedTarget{color:var(--dsw-alias-state-warn-primary);padding:0 18px 12px;font-size:11.5px;line-height:1.5}@media (width<=900px){._8rjvJW_targetGrid{grid-template-columns:1fr}._8rjvJW_executionBar{flex-direction:column;align-items:flex-start;gap:10px}._8rjvJW_executionActions{justify-content:flex-start}}";
		const tagId = "dsh-harness-port/Workbench.module.css";
		if (typeof document !== "undefined") {
			let tag = document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]");
			if (tag === null) {
				tag = document.createElement("style");
				tag.dataset.plugin = "dsh-harness-port";
				tag.dataset.pluginCss = tagId;
				document.head.appendChild(tag);
			}
			tag.textContent = css;
		}
		var Workbench_module_css_default = {
			"addHeader": "_8rjvJW_addHeader",
			"toolIcon": "_8rjvJW_toolIcon",
			"planTitleBlock": "_8rjvJW_planTitleBlock",
			"statusDisabled": "_8rjvJW_statusDisabled",
			"executionHint": "_8rjvJW_executionHint",
			"toolBody": "_8rjvJW_toolBody",
			"toolTitleRow": "_8rjvJW_toolTitleRow",
			"catHybrid": "_8rjvJW_catHybrid",
			"executionNeedTarget": "_8rjvJW_executionNeedTarget",
			"categoryChip": "_8rjvJW_categoryChip",
			"addSubtitle": "_8rjvJW_addSubtitle",
			"formGrid": "_8rjvJW_formGrid",
			"planStatusDone": "_8rjvJW_planStatusDone",
			"confirmBox": "_8rjvJW_confirmBox",
			"statusBadge": "_8rjvJW_statusBadge",
			"chevronOpen": "_8rjvJW_chevronOpen",
			"executionTarget": "_8rjvJW_executionTarget",
			"targetSection": "_8rjvJW_targetSection",
			"addPanel": "_8rjvJW_addPanel",
			"planTitleRow": "_8rjvJW_planTitleRow",
			"executionError": "_8rjvJW_executionError",
			"progressLabel": "_8rjvJW_progressLabel",
			"toggleWrap": "_8rjvJW_toggleWrap",
			"targetSaved": "_8rjvJW_targetSaved",
			"planStatus": "_8rjvJW_planStatus",
			"toolTarget": "_8rjvJW_toolTarget",
			"statEnabled": "_8rjvJW_statEnabled",
			"addFooter": "_8rjvJW_addFooter",
			"toolActions": "_8rjvJW_toolActions",
			"execBadge": "_8rjvJW_execBadge",
			"toolCardRequested": "_8rjvJW_toolCardRequested",
			"planSummary": "_8rjvJW_planSummary",
			"detailLabel": "_8rjvJW_detailLabel",
			"planHeading": "_8rjvJW_planHeading",
			"statValue": "_8rjvJW_statValue",
			"loadingError": "_8rjvJW_loadingError",
			"requestSide": "_8rjvJW_requestSide",
			"executionPending": "_8rjvJW_executionPending",
			"toolName": "_8rjvJW_toolName",
			"mutedSmall": "_8rjvJW_mutedSmall",
			"field": "_8rjvJW_field",
			"addTitle": "_8rjvJW_addTitle",
			"catHostUi": "_8rjvJW_catHostUi",
			"targetHint": "_8rjvJW_targetHint",
			"toolIconActive": "_8rjvJW_toolIconActive",
			"errorBanner": "_8rjvJW_errorBanner",
			"catRuntime": "_8rjvJW_catRuntime",
			"verdict": "_8rjvJW_verdict",
			"smallButton": "_8rjvJW_smallButton",
			"executionActions": "_8rjvJW_executionActions",
			"planDetails": "_8rjvJW_planDetails",
			"targetWarning": "_8rjvJW_targetWarning",
			"count": "_8rjvJW_count",
			"chevron": "_8rjvJW_chevron",
			"planHead": "_8rjvJW_planHead",
			"planStatusBlocked": "_8rjvJW_planStatusBlocked",
			"confirmHint": "_8rjvJW_confirmHint",
			"planSubRow": "_8rjvJW_planSubRow",
			"stepList": "_8rjvJW_stepList",
			"switch": "_8rjvJW_switch",
			"section": "_8rjvJW_section",
			"primaryButton": "_8rjvJW_primaryButton",
			"planProgress": "_8rjvJW_planProgress",
			"progressFill": "_8rjvJW_progressFill",
			"execWarn": "_8rjvJW_execWarn",
			"formSectionTitle": "_8rjvJW_formSectionTitle",
			"statusDot": "_8rjvJW_statusDot",
			"execRunning": "_8rjvJW_execRunning",
			"iconButton": "_8rjvJW_iconButton",
			"detailGrid": "_8rjvJW_detailGrid",
			"stepMark": "_8rjvJW_stepMark",
			"execSuccess": "_8rjvJW_execSuccess",
			"statsGrid": "_8rjvJW_statsGrid",
			"fieldWide": "_8rjvJW_fieldWide",
			"idText": "_8rjvJW_idText",
			"detailValue": "_8rjvJW_detailValue",
			"statCard": "_8rjvJW_statCard",
			"toolMain": "_8rjvJW_toolMain",
			"sourceTag": "_8rjvJW_sourceTag",
			"catExternal": "_8rjvJW_catExternal",
			"catUnclassified": "_8rjvJW_catUnclassified",
			"targetGrid": "_8rjvJW_targetGrid",
			"signal": "_8rjvJW_signal",
			"catLocal": "_8rjvJW_catLocal",
			"executionBar": "_8rjvJW_executionBar",
			"hero": "_8rjvJW_hero",
			"toolFoot": "_8rjvJW_toolFoot",
			"copyButton": "_8rjvJW_copyButton",
			"verifiedBadge": "_8rjvJW_verifiedBadge",
			"subtitle": "_8rjvJW_subtitle",
			"confirmButtons": "_8rjvJW_confirmButtons",
			"switchLabel": "_8rjvJW_switchLabel",
			"title": "_8rjvJW_title",
			"staleBanner": "_8rjvJW_staleBanner",
			"dangerButton": "_8rjvJW_dangerButton",
			"executionText": "_8rjvJW_executionText",
			"toolCard": "_8rjvJW_toolCard",
			"statusRequested": "_8rjvJW_statusRequested",
			"sectionTitle": "_8rjvJW_sectionTitle",
			"toolNote": "_8rjvJW_toolNote",
			"execFailed": "_8rjvJW_execFailed",
			"statLabel": "_8rjvJW_statLabel",
			"loading": "_8rjvJW_loading",
			"outlineDangerButton": "_8rjvJW_outlineDangerButton",
			"emptyTitle": "_8rjvJW_emptyTitle",
			"planList": "_8rjvJW_planList",
			"secondaryButton": "_8rjvJW_secondaryButton",
			"heroCopy": "_8rjvJW_heroCopy",
			"progressTrack": "_8rjvJW_progressTrack",
			"planGlyph": "_8rjvJW_planGlyph",
			"stepDone": "_8rjvJW_stepDone",
			"noticeIcon": "_8rjvJW_noticeIcon",
			"ghostDanger": "_8rjvJW_ghostDanger",
			"planStatusVerifying": "_8rjvJW_planStatusVerifying",
			"restoreBox": "_8rjvJW_restoreBox",
			"sectionHint": "_8rjvJW_sectionHint",
			"signalWrap": "_8rjvJW_signalWrap",
			"toolList": "_8rjvJW_toolList",
			"noticeBanner": "_8rjvJW_noticeBanner",
			"metaRow": "_8rjvJW_metaRow",
			"stepId": "_8rjvJW_stepId",
			"sectionHead": "_8rjvJW_sectionHead",
			"planCard": "_8rjvJW_planCard",
			"version": "_8rjvJW_version",
			"planToggle": "_8rjvJW_planToggle",
			"sourceTool": "_8rjvJW_sourceTool",
			"planStatusPlanned": "_8rjvJW_planStatusPlanned",
			"switchThumb": "_8rjvJW_switchThumb",
			"executionAgent": "_8rjvJW_executionAgent",
			"toolCode": "_8rjvJW_toolCode",
			"execPaused": "_8rjvJW_execPaused",
			"stepTitle": "_8rjvJW_stepTitle",
			"planNote": "_8rjvJW_planNote",
			"requestActions": "_8rjvJW_requestActions",
			"emptyState": "_8rjvJW_emptyState",
			"execIdle": "_8rjvJW_execIdle",
			"planStatusProgress": "_8rjvJW_planStatusProgress",
			"targetEditor": "_8rjvJW_targetEditor",
			"stepItem": "_8rjvJW_stepItem",
			"metaText": "_8rjvJW_metaText",
			"statusEnabled": "_8rjvJW_statusEnabled",
			"eyebrow": "_8rjvJW_eyebrow",
			"linkButton": "_8rjvJW_linkButton",
			"root": "_8rjvJW_root",
			"toolSummary": "_8rjvJW_toolSummary",
			"targetActions": "_8rjvJW_targetActions",
			"executionInfo": "_8rjvJW_executionInfo"
		};
		// src/client/index.tsx
		/**
		* DSH Client half of Harness Port Workbench.
		*
		* Contributes a root-scoped Plugins page tab. The Host owns the registry and
		* HTTP/SSE API; this module is presentation + explicit user actions only.
		*/
		const NS = "harness-port";
		const NOTEBOOK_ID = "notebook-edit";
		const CATEGORY_CLASS = {
			local: Workbench_module_css_default.catLocal,
			"external-service": Workbench_module_css_default.catExternal,
			"runtime-coupled": Workbench_module_css_default.catRuntime,
			"host-ui": Workbench_module_css_default.catHostUi,
			hybrid: Workbench_module_css_default.catHybrid,
			unclassified: Workbench_module_css_default.catUnclassified
		};
		const STATUS_CLASS = {
			planned: Workbench_module_css_default.planStatusPlanned,
			"in-progress": Workbench_module_css_default.planStatusProgress,
			verifying: Workbench_module_css_default.planStatusVerifying,
			done: Workbench_module_css_default.planStatusDone,
			blocked: Workbench_module_css_default.planStatusBlocked
		};
		async function apiGet(path) {
			const res = await fetch(path, {
				headers: { accept: "application/json" },
				cache: "no-store"
			});
			let data;
			try {
				data = await res.json();
			} catch {
				data = null;
			}
			if (!res.ok) throw new Error(data?.error ?? `HTTP ${res.status}`);
			return data;
		}
		async function apiPost(path, body) {
			const res = await fetch(path, {
				method: "POST",
				headers: {
					"content-type": "application/json",
					accept: "application/json"
				},
				body: JSON.stringify(body)
			});
			let data;
			try {
				data = await res.json();
			} catch {
				data = null;
			}
			if (!res.ok) throw new Error(data?.error ?? `HTTP ${res.status}`);
			return data;
		}
		/**
		* DSH's ui-theme publishes its product icon sprite in the document; native
		* controls reference it by `dsw-icon-<glyph>-<weight>`. Reusing the same
		* symbols keeps our glyphs (plus, trash, copy, play/pause, chevrons…) identical
		* to DSH across themes without importing a Client primitive module.
		*/
		function ProductIcon({ glyph, size = 16, weight = "regular", className = "" }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
				width: size,
				height: size,
				className,
				"data-icon": `dsw-icon-${glyph}-${weight}`,
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("use", { href: `#dsw-icon-${glyph}-${weight}` })
			});
		}
		function PlusIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProductIcon, { glyph: "plus-outline" });
		}
		function TrashIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProductIcon, {
				glyph: "trash-outline",
				size: 16
			});
		}
		function CheckIcon({ size = 14 }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProductIcon, {
				glyph: "check-outline",
				size
			});
		}
		function ArrowIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProductIcon, {
				glyph: "chevron-right-outline",
				size: 12
			});
		}
		function ChevronIcon({ open }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProductIcon, {
				glyph: "chevron-down-outline",
				size: 16,
				className: `${Workbench_module_css_default.chevron} ${open ? Workbench_module_css_default.chevronOpen : ""}`
			});
		}
		function CopyIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProductIcon, {
				glyph: "copy-outline",
				size: 16
			});
		}
		function PlayIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProductIcon, {
				glyph: "play-outline",
				size: 16
			});
		}
		function PauseIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProductIcon, {
				glyph: "pause-outline",
				size: 16
			});
		}
		function StopIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProductIcon, {
				glyph: "stop-fill",
				size: 16
			});
		}
		function AgentIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProductIcon, {
				glyph: "agents-outline",
				size: 16
			});
		}
		function FolderIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProductIcon, {
				glyph: "folder-open-outline",
				size: 16
			});
		}
		function PortIcon({ requested }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProductIcon, {
				glyph: requested ? "project-add-outline" : "plugin-pinwheel-outline",
				size: 20
			});
		}
		function shortId(id) {
			if (!id) return "";
			return id.replace(/^session-/, "").slice(0, 8);
		}
		function targetSummary(target, t) {
			if (!target) return t("target.none");
			return `${target.workspaceTitle || target.workspaceId} · ${target.sessionMode === "new" ? t("target.newSession") : `${t("target.existingSession")} ${shortId(target.sessionId)}`}`;
		}
		function ToolCard({ tool, t, busy, confirming, copied, onToggle, onRemove, onAskConfirm, onCancelConfirm, onCopy }) {
			const implemented = tool.status === "implemented" && tool.implementation !== null;
			const statusText = !implemented ? t("tool.requested") : tool.enabled ? t("tool.enabled") : t("tool.disabled");
			const confirmRef = (0, react.useRef)(null);
			const deleteRef = (0, react.useRef)(null);
			(0, react.useEffect)(() => {
				if (confirming) confirmRef.current?.focus();
			}, [confirming]);
			const cancelConfirm = () => {
				onCancelConfirm();
				requestAnimationFrame(() => deleteRef.current?.focus());
			};
			const deleteControls = confirming ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: Workbench_module_css_default.confirmBox,
				onKeyDown: (event) => {
					if (event.key === "Escape") {
						event.stopPropagation();
						cancelConfirm();
					}
				},
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: Workbench_module_css_default.confirmButtons,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						ref: confirmRef,
						type: "button",
						className: Workbench_module_css_default.dangerButton,
						disabled: busy,
						onClick: onRemove,
						children: busy ? "…" : t("tool.deleteConfirm")
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: Workbench_module_css_default.secondaryButton,
						disabled: busy,
						onClick: cancelConfirm,
						children: t("tool.cancel")
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: Workbench_module_css_default.confirmHint,
					children: t("tool.deleteHint")
				})]
			}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
				ref: deleteRef,
				type: "button",
				className: Workbench_module_css_default.ghostDanger,
				disabled: busy,
				onClick: onAskConfirm,
				"aria-label": `${t("a11y.removeTool")}: ${tool.displayName}`,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TrashIcon, {}), t("tool.delete")]
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("article", {
				className: `${Workbench_module_css_default.toolCard} ${!implemented ? Workbench_module_css_default.toolCardRequested : ""}`,
				"data-tool-id": tool.id,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: Workbench_module_css_default.toolMain,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: `${Workbench_module_css_default.toolIcon} ${implemented && tool.enabled ? Workbench_module_css_default.toolIconActive : ""}`,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PortIcon, { requested: !implemented })
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: Workbench_module_css_default.toolBody,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.toolTitleRow,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
										className: Workbench_module_css_default.toolName,
										children: tool.displayName
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: `${Workbench_module_css_default.statusBadge} ${!implemented ? Workbench_module_css_default.statusRequested : tool.enabled ? Workbench_module_css_default.statusEnabled : Workbench_module_css_default.statusDisabled}`,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: Workbench_module_css_default.statusDot }), statusText]
									}),
									tool.verified && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: Workbench_module_css_default.verifiedBadge,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CheckIcon, {}), t("tool.verified")]
									})
								]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: Workbench_module_css_default.toolSummary,
								children: tool.summary
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.metaRow,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: Workbench_module_css_default.sourceTag,
										children: tool.sourceHarness
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ArrowIcon, {}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: Workbench_module_css_default.sourceTool,
										children: tool.sourceTool
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ArrowIcon, {}),
									tool.dshTools.length > 0 ? tool.dshTools.map((name) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("code", {
										className: Workbench_module_css_default.toolCode,
										children: name
									}, name)) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: Workbench_module_css_default.mutedSmall,
										children: t("tool.noTool")
									})
								]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.toolFoot,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: `${Workbench_module_css_default.categoryChip} ${CATEGORY_CLASS[tool.category] ?? Workbench_module_css_default.catUnclassified}`,
										children: t(`category.${tool.category}`)
									}),
									tool.notes && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: Workbench_module_css_default.toolNote,
										children: tool.notes
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: Workbench_module_css_default.idText,
										children: tool.id
									})
								]
							}),
							tool.target && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.toolTarget,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(FolderIcon, {}),
									t("target.label"),
									"：",
									targetSummary(tool.target, t)
								]
							})
						]
					})]
				}), implemented ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: Workbench_module_css_default.toolActions,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: Workbench_module_css_default.toggleWrap,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							role: "switch",
							"aria-checked": tool.enabled,
							"aria-disabled": busy,
							"aria-label": `${t("a11y.toggleTool")}: ${tool.displayName}`,
							className: Workbench_module_css_default.switch,
							onClick: () => {
								if (!busy) onToggle();
							},
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: Workbench_module_css_default.switchThumb })
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: Workbench_module_css_default.switchLabel,
							children: tool.enabled ? t("tool.enabled") : t("tool.disabled")
						})]
					}), deleteControls]
				}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: Workbench_module_css_default.requestSide,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("tool.requestHint") }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: Workbench_module_css_default.requestActions,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							type: "button",
							className: Workbench_module_css_default.copyButton,
							disabled: busy,
							onClick: onCopy,
							children: [copied ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CheckIcon, {}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CopyIcon, {}), copied ? t("tool.copied") : t("tool.copyPrompt")]
						}), deleteControls]
					})]
				})]
			});
		}
		const EXEC_LABEL_KEY = {
			idle: "exec.idle",
			starting: "exec.starting",
			running: "exec.running",
			pausing: "exec.pausing",
			paused: "exec.paused",
			cancelling: "exec.cancelling",
			cancelled: "exec.cancelled",
			awaiting_review: "exec.awaitingReview",
			failed: "exec.failed"
		};
		const EXEC_CLASS = {
			idle: Workbench_module_css_default.execIdle,
			starting: Workbench_module_css_default.execRunning,
			running: Workbench_module_css_default.execRunning,
			pausing: Workbench_module_css_default.execWarn,
			paused: Workbench_module_css_default.execPaused,
			cancelling: Workbench_module_css_default.execWarn,
			cancelled: Workbench_module_css_default.execIdle,
			awaiting_review: Workbench_module_css_default.execSuccess,
			failed: Workbench_module_css_default.execFailed
		};
		const EDITABLE_EXEC = /* @__PURE__ */ new Set([
			"idle",
			"failed",
			"cancelled"
		]);
		function TargetFields({ t, targets, value, onChange, disabled = false }) {
			const workspace = (targets.workspaces ?? []).find((item) => item.id === value.workspaceId);
			const sessions = (workspace?.sessions ?? []).filter((session) => !session.blank);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: Workbench_module_css_default.targetEditor,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: Workbench_module_css_default.targetGrid,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: Workbench_module_css_default.field,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
									t("target.workspace"),
									" ",
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", { children: "*" })
								] }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
									disabled,
									value: value.workspaceId,
									onChange: (event) => onChange({
										...value,
										workspaceId: event.target.value,
										sessionId: ""
									}),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "",
										children: t("target.chooseWorkspace")
									}), (targets.workspaces ?? []).map((item) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("option", {
										value: item.id,
										children: [
											item.title,
											" — ",
											item.path,
											item.status === "missing-dir" ? ` (${t("target.missingDir")})` : ""
										]
									}, item.id))]
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: Workbench_module_css_default.field,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("target.sessionMode") }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
									disabled,
									value: value.sessionMode,
									onChange: (event) => onChange({
										...value,
										sessionMode: event.target.value,
										sessionId: ""
									}),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "new",
										children: t("target.newSession")
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "existing",
										children: t("target.existingSession")
									})]
								})]
							}),
							value.sessionMode === "existing" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: Workbench_module_css_default.field,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
									t("target.session"),
									" ",
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", { children: "*" })
								] }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
									disabled: disabled || !workspace,
									value: value.sessionId,
									onChange: (event) => onChange({
										...value,
										sessionId: event.target.value
									}),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "",
										children: t("target.chooseSession")
									}), sessions.map((session) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("option", {
										value: session.id,
										disabled: session.running,
										children: [
											session.title ?? t("target.untitled"),
											" · ",
											shortId(session.id),
											session.running ? ` (${t("target.running")})` : ""
										]
									}, session.id))]
								})]
							})
						]
					}),
					workspace && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: Workbench_module_css_default.targetHint,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(FolderIcon, {}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [workspace.path, value.sessionMode === "existing" && sessions.length === 0 ? ` · ${t("target.noSessions")}` : ""] })]
					}),
					!workspace && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: Workbench_module_css_default.targetHint,
						children: t("target.chooseWorkspaceHint")
					}),
					targets.warning && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: Workbench_module_css_default.targetWarning,
						children: targets.warning
					}),
					!targets.available && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: Workbench_module_css_default.targetWarning,
						children: t("target.unavailable")
					})
				]
			});
		}
		function PlanCard({ project, t, expanded, onToggle, targets, onSaveTarget, onControl, busyOp }) {
			const analysis = project.analysis ?? {};
			const done = new Set(Array.isArray(project.completedSteps) ? project.completedSteps : []);
			const percent = project.progress?.percent ?? 0;
			const stepCount = project.progress?.total ?? 0;
			const execution = project.execution ?? {
				state: "idle",
				sessionId: null,
				lastKnownAgentStatus: "unknown"
			};
			const state = execution.state ?? "idle";
			const editable = EDITABLE_EXEC.has(state);
			const [draft, setDraft] = (0, react.useState)({
				workspaceId: project.target?.workspaceId ?? "",
				sessionMode: project.target?.sessionMode ?? "new",
				sessionId: project.target?.sessionId ?? ""
			});
			(0, react.useEffect)(() => {
				setDraft({
					workspaceId: project.target?.workspaceId ?? "",
					sessionMode: project.target?.sessionMode ?? "new",
					sessionId: project.target?.sessionId ?? ""
				});
			}, [
				project.id,
				project.target?.workspaceId,
				project.target?.sessionMode,
				project.target?.sessionId
			]);
			const controlBusy = typeof busyOp === "string" && busyOp.startsWith(`control:${project.id}:`);
			const targetBusy = busyOp === `target:${project.id}`;
			const anyBusy = controlBusy || targetBusy;
			const target = project.target;
			const targetText = target ? targetSummary(target, t) : t("target.none");
			const assigned = execution.sessionId ? `${execution.sessionTitle || t("exec.sessionAgent")} · ${shortId(execution.sessionId)}` : t("exec.noAgent");
			const active = [
				"running",
				"starting",
				"pausing",
				"cancelling",
				"paused",
				"awaiting_review"
			].includes(state);
			const canPause = state === "running" || state === "starting";
			const canResume = state === "paused" || state === "awaiting_review";
			const canCancel = active && state !== "cancelling";
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("article", {
				className: Workbench_module_css_default.planCard,
				"data-plan-id": project.id,
				"data-execution-state": state,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: Workbench_module_css_default.planHead,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.planHeading,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: Workbench_module_css_default.planGlyph,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PortIcon, { requested: false })
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: Workbench_module_css_default.planTitleBlock,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: Workbench_module_css_default.planTitleRow,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", { children: project.title }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: `${Workbench_module_css_default.planStatus} ${STATUS_CLASS[project.status] ?? ""}`,
											children: t(`status.${project.status}`)
										})]
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: Workbench_module_css_default.planSubRow,
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: `${Workbench_module_css_default.categoryChip} ${CATEGORY_CLASS[project.category] ?? ""}`,
												children: t(`category.${project.category}`)
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: Workbench_module_css_default.metaText,
												children: [
													t("plan.complexity"),
													": ",
													t(`complexity.${project.complexity}`)
												]
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: Workbench_module_css_default.metaText,
												children: [
													project.harness,
													" · ",
													project.tool
												]
											})
										]
									})]
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.planProgress,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: Workbench_module_css_default.progressLabel,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("plan.progress") }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
										done.size,
										"/",
										stepCount
									] })]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: Workbench_module_css_default.progressTrack,
									role: "progressbar",
									"aria-label": t("plan.progress"),
									"aria-valuemin": 0,
									"aria-valuemax": 100,
									"aria-valuenow": percent,
									"aria-valuetext": `${done.size}/${stepCount}, ${percent}%`,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: Workbench_module_css_default.progressFill,
										style: { width: `${percent}%` }
									})
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: Workbench_module_css_default.planToggle,
								onClick: onToggle,
								"aria-expanded": expanded,
								"aria-controls": `harness-port-plan-${project.id}`,
								"aria-label": `${t("a11y.togglePlan")}: ${project.title}`,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ChevronIcon, { open: expanded })
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: Workbench_module_css_default.executionBar,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: Workbench_module_css_default.executionInfo,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: `${Workbench_module_css_default.execBadge} ${EXEC_CLASS[state] ?? Workbench_module_css_default.execIdle}`,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: Workbench_module_css_default.statusDot }), t(EXEC_LABEL_KEY[state] ?? "exec.idle")]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.executionText,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: Workbench_module_css_default.executionAgent,
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(AgentIcon, {}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("strong", { children: [t("exec.agent"), ":"] }),
											" ",
											assigned
										]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: Workbench_module_css_default.executionTarget,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(FolderIcon, {}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: execution.sessionId ? `${execution.workspaceTitle ?? ""} · ${execution.workspacePath ?? ""}` : targetText })]
									}),
									state === "awaiting_review" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: Workbench_module_css_default.executionHint,
										children: t("exec.awaitingHint")
									}),
									execution.lastError && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: Workbench_module_css_default.executionError,
										children: [
											t("exec.lastError"),
											": ",
											execution.lastError
										]
									})
								]
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: Workbench_module_css_default.executionActions,
							children: [
								editable && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									type: "button",
									className: `${Workbench_module_css_default.primaryButton} ${Workbench_module_css_default.smallButton}`,
									disabled: anyBusy || !project.target,
									title: !project.target ? t("exec.targetRequired") : void 0,
									onClick: () => onControl(project.id, "start"),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(PlayIcon, {}), state === "failed" || state === "cancelled" ? t("exec.restart") : t("exec.start")]
								}),
								canResume && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									type: "button",
									className: `${Workbench_module_css_default.primaryButton} ${Workbench_module_css_default.smallButton}`,
									disabled: anyBusy,
									onClick: () => onControl(project.id, "resume"),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(PlayIcon, {}), state === "paused" ? t("exec.resume") : t("exec.continue")]
								}),
								canPause && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									type: "button",
									className: `${Workbench_module_css_default.secondaryButton} ${Workbench_module_css_default.smallButton}`,
									disabled: anyBusy,
									onClick: () => onControl(project.id, "pause"),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(PauseIcon, {}), state === "starting" ? t("exec.pausing") : t("exec.pause")]
								}),
								canCancel && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									type: "button",
									className: `${Workbench_module_css_default.outlineDangerButton} ${Workbench_module_css_default.smallButton}`,
									disabled: anyBusy,
									onClick: () => onControl(project.id, "cancel"),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(StopIcon, {}), state === "pausing" ? t("exec.cancelling") : t("exec.cancel")]
								}),
								anyBusy && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: Workbench_module_css_default.executionPending,
									role: "status",
									children: t("exec.working")
								})
							]
						})]
					}),
					editable && !project.target && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: Workbench_module_css_default.executionNeedTarget,
						children: t("exec.targetRequired")
					}),
					expanded && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: Workbench_module_css_default.planDetails,
						id: `harness-port-plan-${project.id}`,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("p", {
								className: Workbench_module_css_default.verdict,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("strong", { children: [t("plan.verdict"), "："] }), analysis.verdict ?? project.summary]
							}),
							project.summary && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: Workbench_module_css_default.planSummary,
								children: project.summary
							}),
							editable && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.targetSection,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: Workbench_module_css_default.detailLabel,
										children: t("target.title")
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TargetFields, {
										t,
										targets,
										value: draft,
										onChange: setDraft,
										disabled: anyBusy
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: Workbench_module_css_default.targetActions,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: `${Workbench_module_css_default.secondaryButton} ${Workbench_module_css_default.smallButton}`,
											disabled: anyBusy || !draft.workspaceId || draft.sessionMode === "existing" && !draft.sessionId,
											onClick: () => onSaveTarget(project.id, {
												workspaceId: draft.workspaceId,
												sessionMode: draft.sessionMode,
												sessionId: draft.sessionMode === "existing" ? draft.sessionId : null
											}),
											children: targetBusy ? t("target.saving") : t("target.save")
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: Workbench_module_css_default.targetSaved,
											children: [
												project.target ? t("target.current") : t("target.notSet"),
												": ",
												targetText
											]
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.detailGrid,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: Workbench_module_css_default.detailLabel,
									children: t("plan.signals")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: Workbench_module_css_default.signalWrap,
									children: (analysis.signals ?? []).map((signal) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("code", {
										className: Workbench_module_css_default.signal,
										children: signal
									}, signal))
								})] }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: Workbench_module_css_default.detailLabel,
									children: t("plan.complexity")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: Workbench_module_css_default.detailValue,
									children: [
										t(`complexity.${project.complexity}`),
										" · ",
										analysis.categoryLabel ?? ""
									]
								})] })]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: Workbench_module_css_default.detailLabel,
								children: t("plan.steps")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("ol", {
								className: Workbench_module_css_default.stepList,
								children: (analysis.steps ?? []).map((step) => {
									const complete = done.has(step.id);
									return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
										className: `${Workbench_module_css_default.stepItem} ${complete ? Workbench_module_css_default.stepDone : ""}`,
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: Workbench_module_css_default.stepMark,
												role: "img",
												"aria-label": complete ? t("plan.stepDone") : t("plan.stepPending"),
												children: complete ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CheckIcon, { size: 12 }) : null
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: Workbench_module_css_default.stepTitle,
												children: step.title
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("code", {
												className: Workbench_module_css_default.stepId,
												children: step.id
											})
										]
									}, step.id);
								})
							}),
							project.note && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("p", {
								className: Workbench_module_css_default.planNote,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("strong", { children: [t("plan.note"), "："] }), project.note]
							}),
							analysis.evidence && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("p", {
								className: Workbench_module_css_default.planNote,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("strong", { children: [t("plan.evidence"), "："] }), analysis.evidence]
							})
						]
					})
				]
			});
		}
		function emptyForm() {
			return {
				harness: "",
				tool: "",
				summary: "",
				category: "unclassified",
				notes: "",
				workspaceId: "",
				sessionMode: "new",
				sessionId: ""
			};
		}
		function Workbench(props) {
			const fallbackT = (key) => zh[key] ?? en[key] ?? key;
			const t = props?.t ?? fallbackT;
			const [snapshot, setSnapshot] = (0, react.useState)(null);
			const [error, setError] = (0, react.useState)(null);
			const [notice, setNotice] = (0, react.useState)(null);
			const [busyOps, setBusyOps] = (0, react.useState)([]);
			const [stale, setStale] = (0, react.useState)(false);
			const [copiedId, setCopiedId] = (0, react.useState)(null);
			const [targets, setTargets] = (0, react.useState)({
				available: false,
				workspaces: []
			});
			const [showAdd, setShowAdd] = (0, react.useState)(false);
			const [form, setForm] = (0, react.useState)(emptyForm());
			const [confirmId, setConfirmId] = (0, react.useState)(null);
			const [expandedPlan, setExpandedPlan] = (0, react.useState)(null);
			const aliveRef = (0, react.useRef)(true);
			const hasLoadedRef = (0, react.useRef)(false);
			const addButtonRef = (0, react.useRef)(null);
			const harnessInputRef = (0, react.useRef)(null);
			const toolInputRef = (0, react.useRef)(null);
			(0, react.useEffect)(() => {
				aliveRef.current = true;
				const refresh = () => {
					apiGet("/harness-port/state").then((next) => {
						if (!aliveRef.current) return;
						hasLoadedRef.current = true;
						setSnapshot(next);
						setStale(false);
					}).catch((cause) => {
						if (!aliveRef.current) return;
						if (!hasLoadedRef.current) setError(String(cause?.message ?? cause));
						else setStale(true);
					});
				};
				refresh();
				refreshTargets();
				const source = new EventSource("/harness-port/events");
				source.onmessage = () => refresh();
				source.onerror = () => refresh();
				return () => {
					aliveRef.current = false;
					source.close();
				};
			}, []);
			(0, react.useEffect)(() => {
				if (showAdd) harnessInputRef.current?.focus();
			}, [showAdd]);
			const isBusy = (kind) => busyOps.includes(kind);
			const markBusy = (kind) => setBusyOps((current) => current.includes(kind) ? current : [...current, kind]);
			const clearBusy = (kind) => setBusyOps((current) => current.filter((item) => item !== kind));
			const closeAdd = () => {
				setShowAdd(false);
				requestAnimationFrame(() => addButtonRef.current?.focus());
			};
			async function refreshTargets() {
				try {
					const next = await apiGet("/harness-port/targets");
					if (aliveRef.current) setTargets(next);
				} catch (cause) {
					if (aliveRef.current) setTargets({
						available: false,
						workspaces: [],
						warning: String(cause?.message ?? cause)
					});
				}
			}
			async function mutate(kind, path, body, successKey) {
				markBusy(kind);
				setError(null);
				setNotice(null);
				try {
					const result = await apiPost(path, body);
					if (aliveRef.current) {
						if (result?.state) setSnapshot(result.state);
						setNotice(t(successKey));
						refreshTargets();
					}
					return true;
				} catch (cause) {
					if (aliveRef.current) setError(String(cause?.message ?? cause));
					return false;
				} finally {
					if (aliveRef.current) clearBusy(kind);
				}
			}
			async function refreshNow() {
				markBusy("refresh");
				setError(null);
				try {
					const next = await apiGet("/harness-port/state");
					if (aliveRef.current) {
						hasLoadedRef.current = true;
						setSnapshot(next);
						setStale(false);
					}
					refreshTargets();
				} catch (cause) {
					if (aliveRef.current) setError(String(cause?.message ?? cause));
				} finally {
					if (aliveRef.current) clearBusy("refresh");
				}
			}
			async function submitAdd(event) {
				event.preventDefault();
				if (!form.harness.trim() || !form.tool.trim() || !form.workspaceId || form.sessionMode === "existing" && !form.sessionId) {
					setError(!form.harness.trim() || !form.tool.trim() ? t("add.validation") : t("add.validationTarget"));
					if (!form.harness.trim()) harnessInputRef.current?.focus();
					else if (!form.tool.trim()) toolInputRef.current?.focus();
					return;
				}
				if (await mutate("add", "/harness-port/tools/add", {
					...form,
					target: {
						workspaceId: form.workspaceId,
						sessionMode: form.sessionMode,
						sessionId: form.sessionMode === "existing" ? form.sessionId : null
					}
				}, "notice.requested")) {
					setForm(emptyForm());
					setShowAdd(false);
					requestAnimationFrame(() => addButtonRef.current?.focus());
				}
			}
			async function copyPrompt(tool) {
				const prompt = [
					`请使用 Harness Port Workbench 分析并移植这个请求：${tool.id}`,
					`来源 harness：${tool.sourceHarness}`,
					`目标工具：${tool.sourceTool}`,
					`行为摘要：${tool.summary}`,
					tool.notes ? `补充说明：${tool.notes}` : "",
					"先调用 port_analyze_target 形成范围与计划，再按 port_playbook 实施并验证。仅完成分析/登记并不代表已经移植。"
				].filter(Boolean).join("\n");
				try {
					await navigator.clipboard.writeText(prompt);
					if (aliveRef.current) {
						setCopiedId(tool.id);
						setError(null);
						setNotice(t("notice.copied"));
					}
				} catch {
					if (aliveRef.current) setError(t("notice.copyFailed"));
				}
			}
			function saveProjectTarget(id, target) {
				mutate(`target:${id}`, "/harness-port/projects/target", {
					id,
					target
				}, "notice.targetSaved");
			}
			function controlProject(id, action) {
				const key = {
					start: "notice.starting",
					pause: "notice.pauseRequested",
					resume: "notice.resuming",
					cancel: "notice.cancelRequested"
				}[action];
				mutate(`control:${id}:${action}`, "/harness-port/projects/control", {
					id,
					action
				}, key);
			}
			if (snapshot === null) return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: Workbench_module_css_default.root,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: error ? Workbench_module_css_default.loadingError : Workbench_module_css_default.loading,
					role: error ? "alert" : "status",
					children: error ?? t("loading")
				}), error && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: Workbench_module_css_default.secondaryButton,
					onClick: () => void refreshNow(),
					children: t("error.retry")
				})]
			});
			const tools = snapshot.tools ?? [];
			const projects = snapshot.projects ?? [];
			const stats = snapshot.stats ?? {};
			const hasNotebook = tools.some((row) => row.id === NOTEBOOK_ID && row.status === "implemented" && row.enabled);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: Workbench_module_css_default.root,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
						className: Workbench_module_css_default.hero,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: Workbench_module_css_default.heroCopy,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: Workbench_module_css_default.eyebrow,
									children: [t("hero.eyebrow"), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: Workbench_module_css_default.version,
										children: ["v", snapshot.version]
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h1", {
									className: Workbench_module_css_default.title,
									children: t("hero.title")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: Workbench_module_css_default.subtitle,
									children: t("hero.subtitle")
								})
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							ref: addButtonRef,
							type: "button",
							className: Workbench_module_css_default.primaryButton,
							"aria-label": t("a11y.openAdd"),
							"aria-expanded": showAdd,
							"aria-controls": "harness-port-add-panel",
							onClick: () => {
								if (showAdd) closeAdd();
								else {
									setShowAdd(true);
									setNotice(null);
								}
							},
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(PlusIcon, {}), t("hero.add")]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: Workbench_module_css_default.statsGrid,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: `${Workbench_module_css_default.statCard} ${Workbench_module_css_default.statEnabled}`,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: Workbench_module_css_default.statValue,
									children: stats.enabled ?? 0
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: Workbench_module_css_default.statLabel,
									children: t("stats.enabled")
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.statCard,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: Workbench_module_css_default.statValue,
									children: stats.disabled ?? 0
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: Workbench_module_css_default.statLabel,
									children: t("stats.disabled")
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.statCard,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: Workbench_module_css_default.statValue,
									children: stats.requested ?? 0
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: Workbench_module_css_default.statLabel,
									children: t("stats.requested")
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.statCard,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: Workbench_module_css_default.statValue,
									children: stats.projects ?? 0
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: Workbench_module_css_default.statLabel,
									children: t("stats.plans")
								})]
							})
						]
					}),
					notice && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: Workbench_module_css_default.noticeBanner,
						role: "status",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: Workbench_module_css_default.noticeIcon,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CheckIcon, { size: 14 })
						}), notice]
					}),
					error && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: Workbench_module_css_default.errorBanner,
						role: "alert",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("strong", { children: [t("error.title"), "："] }), error] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: Workbench_module_css_default.linkButton,
							disabled: isBusy("refresh"),
							onClick: () => void refreshNow(),
							children: t("error.retry")
						})]
					}),
					stale && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: Workbench_module_css_default.staleBanner,
						role: "status",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("error.stale") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: Workbench_module_css_default.linkButton,
							disabled: isBusy("refresh"),
							onClick: () => void refreshNow(),
							children: t("error.retry")
						})]
					}),
					showAdd && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("form", {
						className: Workbench_module_css_default.addPanel,
						id: "harness-port-add-panel",
						onSubmit: submitAdd,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.addHeader,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
									className: Workbench_module_css_default.addTitle,
									children: t("add.title")
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
									className: Workbench_module_css_default.addSubtitle,
									children: t("add.subtitle")
								})] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: Workbench_module_css_default.iconButton,
									onClick: closeAdd,
									"aria-label": t("add.cancel"),
									children: "×"
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.formGrid,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
										className: Workbench_module_css_default.field,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
											t("add.harness"),
											" ",
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", { children: "*" })
										] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
											ref: harnessInputRef,
											required: true,
											value: form.harness,
											onChange: (event) => {
												setForm({
													...form,
													harness: event.target.value
												});
												if (error === t("add.validation")) setError(null);
											},
											placeholder: t("add.harnessPlaceholder")
										})]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
										className: Workbench_module_css_default.field,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
											t("add.tool"),
											" ",
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("b", { children: "*" })
										] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
											ref: toolInputRef,
											required: true,
											value: form.tool,
											onChange: (event) => {
												setForm({
													...form,
													tool: event.target.value
												});
												if (error === t("add.validation")) setError(null);
											},
											placeholder: t("add.toolPlaceholder")
										})]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
										className: `${Workbench_module_css_default.field} ${Workbench_module_css_default.fieldWide}`,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("add.summary") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
											rows: 2,
											value: form.summary,
											onChange: (event) => setForm({
												...form,
												summary: event.target.value
											}),
											placeholder: t("add.summaryPlaceholder")
										})]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
										className: Workbench_module_css_default.field,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("add.category") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
											value: form.category,
											onChange: (event) => setForm({
												...form,
												category: event.target.value
											}),
											children: (snapshot.categories ?? ["unclassified"]).map((category) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
												value: category,
												children: t(`category.${category}`)
											}, category))
										})]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
										className: `${Workbench_module_css_default.field} ${Workbench_module_css_default.fieldWide}`,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("add.notes") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
											value: form.notes,
											onChange: (event) => setForm({
												...form,
												notes: event.target.value
											}),
											placeholder: t("add.notesPlaceholder")
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.formSectionTitle,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(FolderIcon, {}), t("target.addTitle")]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TargetFields, {
								t,
								targets,
								value: form,
								onChange: (next) => {
									setForm({
										...form,
										workspaceId: next.workspaceId,
										sessionMode: next.sessionMode,
										sessionId: next.sessionId
									});
									if (error === t("add.validationTarget")) setError(null);
								}
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: Workbench_module_css_default.addFooter,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "submit",
										className: Workbench_module_css_default.primaryButton,
										disabled: isBusy("add"),
										children: isBusy("add") ? t("add.submitting") : t("add.submit")
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: Workbench_module_css_default.secondaryButton,
										onClick: closeAdd,
										children: t("add.cancel")
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										className: Workbench_module_css_default.restoreBox,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: Workbench_module_css_default.linkButton,
											disabled: hasNotebook || isBusy("restore"),
											onClick: () => void mutate("restore", "/harness-port/tools/restore", { id: NOTEBOOK_ID }, "notice.restored"),
											children: isBusy("restore") ? t("add.restoring") : t("add.restore")
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("add.restoreHint") })]
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
						className: Workbench_module_css_default.section,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: Workbench_module_css_default.sectionHead,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("h2", {
								className: Workbench_module_css_default.sectionTitle,
								children: [t("section.tools"), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: Workbench_module_css_default.count,
									children: tools.length
								})]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: Workbench_module_css_default.sectionHint,
								children: t("section.toolsHint")
							})] })
						}), tools.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: Workbench_module_css_default.emptyState,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: Workbench_module_css_default.emptyTitle,
								children: t("empty.tools.title")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: t("empty.tools.body") })]
						}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: Workbench_module_css_default.toolList,
							children: tools.map((tool) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ToolCard, {
								tool,
								t,
								busy: isBusy(`toggle:${tool.id}`) || isBusy(`remove:${tool.id}`),
								confirming: confirmId === tool.id,
								copied: copiedId === tool.id,
								onCopy: () => void copyPrompt(tool),
								onToggle: () => {
									setConfirmId(null);
									mutate(`toggle:${tool.id}`, "/harness-port/tools/toggle", {
										id: tool.id,
										enabled: !tool.enabled
									}, tool.enabled ? "notice.disabled" : "notice.enabled");
								},
								onAskConfirm: () => setConfirmId(tool.id),
								onCancelConfirm: () => setConfirmId(null),
								onRemove: () => {
									if (confirmId === tool.id) {
										setConfirmId(null);
										mutate(`remove:${tool.id}`, "/harness-port/tools/remove", { id: tool.id }, "notice.removed");
									} else setConfirmId(tool.id);
								}
							}, tool.id))
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
						className: Workbench_module_css_default.section,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: Workbench_module_css_default.sectionHead,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("h2", {
								className: Workbench_module_css_default.sectionTitle,
								children: [t("section.plans"), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: Workbench_module_css_default.count,
									children: projects.length
								})]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: Workbench_module_css_default.sectionHint,
								children: t("section.plansHint")
							})] })
						}), projects.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: Workbench_module_css_default.emptyState,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: Workbench_module_css_default.emptyTitle,
								children: t("empty.plans.title")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: t("empty.plans.body") })]
						}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: Workbench_module_css_default.planList,
							children: projects.map((project) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PlanCard, {
								project,
								t,
								expanded: expandedPlan === project.id,
								onToggle: () => setExpandedPlan(expandedPlan === project.id ? null : project.id),
								targets,
								onSaveTarget: saveProjectTarget,
								onControl: controlProject,
								busyOp: busyOps.find((item) => item === `target:${project.id}` || item.startsWith(`control:${project.id}:`))
							}, project.id))
						})]
					})
				]
			});
		}
		const inject = ["slots", "locale"];
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "harness-port: locale dictionaries");
			ctx.slots.inject("plugins.tab", () => ctx.slots.register({
				name: "plugins.tab",
				id: "harness-port",
				order: 30,
				label: "移植工具",
				locale: NS
			}, Workbench));
		}
		exports.Workbench = Workbench;
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map