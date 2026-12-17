import assert from 'node:assert/strict'
import test from 'node:test'

import {
  NotebookEditError,
  editNotebookText,
  formatEditResult,
  validateEditRequest,
} from '../lib/notebook.js'

const NOTEBOOK = 'C:\\Users\\PS\\.dsh\\notebook-edit-test.ipynb'

function baseline() {
  return {
    cells: [
      {
        cell_type: 'code',
        id: 'code-1',
        metadata: { tags: ['keep'] },
        source: ["print('old')\n", 'x = 1'],
        execution_count: 7,
        outputs: [{ output_type: 'stream', name: 'stdout', text: ['old\n'] }],
      },
      {
        cell_type: 'markdown',
        id: 'md-1',
        metadata: {},
        source: ['# Title\n', 'body'],
      },
      {
        cell_type: 'code',
        id: 'calc',
        metadata: {},
        source: '2 + 2',
        execution_count: 3,
        outputs: [{ output_type: 'execute_result', data: { 'text/plain': ['4'] } }],
      },
    ],
    metadata: { kernelspec: { name: 'python3' }, language_info: { name: 'python' } },
    nbformat: 4,
    nbformat_minor: 5,
    custom_top_level: { keep: true },
  }
}

function raw(nb = baseline()) {
  return JSON.stringify(nb, null, 1)
}

function edit(args, text = raw()) {
  return editNotebookText(text, args)
}

test('validateEditRequest applies Qoder-compatible defaults and checks', () => {
  assert.deepEqual(validateEditRequest({ notebook_path: NOTEBOOK, cell_id: 'md-1', new_source: '' }), {
    notebookPath: NOTEBOOK,
    cellId: 'md-1',
    newSource: '',
    cellType: undefined,
    editMode: 'replace',
  })
  assert.throws(() => validateEditRequest({ notebook_path: 'relative.ipynb', cell_id: 'x', new_source: '' }), /absolute path/)
  assert.throws(() => validateEditRequest({ notebook_path: NOTEBOOK, new_source: '' }), /Cell ID must be specified/)
  assert.throws(() => validateEditRequest({ notebook_path: NOTEBOOK, cell_id: 'x' }), /New source is required/)
  assert.throws(() => validateEditRequest({ notebook_path: NOTEBOOK, edit_mode: 'insert', new_source: '' }), /Cell type is required/)
  assert.throws(() => validateEditRequest({ notebook_path: NOTEBOOK, cell_id: 'x', new_source: '', edit_mode: 'merge' }), /Edit mode must/)
  assert.throws(() => validateEditRequest({ notebook_path: 'C:\\x.txt', cell_id: 'x', new_source: '' }), /\.ipynb/)
})

test('replace by real cell id updates source, clears stale code output, and preserves other cells', () => {
  const before = baseline()
  const result = edit({
    notebook_path: NOTEBOOK,
    cell_id: 'code-1',
    new_source: "print('new')\n",
  })
  const after = JSON.parse(result.content)
  assert.equal(after.cells[0].source, "print('new')\n")
  assert.equal(after.cells[0].execution_count, null)
  assert.deepEqual(after.cells[0].outputs, [])
  assert.deepEqual(after.cells[0].metadata, { tags: ['keep'] })
  assert.deepEqual(after.cells.slice(1), before.cells.slice(1))
  assert.deepEqual(after.metadata, before.metadata)
  assert.deepEqual(after.custom_top_level, before.custom_top_level)
  assert.equal(result.changed, true)
  assert.equal(result.action, 'Updated')
  assert.equal(result.label, 'code-1')
  assert.equal(result.index, 0)
  assert.equal(result.cellCount, 3)
  assert.equal(result.content, JSON.stringify(after, null, 1))
})

test('replace accepts the cell-N alias and leaves markdown without code output fields', () => {
  const result = edit({
    notebook_path: NOTEBOOK,
    cell_id: 'cell-1',
    new_source: '# Replaced\n',
  })
  const after = JSON.parse(result.content)
  assert.equal(after.cells[1].id, 'md-1')
  assert.equal(after.cells[1].source, '# Replaced\n')
  assert.equal(result.label, 'cell-1')
  assert.equal(Object.hasOwn(after.cells[1], 'outputs'), false)
  assert.deepEqual(after.cells[0], baseline().cells[0])
})

test('replace can convert the requested cell type', () => {
  const result = edit({
    notebook_path: NOTEBOOK,
    cell_id: 'code-1',
    new_source: '**note**',
    cell_type: 'markdown',
  })
  const cell = JSON.parse(result.content).cells[0]
  assert.equal(cell.cell_type, 'markdown')
  assert.equal(cell.source, '**note**')
  assert.equal(cell.execution_count, null)
  assert.deepEqual(cell.outputs, [])
})

test('insert markdown after an explicit cell returns and uses a unique id', () => {
  const before = baseline()
  const result = edit({
    notebook_path: NOTEBOOK,
    cell_id: 'code-1',
    edit_mode: 'insert',
    cell_type: 'markdown',
    new_source: '## Inserted',
  })
  const after = JSON.parse(result.content)
  assert.equal(after.cells.length, 4)
  assert.equal(result.index, 1)
  assert.equal(result.generatedId, result.label)
  assert.match(result.generatedId, /^[a-f0-9]{16}$/)
  assert.ok(!before.cells.some((cell) => cell.id === result.generatedId))
  assert.deepEqual(after.cells[1], {
    cell_type: 'markdown',
    id: result.generatedId,
    source: '## Inserted',
    metadata: {},
  })
  assert.deepEqual(after.cells.filter((_, i) => i !== 1), before.cells)
})

