/**
 * DSH Client half of Harness Port Workbench.
 *
 * Contributes a root-scoped Plugins page tab. The Host owns the registry and
 * HTTP/SSE API; this module is presentation + explicit user actions only.
 */

import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { en, zh } from './locales'
import css from './Workbench.module.css'

const NS = 'harness-port'
const NOTEBOOK_ID = 'notebook-edit'
const CATEGORY_CLASS: Record<string, string> = {
  local: css.catLocal,
  'external-service': css.catExternal,
  'runtime-coupled': css.catRuntime,
  'host-ui': css.catHostUi,
  hybrid: css.catHybrid,
  unclassified: css.catUnclassified,
}
const STATUS_CLASS: Record<string, string> = {
  planned: css.planStatusPlanned,
  'in-progress': css.planStatusProgress,
  verifying: css.planStatusVerifying,
  done: css.planStatusDone,
  blocked: css.planStatusBlocked,
}

interface WorkbenchProps {
  t?: (key: string) => string
}

async function apiGet(path: string): Promise<any> {
  const res = await fetch(path, { headers: { accept: 'application/json' }, cache: 'no-store' })
  let data: any
  try { data = await res.json() } catch { data = null }
  if (!res.ok) throw new Error(data?.error ?? `HTTP ${res.status}`)
  return data
}

async function apiPost(path: string, body: unknown): Promise<any> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body),
  })
  let data: any
  try { data = await res.json() } catch { data = null }
  if (!res.ok) throw new Error(data?.error ?? `HTTP ${res.status}`)
  return data
}

/**
 * DSH's ui-theme publishes its product icon sprite in the document; native
 * controls reference it by `dsw-icon-<glyph>-<weight>`. Reusing the same
 * symbols keeps our glyphs (plus, trash, copy, play/pause, chevrons…) identical
 * to DSH across themes without importing a Client primitive module.
 */
function ProductIcon({ glyph, size = 16, weight = 'regular', className = '' }: { glyph: string; size?: number; weight?: 'regular' | 'medium'; className?: string }) {
  return <svg width={size} height={size} className={className} data-icon={`dsw-icon-${glyph}-${weight}`} aria-hidden="true"><use href={`#dsw-icon-${glyph}-${weight}`} /></svg>
}

function PlusIcon() { return <ProductIcon glyph="plus-outline" /> }
function TrashIcon() { return <ProductIcon glyph="trash-outline" size={16} /> }
function CheckIcon({ size = 14 }: { size?: number }) { return <ProductIcon glyph="check-outline" size={size} /> }
function ArrowIcon() { return <ProductIcon glyph="chevron-right-outline" size={12} /> }
function ChevronIcon({ open }: { open: boolean }) { return <ProductIcon glyph="chevron-down-outline" size={16} className={`${css.chevron} ${open ? css.chevronOpen : ''}`} /> }
function CopyIcon() { return <ProductIcon glyph="copy-outline" size={16} /> }
function PlayIcon() { return <ProductIcon glyph="play-outline" size={16} /> }
function PauseIcon() { return <ProductIcon glyph="pause-outline" size={16} /> }
function StopIcon() { return <ProductIcon glyph="stop-fill" size={16} /> }
function RefreshIcon() { return <ProductIcon glyph="refresh-outline" size={16} /> }
function AgentIcon() { return <ProductIcon glyph="agents-outline" size={16} /> }
function FolderIcon() { return <ProductIcon glyph="folder-open-outline" size={16} /> }
function PortIcon({ requested }: { requested: boolean }) {
  return <ProductIcon glyph={requested ? 'project-add-outline' : 'plugin-pinwheel-outline'} size={20} />
}

function shortId(id: string | null | undefined): string {
  if (!id) return ''
  return id.replace(/^session-/, '').slice(0, 8)
}

function targetSummary(target: any, t: (key: string) => string): string {
  if (!target) return t('target.none')
  const workspace = target.workspaceTitle || target.workspaceId
  return `${workspace} · ${target.sessionMode === 'new' ? t('target.newSession') : `${t('target.existingSession')} ${shortId(target.sessionId)}`}`
}

