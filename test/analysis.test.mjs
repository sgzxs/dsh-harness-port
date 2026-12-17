import assert from 'node:assert/strict'
import test from 'node:test'

import {
  AnalysisInputError,
  SIGNAL_IDS,
  analysisId,
  analyzeTarget,
  getPlaybook,
  inferSignals,
  projectProgress,
} from '../lib/analysis.js'

test('NotebookEdit-like local tools classify as low-cost self-contained Host plugins', () => {
  const result = analyzeTarget({
    harness: 'Qoder CN 0.6.8',
    tool: 'NotebookEdit',
    summary: 'Edit one cell in a local Jupyter notebook file.',
    signals: ['filesystem', 'local-compute'],
    evidence: 'Worker schema and source.',
  }, 123)
  assert.equal(result.category, 'local')
  assert.equal(result.complexity, 'low')
  assert.equal(result.hybrid, false)
  assert.equal(result.selfContained.verdict, 'yes')
  assert.deepEqual(result.families, ['local'])
  assert.ok(result.requiredLayers.some((layer) => layer.id === 'adapter'))
  assert.ok(!result.requiredLayers.some((layer) => layer.id === 'client-ui'))
  assert.ok(result.mustReimplement.some((item) => item.includes('DSH 工具定义')))
  assert.equal(result.signalBasis, 'declared')
  assert.equal(result.generatedAt, 123)
})

test('Qoder Canvas summary is inferred as a host-UI coupled project with client and runtime scope', () => {
  const result = analyzeTarget({
    harness: 'Qoder CN 0.6.8',
    tool: 'Canvas',
    summary: 'Create interactive .canvas.tsx artifacts rendered in a live React preview. The host compiles TSX with esbuild-wasm, persists interaction state, supports annotations and sends actions back to the agent.',
  }, 456)
  assert.equal(result.signalBasis, 'heuristic')
  assert.equal(result.category, 'host-ui')
  assert.equal(result.complexity, 'high')
  assert.equal(result.selfContained.verdict, 'requires-client-bundle')
  assert.ok(result.signals.includes('ui-renderer'))
  assert.ok(result.signals.includes('ui-interaction'))
  assert.ok(result.signals.includes('compiler'))
  const layerIds = result.requiredLayers.map((layer) => layer.id)
  assert.ok(layerIds.includes('client-ui'))
  assert.ok(layerIds.includes('render-runtime'))
  assert.ok(layerIds.includes('ui-security'))
  assert.ok(result.mustReimplement.some((item) => item.includes('Client UI')))
  assert.ok(result.mustReimplement.some((item) => item.includes('编译')))
  assert.ok(result.risks.some((item) => item.includes('只实现工具函数')))
  assert.match(result.verdict, /Client 插件/)
})

test('external generation tools are self-contained only relative to the source harness', () => {
  const result = analyzeTarget({
    harness: 'Qoder CN 0.8',
    tool: 'ImageGen',
    summary: 'Generate an image from a prompt.',
    signals: ['model-provider', 'external-api', 'credentials'],
  })
  assert.equal(result.category, 'external-service')
  assert.equal(result.complexity, 'medium')
  assert.equal(result.selfContained.verdict, 'conditional')
  assert.ok(result.requiredLayers.some((layer) => layer.id === 'providers'))
  assert.ok(result.dshCapabilities.some((line) => line.includes('provider')))
  assert.ok(result.risks.some((item) => item.includes('降级')))
})

test('agent-loop, subprocess and session-state tools require a runtime bridge', () => {
  const result = analyzeTarget({
    harness: 'Qoder CN 0.6.8',
    tool: 'CodeMode',
    summary: 'Execute code in the agent loop with background commands.',
    signals: ['agent-loop', 'subprocess', 'session-state', 'background-jobs'],
  })
  assert.equal(result.category, 'runtime-coupled')
  assert.equal(result.complexity, 'medium')
  assert.equal(result.selfContained.verdict, 'requires-adaptation')
  assert.ok(result.requiredLayers.some((layer) => layer.id === 'runtime-bridge'))
  assert.ok(result.risks.some((item) => item.includes('并发/取消')))
})

test('host-UI combined with an external provider is marked as a high-cost hybrid', () => {
  const result = analyzeTarget({
    harness: 'Qoder',
    tool: 'CanvasPlus',
    summary: 'An interactive canvas that calls a model provider for generated visuals.',
    signals: ['ui-renderer', 'compiler', 'model-provider'],
  })
  assert.equal(result.category, 'host-ui')
  assert.equal(result.hybrid, true)
  assert.equal(result.complexity, 'high')
  assert.deepEqual(result.families, ['host-ui', 'external-service'])
  assert.ok(result.requiredLayers.some((layer) => layer.id === 'providers'))
  assert.ok(result.requiredLayers.some((layer) => layer.id === 'client-ui'))
  assert.match(result.verdict, /external-service/)
})

test('heuristics identify a plain NotebookEdit description as local and deterministic ids are safe', () => {
  const signals = inferSignals('Qoder NotebookEdit edits a Jupyter notebook (.ipynb) file')
  assert.ok(signals.includes('filesystem'))
  const result = analyzeTarget({
    harness: 'Qoder CN 0.6.8',
    tool: 'NotebookEdit',
    summary: 'Edit a Jupyter notebook (.ipynb) file.',
  })
  assert.equal(result.category, 'local')
  assert.equal(result.id, analysisId('Qoder CN 0.6.8', 'NotebookEdit'))
  assert.match(result.id, /^[a-z0-9-]+-[a-f0-9]{8}$/)
  assert.notEqual(analysisId('Qoder', 'Edit'), analysisId('Qoder', 'Edit '))
  assert.equal(analysisId('Qoder', 'Edit'), analysisId('Qoder', 'Edit'))
})

test('invalid analysis inputs fail with model-readable messages', () => {
  assert.throws(() => analyzeTarget({ harness: '', tool: 'x', summary: 'y' }), AnalysisInputError)
  assert.throws(() => analyzeTarget({ harness: 'q', tool: 'x', summary: 'y', signals: ['not-a-signal'] }), /signals must be/)
  assert.equal(new Set(SIGNAL_IDS).size, SIGNAL_IDS.length)
  assert.equal(SIGNAL_IDS.length, 17)
  assert.throws(() => getPlaybook('magic'), /kind must be/)
})

test('all playbooks cover their distinctive scope and Canvas is explicitly not a tool-only port', () => {
  const local = getPlaybook('local')
  assert.match(local, /ctx\.fs/)
  assert.match(local, /原 harness 进程/)
  assert.match(getPlaybook('external-service'), /provider/)
  assert.match(getPlaybook('runtime-coupled'), /ctx\.jobs/)
  const canvas = getPlaybook('host-ui')
  assert.match(canvas, /Qoder Canvas/)
  assert.match(canvas, /get_canvas_directories/)
  assert.match(canvas, /dsh\.client/)
  assert.match(canvas, /iframe/)
  assert.match(getPlaybook('all'), /port_analyze_target/)
})

test('projectProgress handles empty and partial step lists', () => {
  assert.deepEqual(projectProgress({ analysis: { steps: [] }, completedSteps: [] }), { done: 0, total: 0, percent: 0 })
  assert.deepEqual(projectProgress({ analysis: { steps: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }, completedSteps: ['a'] }), { done: 1, total: 3, percent: 33 })
  assert.deepEqual(projectProgress({ analysis: { steps: [{ id: 'a' }, { id: 'b' }] }, completedSteps: ['a', 'b'] }), { done: 2, total: 2, percent: 100 })
})
