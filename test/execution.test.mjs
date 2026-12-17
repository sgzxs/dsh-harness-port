import assert from 'node:assert/strict'
import test from 'node:test'

import {
  ACTIVE_EXECUTION,
  EXECUTION_STATES,
  defaultExecution,
  nextActionForState,
  reconcilePlanStatus,
  reconcileWithLiveAgent,
  recoverWithoutLiveAgent,
} from '../lib/execution.js'

const NOW = 10_000
const execution = (state, extra = {}) => ({ ...defaultExecution(), state, ...extra })

test('a live idle Agent settles running intentions without falsely marking completion', () => {
  const running = reconcileWithLiveAgent(execution('running', { lastKnownAgentStatus: 'running', sessionId: 's-1' }), 'idle', NOW)
  assert.equal(running.changed, true)
  assert.equal(running.execution.state, 'awaiting_review')
  assert.equal(running.execution.lastKnownAgentStatus, 'idle')
  assert.equal(running.execution.completedAt, NOW)
  assert.equal(running.execution.updatedAt, NOW)
  assert.equal(running.execution.runCount, 0)

  const pausing = reconcileWithLiveAgent(execution('pausing', { lastKnownAgentStatus: 'running' }), 'idle', NOW)
  assert.equal(pausing.execution.state, 'paused')
  assert.equal(pausing.execution.pausedAt, NOW)
  assert.equal(pausing.execution.completedAt, null)

  const cancelling = reconcileWithLiveAgent(execution('cancelling', { lastKnownAgentStatus: 'running' }), 'idle', NOW)
  assert.equal(cancelling.execution.state, 'cancelled')
  assert.equal(cancelling.execution.completedAt, NOW)

  const starting = reconcileWithLiveAgent(execution('starting'), 'idle', NOW)
  assert.equal(starting.execution.state, 'awaiting_review')
})

test('a live running Agent restores working state and clears pause/completion markers', () => {
  const paused = reconcileWithLiveAgent(execution('paused', { pausedAt: 50, completedAt: 60, lastKnownAgentStatus: 'idle' }), 'running', NOW)
  assert.equal(paused.execution.state, 'running')
  assert.equal(paused.execution.pausedAt, null)
  assert.equal(paused.execution.completedAt, null)
  assert.equal(paused.execution.lastKnownAgentStatus, 'running')

  const reviewing = reconcileWithLiveAgent(execution('awaiting_review', { completedAt: 60, lastKnownAgentStatus: 'idle' }), 'running', NOW)
  assert.equal(reviewing.execution.state, 'running')
  assert.equal(reviewing.execution.completedAt, null)

  const pausing = reconcileWithLiveAgent(execution('pausing', { lastKnownAgentStatus: 'running' }), 'running', NOW)
  assert.equal(pausing.execution.state, 'running')

  const starting = reconcileWithLiveAgent(execution('starting'), 'running', NOW)
  assert.equal(starting.execution.state, 'running')
})

test('already settled and unknown-status observations are stable and do not mutate input', () => {
  const settled = Object.freeze(execution('awaiting_review', { lastKnownAgentStatus: 'idle', completedAt: 123 }))
  assert.deepEqual(reconcileWithLiveAgent(settled, 'idle', NOW), { changed: false, execution: settled })
  assert.deepEqual(reconcileWithLiveAgent(settled, 'unknown', NOW), { changed: false, execution: settled })
  assert.deepEqual(reconcileWithLiveAgent(settled, 'booting', NOW), { changed: false, execution: settled })

  const active = execution('running', { lastKnownAgentStatus: 'running', completedAt: null })
  const again = reconcileWithLiveAgent(active, 'running', NOW)
  assert.equal(again.changed, false)
  assert.equal(again.execution, active)
})