function ToolCard({ tool, t, busy, confirming, copied, onToggle, onRemove, onAskConfirm, onCancelConfirm, onCopy }: any) {
  const implemented = tool.status === 'implemented' && tool.implementation !== null
  const statusText = !implemented ? t('tool.requested') : tool.enabled ? t('tool.enabled') : t('tool.disabled')
  const confirmRef = useRef<HTMLButtonElement>(null)
  const deleteRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (confirming) confirmRef.current?.focus() }, [confirming])
  const cancelConfirm = () => {
    onCancelConfirm()
    requestAnimationFrame(() => deleteRef.current?.focus())
  }
  const deleteControls = confirming ? (
    <div className={css.confirmBox} onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); cancelConfirm() } }}>
      <div className={css.confirmButtons}>
        <button ref={confirmRef} type="button" className={css.dangerButton} disabled={busy} onClick={onRemove}>{busy ? '…' : t('tool.deleteConfirm')}</button>
        <button type="button" className={css.secondaryButton} disabled={busy} onClick={cancelConfirm}>{t('tool.cancel')}</button>
      </div>
      <span className={css.confirmHint}>{t('tool.deleteHint')}</span>
    </div>
  ) : (
    <button ref={deleteRef} type="button" className={css.ghostDanger} disabled={busy} onClick={onAskConfirm} aria-label={`${t('a11y.removeTool')}: ${tool.displayName}`}>
      <TrashIcon />{t('tool.delete')}
    </button>
  )
  return (
    <article className={`${css.toolCard} ${!implemented ? css.toolCardRequested : ''}`} data-tool-id={tool.id}>
      <div className={css.toolMain}>
        <div className={`${css.toolIcon} ${implemented && tool.enabled ? css.toolIconActive : ''}`}><PortIcon requested={!implemented} /></div>
        <div className={css.toolBody}>
          <div className={css.toolTitleRow}>
            <h3 className={css.toolName}>{tool.displayName}</h3>
            <span className={`${css.statusBadge} ${!implemented ? css.statusRequested : tool.enabled ? css.statusEnabled : css.statusDisabled}`}>
              <span className={css.statusDot} />{statusText}
            </span>
            {tool.verified && <span className={css.verifiedBadge}><CheckIcon />{t('tool.verified')}</span>}
          </div>
          <p className={css.toolSummary}>{tool.summary}</p>
          <div className={css.metaRow}>
            <span className={css.sourceTag}>{tool.sourceHarness}</span>
            <ArrowIcon />
            <span className={css.sourceTool}>{tool.sourceTool}</span>
            <ArrowIcon />
            {tool.dshTools.length > 0
              ? tool.dshTools.map((name: string) => <code key={name} className={css.toolCode}>{name}</code>)
              : <span className={css.mutedSmall}>{t('tool.noTool')}</span>}
          </div>
          <div className={css.toolFoot}>
            <span className={`${css.categoryChip} ${CATEGORY_CLASS[tool.category] ?? css.catUnclassified}`}>{t(`category.${tool.category}`)}</span>
            {tool.notes && <span className={css.toolNote}>{tool.notes}</span>}
            <span className={css.idText}>{tool.id}</span>
          </div>
          {tool.target && <div className={css.toolTarget}><FolderIcon />{t('target.label')}：{targetSummary(tool.target, t)}</div>}
        </div>
      </div>
      {implemented ? (
        <div className={css.toolActions}>
          <div className={css.toggleWrap}>
            <button
              type="button"
              role="switch"
              aria-checked={tool.enabled}
              aria-disabled={busy}
              aria-label={`${t('a11y.toggleTool')}: ${tool.displayName}`}
              className={css.switch}
              onClick={() => { if (!busy) onToggle() }}
            ><span className={css.switchThumb} /></button>
            <span className={css.switchLabel}>{tool.enabled ? t('tool.enabled') : t('tool.disabled')}</span>
          </div>
          {deleteControls}
        </div>
      ) : (
        <div className={css.requestSide}>
          <span>{t('tool.requestHint')}</span>
          <div className={css.requestActions}>
            <button type="button" className={css.copyButton} disabled={busy} onClick={onCopy}>{copied ? <CheckIcon /> : <CopyIcon />}{copied ? t('tool.copied') : t('tool.copyPrompt')}</button>
            {deleteControls}
          </div>
        </div>
      )}
    </article>
  )
}