test('insert code without cell_id inserts at the beginning with empty outputs', () => {
  const before = baseline()
  const result = edit({
    notebook_path: NOTEBOOK,
    edit_mode: 'insert',
    cell_type: 'code',
    new_source: 'answer = 42',
  })
  const after = JSON.parse(result.content)
  assert.equal(result.index, 0)
  assert.equal(after.cells.length, 4)
  assert.equal(after.cells[0].cell_type, 'code')
  assert.equal(after.cells[0].id, result.generatedId)
  assert.equal(after.cells[0].source, 'answer = 42')
  assert.equal(after.cells[0].execution_count, null)
  assert.deepEqual(after.cells[0].outputs, [])
  assert.deepEqual(after.cells.slice(1), before.cells)
})

test('delete by real id or cell-N alias removes exactly one cell and needs no new_source', () => {
  const before = baseline()
  const byId = edit({ notebook_path: NOTEBOOK, cell_id: 'md-1', edit_mode: 'delete' })
  const byAlias = edit({ notebook_path: NOTEBOOK, cell_id: 'cell-1', edit_mode: 'delete' })
  assert.deepEqual(JSON.parse(byId.content).cells, [before.cells[0], before.cells[2]])
  assert.deepEqual(JSON.parse(byAlias.content).cells, [before.cells[0], before.cells[2]])
  assert.equal(byId.action, 'Deleted')
  assert.equal(byId.cellCount, 2)
  assert.equal(formatEditResult(byId), 'Deleted cell md-1 (2 cells remain).')
})

test('a real cell id wins over a cell-N alias with the same spelling', () => {
  const nb = baseline()
  nb.cells[0].id = 'cell-1'
  nb.cells[2].id = 'cell-1' // duplicate real ids are unusual; operation still targets the first exact id
  nb.cells[1].id = 'other'
  const result = edit({ notebook_path: NOTEBOOK, cell_id: 'cell-1', new_source: 'changed' }, raw(nb))
  assert.equal(JSON.parse(result.content).cells[0].source, 'changed')
  assert.equal(result.index, 0)
})

test('notebook format 4.5 or newer gets an inserted id; older formats do not', () => {
  const old = baseline()
  old.nbformat_minor = 4
  const oldResult = edit({ notebook_path: NOTEBOOK, edit_mode: 'insert', cell_type: 'code', new_source: 'x' }, raw(old))
  const oldCell = JSON.parse(oldResult.content).cells[0]
  assert.equal(Object.hasOwn(oldCell, 'id'), false)
  assert.equal(oldResult.generatedId, null)

  const future = baseline()
  future.nbformat = 5
  future.nbformat_minor = 0
  const futureResult = edit({ notebook_path: NOTEBOOK, edit_mode: 'insert', cell_type: 'markdown', new_source: 'x' }, raw(future))
  assert.match(JSON.parse(futureResult.content).cells[0].id, /^[a-f0-9]{16}$/)
})

test('BOM is preserved and a no-op edit reports changed=false', () => {
  const withBom = '\uFEFF' + raw()
  const replaced = edit({ notebook_path: NOTEBOOK, cell_id: 'md-1', new_source: '# Replaced\n' }, withBom)
  assert.equal(replaced.content.charCodeAt(0), 0xFEFF)
  assert.equal(replaced.changed, true)
  assert.equal(JSON.parse(replaced.content.slice(1)).cells[1].source, '# Replaced\n')

  const normalized = edit({ notebook_path: NOTEBOOK, cell_id: 'md-1', new_source: '# Title\nbody' }, withBom)
  assert.equal(normalized.changed, true) // source changes from a string array to a single string
  const same = edit({ notebook_path: NOTEBOOK, cell_id: 'md-1', new_source: '# Title\nbody' }, normalized.content)
  assert.equal(same.changed, false)
  assert.equal(formatEditResult(same), 'No change: cell md-1 already has the requested source and type (3 cells).')
})

test('invalid JSON, cells, cell ids, and indexes fail with stable model-readable errors', () => {
  assert.throws(() => edit({ notebook_path: NOTEBOOK, cell_id: 'md-1', new_source: 'x' }, '{bad'), (error) => {
    return error instanceof NotebookEditError && error.message === 'Notebook is not valid JSON.'
  })
  assert.throws(() => edit({ notebook_path: NOTEBOOK, cell_id: 'md-1', new_source: 'x' }, '{"cells": 2}'), /cells must be an array/)
  assert.throws(() => edit({ notebook_path: NOTEBOOK, cell_id: 'missing', new_source: 'x' }), /Cell with ID "missing" not found/)
  assert.throws(() => edit({ notebook_path: NOTEBOOK, cell_id: 'cell-9', new_source: 'x' }), /Cell with index 9 does not exist/)
  assert.throws(() => edit({ notebook_path: NOTEBOOK, cell_id: 'missing', edit_mode: 'insert', cell_type: 'code', new_source: 'x' }), /Cell with ID "missing" not found/)
})