test('detached in-flight recovery never leaves a phantom running Agent after Host restart', () => {
  const running = recoverWithoutLiveAgent(execution('running', { lastKnownAgentStatus: 'running', runId: 'r-1' }), false, NOW)
  assert.equal(running.changed, true)
  assert.equal(running.execution.state, 'awaiting_review')
  assert.equal(running.execution.lastKnownAgentStatus, 'idle')
  assert.equal(running.execution.completedAt, NOW)
  assert.match(running.execution.lastError, /restarted/i)

  const starting = recoverWithoutLiveAgent(execution('starting', { lastKnownAgentStatus: 'running' }), false, NOW)
  assert.equal(starting.execution.state, 'failed')
  assert.equal(starting.execution.lastKnownAgentStatus, 'idle')
  assert.match(starting.execution.lastError, /restarted/i)

  const pausing = recoverWithoutLiveAgent(execution('pausing', { lastKnownAgentStatus: 'running' }), false, NOW)
  assert.equal(pausing.execution.state, 'paused')
  assert.equal(pausing.execution.pausedAt, NOW)

  const cancelling = recoverWithoutLiveAgent(execution('cancelling', { lastKnownAgentStatus: 'running' }), false, NOW)
  assert.equal(cancelling.execution.state, 'cancelled')
  assert.equal(cancelling.execution.completedAt, NOW)
})

test('detached recovery keeps an existing running Session and leaves settled plans alone', () => {
  assert.deepEqual(recoverWithoutLiveAgent(execution('paused'), false, NOW), {
    changed: false,
    execution: execution('paused'),
  })
  const awaiting = execution('awaiting_review', { lastKnownAgentStatus: 'idle', completedAt: 77 })
  assert.deepEqual(recoverWithoutLiveAgent(awaiting, false, NOW), { changed: false, execution: awaiting })

  const stillRunning = recoverWithoutLiveAgent(execution('running', { lastKnownAgentStatus: 'running' }), true, NOW)
  assert.equal(stillRunning.changed, false)
  const detachedPausing = recoverWithoutLiveAgent(execution('pausing', { lastKnownAgentStatus: 'idle' }), true, NOW)
  assert.equal(detachedPausing.changed, true)
  assert.equal(detachedPausing.execution.state, 'pausing')
  assert.equal(detachedPausing.execution.lastKnownAgentStatus, 'running')
})

test('plan status only advances unfinished work to review and never to done', () => {
  assert.equal(reconcilePlanStatus('planned', 'awaiting_review'), 'verifying')
  assert.equal(reconcilePlanStatus('in-progress', 'awaiting_review'), 'verifying')
  assert.equal(reconcilePlanStatus('done', 'awaiting_review'), 'done')
  assert.equal(reconcilePlanStatus('blocked', 'awaiting_review'), 'blocked')
  assert.equal(reconcilePlanStatus('verifying', 'running'), 'verifying')
  assert.equal(reconcilePlanStatus('planned', 'running'), 'planned')
})

test('control policy exposes exactly the valid next actions for every execution state', () => {
  assert.deepEqual(EXECUTION_STATES, ['idle', 'starting', 'running', 'pausing', 'paused', 'cancelling', 'cancelled', 'awaiting_review', 'failed'])
  for (const state of EXECUTION_STATES) {
    const actions = nextActionForState(state)
    const editable = state === 'idle' || state === 'failed' || state === 'cancelled'
    assert.equal(actions.canStart, editable, `${state}.canStart`)
    assert.equal(actions.canEditTarget, editable, `${state}.canEditTarget`)
    assert.equal(actions.canPause, state === 'running' || state === 'starting', `${state}.canPause`)
    assert.equal(actions.canResume, state === 'paused' || state === 'awaiting_review', `${state}.canResume`)
    assert.equal(actions.canCancel, ACTIVE_EXECUTION.has(state) && state !== 'cancelling', `${state}.canCancel`)
  }
  assert.equal(ACTIVE_EXECUTION.has('cancelled'), false)
  assert.equal(ACTIVE_EXECUTION.has('failed'), false)
  assert.equal(ACTIVE_EXECUTION.has('idle'), false)
})