const EXEC_LABEL_KEY: Record<string, string> = {
  idle: 'exec.idle',
  starting: 'exec.starting',
  running: 'exec.running',
  pausing: 'exec.pausing',
  paused: 'exec.paused',
  cancelling: 'exec.cancelling',
  cancelled: 'exec.cancelled',
  awaiting_review: 'exec.awaitingReview',
  failed: 'exec.failed',
}
const EXEC_CLASS: Record<string, string> = {
  idle: css.execIdle,
  starting: css.execRunning,
  running: css.execRunning,
  pausing: css.execWarn,
  paused: css.execPaused,
  cancelling: css.execWarn,
  cancelled: css.execIdle,
  awaiting_review: css.execSuccess,
  failed: css.execFailed,
}
const EDITABLE_EXEC = new Set(['idle', 'failed', 'cancelled'])

function TargetFields({ t, targets, value, onChange, disabled = false }: any) {
  const workspace = (targets.workspaces ?? []).find((item: any) => item.id === value.workspaceId)
  const sessions = (workspace?.sessions ?? []).filter((session: any) => !session.blank)
  return (
    <div className={css.targetEditor}>
      <div className={css.targetGrid}>
        <label className={css.field}>
          <span>{t('target.workspace')} <b>*</b></span>
          <select disabled={disabled} value={value.workspaceId} onChange={(event) => onChange({ ...value, workspaceId: event.target.value, sessionId: '' })}>
            <option value="">{t('target.chooseWorkspace')}</option>
            {(targets.workspaces ?? []).map((item: any) => <option key={item.id} value={item.id}>{item.title} — {item.path}{item.status === 'missing-dir' ? ` (${t('target.missingDir')})` : ''}</option>)}
          </select>
        </label>
        <label className={css.field}>
          <span>{t('target.sessionMode')}</span>
          <select disabled={disabled} value={value.sessionMode} onChange={(event) => onChange({ ...value, sessionMode: event.target.value, sessionId: '' })}>
            <option value="new">{t('target.newSession')}</option>
            <option value="existing">{t('target.existingSession')}</option>
          </select>
        </label>
        {value.sessionMode === 'existing' && (
          <label className={css.field}>
            <span>{t('target.session')} <b>*</b></span>
            <select disabled={disabled || !workspace} value={value.sessionId} onChange={(event) => onChange({ ...value, sessionId: event.target.value })}>
              <option value="">{t('target.chooseSession')}</option>
              {sessions.map((session: any) => <option key={session.id} value={session.id} disabled={session.running}>{session.title ?? t('target.untitled')} · {shortId(session.id)}{session.running ? ` (${t('target.running')})` : ''}</option>)}
            </select>
          </label>
        )}
      </div>
      {workspace && <div className={css.targetHint}><FolderIcon /><span>{workspace.path}{value.sessionMode === 'existing' && sessions.length === 0 ? ` · ${t('target.noSessions')}` : ''}</span></div>}
      {!workspace && <div className={css.targetHint}>{t('target.chooseWorkspaceHint')}</div>}
      {targets.warning && <div className={css.targetWarning}>{targets.warning}</div>}
      {!targets.available && <div className={css.targetWarning}>{t('target.unavailable')}</div>}
    </div>
  )
}

