/**
 * Pure execution-state helpers shared by the Host scheduler and its tests.
 *
 * State meanings:
 * - running / starting / pausing / cancelling are in-flight intentions.
 * - paused / awaiting_review keep the assigned Session for Resume/Continue.
 * - cancelled / failed are terminal until a deliberate restart.
 */

export const EXECUTION_STATES = [
  'idle', 'starting', 'running', 'pausing', 'paused',
  'cancelling', 'cancelled', 'awaiting_review', 'failed',
]

export const IN_FLIGHT_STATES = new Set(['starting', 'running', 'pausing', 'cancelling'])
export const ACTIVE_EXECUTION = new Set(['starting', 'running', 'pausing', 'paused', 'cancelling', 'awaiting_review'])
export const EDITABLE_TARGET_STATES = new Set(['idle', 'failed', 'cancelled'])

const ACTIVE = new Set(ACTIVE_EXECUTION)
const IN_FLIGHT = new Set(IN_FLIGHT_STATES)

export function defaultExecution() {
  return {
    state: 'idle',
    sessionId: null,
    sessionTitle: null,
    workspaceId: null,
    workspaceTitle: null,
    workspacePath: null,
    runId: null,
    runCount: 0,
    startedAt: null,
    lastPromptAt: null,
    pausedAt: null,
    completedAt: null,
    updatedAt: null,
    lastError: null,
    lastKnownAgentStatus: 'unknown',
  }
}

/**
 * Reconcile a task with a live DSH Agent's observed status.
 * Unknown statuses are ignored so an unexpected runtime value never corrupts
 * persisted task state. Timestamps are set only on the transition that owns them.
 */
export function reconcileWithLiveAgent(execution, actualStatus, now) {
  if (actualStatus !== 'idle' && actualStatus !== 'running') return { changed: false, execution }
  let state = execution.state
  if (actualStatus === 'running' && (state === 'starting' || state === 'paused' || state === 'awaiting_review' || state === 'pausing')) state = 'running'
  if (actualStatus === 'idle' && state === 'starting') state = 'awaiting_review'
  if (actualStatus === 'idle' && state === 'running') state = 'awaiting_review'
  if (actualStatus === 'idle' && state === 'pausing') state = 'paused'
  if (actualStatus === 'idle' && state === 'cancelling') state = 'cancelled'
  if (state === execution.state && execution.lastKnownAgentStatus === actualStatus) return { changed: false, execution }
  return {
    changed: true,
    execution: {
      ...execution,
      state,
      lastKnownAgentStatus: actualStatus,
      updatedAt: now,
      pausedAt: state === 'paused' && execution.state !== 'paused' ? now : state === 'running' ? null : execution.pausedAt,
      completedAt: state === 'running' ? null : (state === 'cancelled' || state === 'awaiting_review') && !execution.completedAt ? now : execution.completedAt,
    },
  }
}

/**
 * Recover an in-flight task when no live Agent object exists for its Session
 * (for example after Host/Desktop restart). DSH's session state is the only
 * evidence available; never fabricate a running Agent if the Session is idle.
 */
export function recoverWithoutLiveAgent(execution, sessionRunning, now) {
  if (!IN_FLIGHT.has(execution.state)) return { changed: false, execution }
  if (sessionRunning) {
    if (execution.lastKnownAgentStatus === 'running') return { changed: false, execution }
    return { changed: true, execution: { ...execution, lastKnownAgentStatus: 'running', updatedAt: now } }
  }
  const restartNote = 'The Host restarted while this task was in flight. Review the Session output and saved plan before continuing.'
  if (execution.state === 'starting') {
    return {
      changed: true,
      execution: {
        ...execution,
        state: 'failed',
        lastKnownAgentStatus: 'idle',
        lastError: restartNote,
        updatedAt: now,
      },
    }
  }
  const next = reconcileWithLiveAgent(execution, 'idle', now)
  if (!next.changed) return next
  return {
    changed: true,
    execution: { ...next.execution, lastError: execution.state === 'running' ? restartNote : next.execution.lastError },
  }
}

/**
 * Plan status is intentionally conservative: reconciliation can move an
 * unfinished plan into review, but never marks it done.
 */
export function reconcilePlanStatus(planStatus, executionState) {
  if (executionState === 'awaiting_review' && (planStatus === 'planned' || planStatus === 'in-progress')) return 'verifying'
  return planStatus
}

export function nextActionForState(state) {
  return {
    canStart: EDITABLE_TARGET_STATES.has(state),
    canPause: state === 'running' || state === 'starting',
    canResume: state === 'paused' || state === 'awaiting_review',
    canCancel: ACTIVE.has(state) && state !== 'cancelling',
    canEditTarget: EDITABLE_TARGET_STATES.has(state),
  }
}