function PlanCard({ project, t, expanded, onToggle, targets, onSaveTarget, onControl, busyOp }: any) {
  const analysis = project.analysis ?? {}
  const done = new Set<string>(Array.isArray(project.completedSteps) ? project.completedSteps : [])
  const percent = project.progress?.percent ?? 0
  const stepCount = project.progress?.total ?? 0
  const execution = project.execution ?? { state: 'idle', sessionId: null, lastKnownAgentStatus: 'unknown' }
  const state = execution.state ?? 'idle'
  const editable = EDITABLE_EXEC.has(state)
  const [draft, setDraft] = useState({ workspaceId: project.target?.workspaceId ?? '', sessionMode: project.target?.sessionMode ?? 'new', sessionId: project.target?.sessionId ?? '' })
  useEffect(() => {
    setDraft({ workspaceId: project.target?.workspaceId ?? '', sessionMode: project.target?.sessionMode ?? 'new', sessionId: project.target?.sessionId ?? '' })
  }, [project.id, project.target?.workspaceId, project.target?.sessionMode, project.target?.sessionId])
  const controlBusy = typeof busyOp === 'string' && busyOp.startsWith(`control:${project.id}:`)
  const targetBusy = busyOp === `target:${project.id}`
  const anyBusy = controlBusy || targetBusy
  const target = project.target
  const targetText = target ? targetSummary(target, t) : t('target.none')
  const assigned = execution.sessionId
    ? `${execution.sessionTitle || t('exec.sessionAgent')} · ${shortId(execution.sessionId)}`
    : t('exec.noAgent')
  const active = ['running', 'starting', 'pausing', 'cancelling', 'paused', 'awaiting_review'].includes(state)
  const canPause = state === 'running' || state === 'starting'
  const canResume = state === 'paused' || state === 'awaiting_review'
  const canCancel = active && state !== 'cancelling'
  return (
    <article className={css.planCard} data-plan-id={project.id} data-execution-state={state}>
      <div className={css.planHead}>
        <div className={css.planHeading}>
          <span className={css.planGlyph}><PortIcon requested={false} /></span>
          <div className={css.planTitleBlock}>
            <div className={css.planTitleRow}>
              <h3>{project.title}</h3>
              <span className={`${css.planStatus} ${STATUS_CLASS[project.status] ?? ''}`}>{t(`status.${project.status}`)}</span>
            </div>
            <div className={css.planSubRow}>
              <span className={`${css.categoryChip} ${CATEGORY_CLASS[project.category] ?? ''}`}>{t(`category.${project.category}`)}</span>
              <span className={css.metaText}>{t('plan.complexity')}: {t(`complexity.${project.complexity}`)}</span>
              <span className={css.metaText}>{project.harness} · {project.tool}</span>
            </div>
          </div>
        </div>
        <div className={css.planProgress}>
          <div className={css.progressLabel}><span>{t('plan.progress')}</span><span>{done.size}/{stepCount}</span></div>
          <div className={css.progressTrack} role="progressbar" aria-label={t('plan.progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`${done.size}/${stepCount}, ${percent}%`}>
            <div className={css.progressFill} style={{ width: `${percent}%` }} />
          </div>
        </div>
        <button type="button" className={css.planToggle} onClick={onToggle} aria-expanded={expanded} aria-controls={`harness-port-plan-${project.id}`} aria-label={`${t('a11y.togglePlan')}: ${project.title}`}>
          <ChevronIcon open={expanded} />
        </button>
      </div>

      <div className={css.executionBar}>
        <div className={css.executionInfo}>
          <span className={`${css.execBadge} ${EXEC_CLASS[state] ?? css.execIdle}`}><span className={css.statusDot} />{t(EXEC_LABEL_KEY[state] ?? 'exec.idle')}</span>
          <div className={css.executionText}>
            <div className={css.executionAgent}><AgentIcon /><strong>{t('exec.agent')}:</strong> {assigned}</div>
            <div className={css.executionTarget}><FolderIcon /><span>{execution.sessionId ? `${execution.workspaceTitle ?? ''} · ${execution.workspacePath ?? ''}` : targetText}</span></div>
            {state === 'awaiting_review' && <div className={css.executionHint}>{t('exec.awaitingHint')}</div>}
            {execution.lastError && <div className={css.executionError}>{t('exec.lastError')}: {execution.lastError}</div>}
          </div>
        </div>
        <div className={css.executionActions}>
          {editable && (
            <button type="button" className={`${css.primaryButton} ${css.smallButton}`} disabled={anyBusy || !project.target} title={!project.target ? t('exec.targetRequired') : undefined} onClick={() => onControl(project.id, 'start')}>
              <PlayIcon />{state === 'failed' || state === 'cancelled' ? t('exec.restart') : t('exec.start')}
            </button>
          )}
          {canResume && (
            <button type="button" className={`${css.primaryButton} ${css.smallButton}`} disabled={anyBusy} onClick={() => onControl(project.id, 'resume')}>
              <PlayIcon />{state === 'paused' ? t('exec.resume') : t('exec.continue')}
            </button>
          )}
          {canPause && (
            <button type="button" className={`${css.secondaryButton} ${css.smallButton}`} disabled={anyBusy} onClick={() => onControl(project.id, 'pause')}>
              <PauseIcon />{state === 'starting' ? t('exec.pausing') : t('exec.pause')}
            </button>
          )}
          {canCancel && (
            <button type="button" className={`${css.outlineDangerButton} ${css.smallButton}`} disabled={anyBusy} onClick={() => onControl(project.id, 'cancel')}>
              <StopIcon />{state === 'pausing' ? t('exec.cancelling') : t('exec.cancel')}
            </button>
          )}
          {anyBusy && <span className={css.executionPending} role="status">{t('exec.working')}</span>}
        </div>
      </div>
      {editable && !project.target && <div className={css.executionNeedTarget}>{t('exec.targetRequired')}</div>}

      {expanded && (
        <div className={css.planDetails} id={`harness-port-plan-${project.id}`}>
          <p className={css.verdict}><strong>{t('plan.verdict')}：</strong>{analysis.verdict ?? project.summary}</p>
          {project.summary && <p className={css.planSummary}>{project.summary}</p>}
          {editable && (
            <div className={css.targetSection}>
              <div className={css.detailLabel}>{t('target.title')}</div>
              <TargetFields t={t} targets={targets} value={draft} onChange={setDraft} disabled={anyBusy} />
              <div className={css.targetActions}>
                <button type="button" className={`${css.secondaryButton} ${css.smallButton}`} disabled={anyBusy || !draft.workspaceId || (draft.sessionMode === 'existing' && !draft.sessionId)} onClick={() => onSaveTarget(project.id, { workspaceId: draft.workspaceId, sessionMode: draft.sessionMode, sessionId: draft.sessionMode === 'existing' ? draft.sessionId : null })}>
                  {targetBusy ? t('target.saving') : t('target.save')}
                </button>
                <span className={css.targetSaved}>{project.target ? t('target.current') : t('target.notSet')}: {targetText}</span>
              </div>
            </div>
          )}
          <div className={css.detailGrid}>
            <div>
              <div className={css.detailLabel}>{t('plan.signals')}</div>
              <div className={css.signalWrap}>
                {(analysis.signals ?? []).map((signal: string) => <code key={signal} className={css.signal}>{signal}</code>)}
              </div>
            </div>
            <div>
              <div className={css.detailLabel}>{t('plan.complexity')}</div>
              <div className={css.detailValue}>{t(`complexity.${project.complexity}`)} · {analysis.categoryLabel ?? ''}</div>
            </div>
          </div>
          <div className={css.detailLabel}>{t('plan.steps')}</div>
          <ol className={css.stepList}>
            {(analysis.steps ?? []).map((step: any) => {
              const complete = done.has(step.id)
              return (
                <li key={step.id} className={`${css.stepItem} ${complete ? css.stepDone : ''}`}>
                  <span className={css.stepMark} role="img" aria-label={complete ? t('plan.stepDone') : t('plan.stepPending')}>{complete ? <CheckIcon size={12} /> : null}</span>
                  <span className={css.stepTitle}>{step.title}</span>
                  <code className={css.stepId}>{step.id}</code>
                </li>
              )
            })}
          </ol>
          {project.note && <p className={css.planNote}><strong>{t('plan.note')}：</strong>{project.note}</p>}
          {analysis.evidence && <p className={css.planNote}><strong>{t('plan.evidence')}：</strong>{analysis.evidence}</p>}
        </div>
      )}
    </article>
  )
}

function emptyForm() {
  return { harness: '', tool: '', summary: '', category: 'unclassified', notes: '', workspaceId: '', sessionMode: 'new', sessionId: '' }
}

export function Workbench(props: WorkbenchProps) {
  const fallbackT = (key: string) => zh[key] ?? en[key] ?? key
  const t = props?.t ?? fallbackT
  const [snapshot, setSnapshot] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busyOps, setBusyOps] = useState<string[]>([])
  const [stale, setStale] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [targets, setTargets] = useState<any>({ available: false, workspaces: [] })
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState(emptyForm())
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [expandedPlan, setExpandedPlan] = useState<string | null>(null)
  const aliveRef = useRef(true)
  const hasLoadedRef = useRef(false)
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const harnessInputRef = useRef<HTMLInputElement>(null)
  const toolInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    aliveRef.current = true
    const refresh = () => {
      apiGet('/harness-port/state')
        .then((next) => {
          if (!aliveRef.current) return
          hasLoadedRef.current = true
          setSnapshot(next)
          setStale(false)
        })
        .catch((cause) => {
          if (!aliveRef.current) return
          if (!hasLoadedRef.current) setError(String(cause?.message ?? cause))
          else setStale(true)
        })
    }
    refresh()
    void refreshTargets()
    const source = new EventSource('/harness-port/events')
    source.onmessage = () => refresh()
    source.onerror = () => refresh()
    return () => {
      aliveRef.current = false
      source.close()
    }
  }, [])

  useEffect(() => {
    if (showAdd) harnessInputRef.current?.focus()
  }, [showAdd])

  const isBusy = (kind: string) => busyOps.includes(kind)
  const markBusy = (kind: string) => setBusyOps((current) => current.includes(kind) ? current : [...current, kind])
  const clearBusy = (kind: string) => setBusyOps((current) => current.filter((item) => item !== kind))
  const closeAdd = () => {
    setShowAdd(false)
    requestAnimationFrame(() => addButtonRef.current?.focus())
  }

  async function refreshTargets() {
    try {
      const next = await apiGet('/harness-port/targets')
      if (aliveRef.current) setTargets(next)
    } catch (cause: any) {
      if (aliveRef.current) setTargets({ available: false, workspaces: [], warning: String(cause?.message ?? cause) })
    }
  }

  async function mutate(kind: string, path: string, body: unknown, successKey: string): Promise<boolean> {
    markBusy(kind)
    setError(null)
    setNotice(null)
    try {
      const result = await apiPost(path, body)
      if (aliveRef.current) {
        if (result?.state) setSnapshot(result.state)
        setNotice(t(successKey))
        void refreshTargets()
      }
      return true
    } catch (cause: any) {
      if (aliveRef.current) setError(String(cause?.message ?? cause))
      return false
    } finally {
      if (aliveRef.current) clearBusy(kind)
    }
  }

  async function refreshNow() {
    markBusy('refresh')
    setError(null)
    try {
      const next = await apiGet('/harness-port/state')
      if (aliveRef.current) {
        hasLoadedRef.current = true
        setSnapshot(next)
        setStale(false)
      }
      void refreshTargets()
    } catch (cause: any) {
      if (aliveRef.current) setError(String(cause?.message ?? cause))
    } finally {
      if (aliveRef.current) clearBusy('refresh')
    }
  }

  async function submitAdd(event: FormEvent) {
    event.preventDefault()
    if (!form.harness.trim() || !form.tool.trim() || !form.workspaceId || (form.sessionMode === 'existing' && !form.sessionId)) {
      setError(!form.harness.trim() || !form.tool.trim() ? t('add.validation') : t('add.validationTarget'))
      if (!form.harness.trim()) harnessInputRef.current?.focus()
      else if (!form.tool.trim()) toolInputRef.current?.focus()
      return
    }
    const body = {
      ...form,
      target: { workspaceId: form.workspaceId, sessionMode: form.sessionMode, sessionId: form.sessionMode === 'existing' ? form.sessionId : null },
    }
    const ok = await mutate('add', '/harness-port/tools/add', body, 'notice.requested')
    if (ok) {
      setForm(emptyForm())
      setShowAdd(false)
      requestAnimationFrame(() => addButtonRef.current?.focus())
    }
  }

  async function copyPrompt(tool: any) {
    const prompt = [
      `请使用 Harness Port Workbench 分析并移植这个请求：${tool.id}`,
      `来源 harness：${tool.sourceHarness}`,
      `目标工具：${tool.sourceTool}`,
      `行为摘要：${tool.summary}`,
      tool.notes ? `补充说明：${tool.notes}` : '',
      '先调用 port_analyze_target 形成范围与计划，再按 port_playbook 实施并验证。仅完成分析/登记并不代表已经移植。',
    ].filter(Boolean).join('\n')
    try {
      await navigator.clipboard.writeText(prompt)
      if (aliveRef.current) {
        setCopiedId(tool.id)
        setError(null)
        setNotice(t('notice.copied'))
      }
    } catch {
      if (aliveRef.current) setError(t('notice.copyFailed'))
    }
  }

  function saveProjectTarget(id: string, target: any) {
    void mutate(`target:${id}`, '/harness-port/projects/target', { id, target }, 'notice.targetSaved')
  }

  function controlProject(id: string, action: 'start' | 'pause' | 'resume' | 'cancel') {
    const key = { start: 'notice.starting', pause: 'notice.pauseRequested', resume: 'notice.resuming', cancel: 'notice.cancelRequested' }[action]
    void mutate(`control:${id}:${action}`, '/harness-port/projects/control', { id, action }, key)
  }

  if (snapshot === null) {
    return (
      <div className={css.root}>
        <div className={error ? css.loadingError : css.loading} role={error ? 'alert' : 'status'}>{error ?? t('loading')}</div>
        {error && <button type="button" className={css.secondaryButton} onClick={() => void refreshNow()}>{t('error.retry')}</button>}
      </div>
    )
  }

  const tools = snapshot.tools ?? []
  const projects = snapshot.projects ?? []
  const stats = snapshot.stats ?? {}
  const hasNotebook = tools.some((row: any) => row.id === NOTEBOOK_ID && row.status === 'implemented' && row.enabled)

  return (
    <div className={css.root}>
      <header className={css.hero}>
        <div className={css.heroCopy}>
          <div className={css.eyebrow}>{t('hero.eyebrow')}<span className={css.version}>v{snapshot.version}</span></div>
          <h1 className={css.title}>{t('hero.title')}</h1>
          <p className={css.subtitle}>{t('hero.subtitle')}</p>
        </div>
        <button ref={addButtonRef} type="button" className={css.primaryButton} aria-label={t('a11y.openAdd')} aria-expanded={showAdd} aria-controls="harness-port-add-panel" onClick={() => { if (showAdd) closeAdd(); else { setShowAdd(true); setNotice(null) } }}>
          <PlusIcon />{t('hero.add')}
        </button>
      </header>

      <div className={css.statsGrid}>
        <div className={`${css.statCard} ${css.statEnabled}`}><span className={css.statValue}>{stats.enabled ?? 0}</span><span className={css.statLabel}>{t('stats.enabled')}</span></div>
        <div className={css.statCard}><span className={css.statValue}>{stats.disabled ?? 0}</span><span className={css.statLabel}>{t('stats.disabled')}</span></div>
        <div className={css.statCard}><span className={css.statValue}>{stats.requested ?? 0}</span><span className={css.statLabel}>{t('stats.requested')}</span></div>
        <div className={css.statCard}><span className={css.statValue}>{stats.projects ?? 0}</span><span className={css.statLabel}>{t('stats.plans')}</span></div>
      </div>

      {notice && <div className={css.noticeBanner} role="status"><span className={css.noticeIcon}><CheckIcon size={14} /></span>{notice}</div>}
      {error && (
        <div className={css.errorBanner} role="alert">
          <span><strong>{t('error.title')}：</strong>{error}</span>
          <button type="button" className={css.linkButton} disabled={isBusy('refresh')} onClick={() => void refreshNow()}>{t('error.retry')}</button>
        </div>
      )}
      {stale && (
        <div className={css.staleBanner} role="status">
          <span>{t('error.stale')}</span>
          <button type="button" className={css.linkButton} disabled={isBusy('refresh')} onClick={() => void refreshNow()}>{t('error.retry')}</button>
        </div>
      )}

      {showAdd && (
        <form className={css.addPanel} id="harness-port-add-panel" onSubmit={submitAdd}>
          <div className={css.addHeader}>
            <div>
              <h2 className={css.addTitle}>{t('add.title')}</h2>
              <p className={css.addSubtitle}>{t('add.subtitle')}</p>
            </div>
            <button type="button" className={css.iconButton} onClick={closeAdd} aria-label={t('add.cancel')}>×</button>
          </div>
          <div className={css.formGrid}>
            <label className={css.field}><span>{t('add.harness')} <b>*</b></span><input ref={harnessInputRef} required value={form.harness} onChange={(event) => { setForm({ ...form, harness: event.target.value }); if (error === t('add.validation')) setError(null) }} placeholder={t('add.harnessPlaceholder')} /></label>
            <label className={css.field}><span>{t('add.tool')} <b>*</b></span><input ref={toolInputRef} required value={form.tool} onChange={(event) => { setForm({ ...form, tool: event.target.value }); if (error === t('add.validation')) setError(null) }} placeholder={t('add.toolPlaceholder')} /></label>
            <label className={`${css.field} ${css.fieldWide}`}><span>{t('add.summary')}</span><textarea rows={2} value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} placeholder={t('add.summaryPlaceholder')} /></label>
            <label className={css.field}><span>{t('add.category')}</span><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{(snapshot.categories ?? ['unclassified']).map((category: string) => <option key={category} value={category}>{t(`category.${category}`)}</option>)}</select></label>
            <label className={`${css.field} ${css.fieldWide}`}><span>{t('add.notes')}</span><input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder={t('add.notesPlaceholder')} /></label>
          </div>
          <div className={css.formSectionTitle}><FolderIcon />{t('target.addTitle')}</div>
          <TargetFields
            t={t}
            targets={targets}
            value={form}
            onChange={(next: any) => {
              setForm({ ...form, workspaceId: next.workspaceId, sessionMode: next.sessionMode, sessionId: next.sessionId })
              if (error === t('add.validationTarget')) setError(null)
            }}
          />
          <div className={css.addFooter}>
            <button type="submit" className={css.primaryButton} disabled={isBusy('add')}>{isBusy('add') ? t('add.submitting') : t('add.submit')}</button>
            <button type="button" className={css.secondaryButton} onClick={closeAdd}>{t('add.cancel')}</button>
            <div className={css.restoreBox}>
              <button type="button" className={css.linkButton} disabled={hasNotebook || isBusy('restore')} onClick={() => void mutate('restore', '/harness-port/tools/restore', { id: NOTEBOOK_ID }, 'notice.restored')}>{isBusy('restore') ? t('add.restoring') : t('add.restore')}</button>
              <span>{t('add.restoreHint')}</span>
            </div>
          </div>
        </form>
      )}

      <section className={css.section}>
        <div className={css.sectionHead}>
          <div>
            <h2 className={css.sectionTitle}>{t('section.tools')}<span className={css.count}>{tools.length}</span></h2>
            <p className={css.sectionHint}>{t('section.toolsHint')}</p>
          </div>
        </div>
        {tools.length === 0 ? (
          <div className={css.emptyState}><div className={css.emptyTitle}>{t('empty.tools.title')}</div><p>{t('empty.tools.body')}</p></div>
        ) : (
          <div className={css.toolList}>
            {tools.map((tool: any) => (
              <ToolCard
                key={tool.id}
                tool={tool}
                t={t}
                busy={isBusy(`toggle:${tool.id}`) || isBusy(`remove:${tool.id}`)}
                confirming={confirmId === tool.id}
                copied={copiedId === tool.id}
                onCopy={() => void copyPrompt(tool)}
                onToggle={() => { setConfirmId(null); void mutate(`toggle:${tool.id}`, '/harness-port/tools/toggle', { id: tool.id, enabled: !tool.enabled }, tool.enabled ? 'notice.disabled' : 'notice.enabled') }}
                onAskConfirm={() => setConfirmId(tool.id)}
                onCancelConfirm={() => setConfirmId(null)}
                onRemove={() => {
                  if (confirmId === tool.id) {
                    setConfirmId(null)
                    void mutate(`remove:${tool.id}`, '/harness-port/tools/remove', { id: tool.id }, 'notice.removed')
                  } else {
                    setConfirmId(tool.id)
                  }
                }}
              />
            ))}
          </div>
        )}
      </section>

      <section className={css.section}>
        <div className={css.sectionHead}>
          <div>
            <h2 className={css.sectionTitle}>{t('section.plans')}<span className={css.count}>{projects.length}</span></h2>
            <p className={css.sectionHint}>{t('section.plansHint')}</p>
          </div>
        </div>
        {projects.length === 0 ? (
          <div className={css.emptyState}><div className={css.emptyTitle}>{t('empty.plans.title')}</div><p>{t('empty.plans.body')}</p></div>
        ) : (
          <div className={css.planList}>
            {projects.map((project: any) => (
              <PlanCard
                key={project.id}
                project={project}
                t={t}
                expanded={expandedPlan === project.id}
                onToggle={() => setExpandedPlan(expandedPlan === project.id ? null : project.id)}
                targets={targets}
                onSaveTarget={saveProjectTarget}
                onControl={controlProject}
                busyOp={busyOps.find((item) => item === `target:${project.id}` || item.startsWith(`control:${project.id}:`))}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export const inject = ['slots', 'locale']

interface ClientContext {
  effect: (callback: () => unknown, label?: string) => void
  locale: { register: (ns: string, dicts: Record<string, Record<string, string>>) => unknown }
  slots: { inject: (slot: string, register: () => unknown) => void; register: (meta: Record<string, unknown>, component: unknown) => unknown }
}

export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'harness-port: locale dictionaries')
  ctx.slots.inject('plugins.tab', () => ctx.slots.register({
    name: 'plugins.tab',
    id: 'harness-port',
    order: 30,
    label: '移植工具',
    locale: NS,
  }, Workbench))
}
