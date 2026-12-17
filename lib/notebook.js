/**
 * Pure notebook editing logic, kept independent from DSH so it can be tested
 * without a running Harness. The operation contract follows the installed
 * Qoder CN 0.6.8 worker's NotebookEdit implementation; storage, observation,
 * permissions and cancellation remain DSH's responsibility in index.js.
 */

import { randomBytes } from 'node:crypto'
import path from 'node:path'

export const EDIT_MODES = Object.freeze(['replace', 'insert', 'delete'])
export const CELL_TYPES = Object.freeze(['code', 'markdown'])

export class NotebookEditError extends Error {
  constructor(message, code = 'NOTEBOOK_EDIT_FAILED') {
    super(message)
    this.name = 'NotebookEditError'
    this.code = code
  }
}

/**
 * Validate and normalize the model-facing request without touching the file.
 * @param {Record<string, unknown>} args
 */
export function validateEditRequest(args) {
  if (args === null || typeof args !== 'object' || Array.isArray(args)) {
    throw new NotebookEditError('NotebookEdit arguments must be an object.', 'INVALID_ARGUMENTS')
  }
  if (typeof args.notebook_path !== 'string' || args.notebook_path.trim() === '') {
    throw new NotebookEditError('notebook_path must be a non-empty string.', 'INVALID_PATH')
  }
  if (!path.isAbsolute(args.notebook_path)) {
    throw new NotebookEditError('notebook_path must be an absolute path.', 'INVALID_PATH')
  }
  if (path.extname(args.notebook_path).toLowerCase() !== '.ipynb') {
    throw new NotebookEditError('File must be a Jupyter notebook (.ipynb file). For editing other file types, use the Edit tool.', 'INVALID_FILE_TYPE')
  }

  const editMode = args.edit_mode ?? 'replace'
  if (!EDIT_MODES.includes(editMode)) {
    throw new NotebookEditError('Edit mode must be replace, insert, or delete.', 'INVALID_EDIT_MODE')
  }
  if (args.new_source !== undefined && typeof args.new_source !== 'string') {
    throw new NotebookEditError('new_source must be a string.', 'INVALID_NEW_SOURCE')
  }
  if (editMode !== 'delete' && args.new_source === undefined) {
    throw new NotebookEditError('New source is required unless using edit_mode=delete.', 'MISSING_NEW_SOURCE')
  }
  if (args.cell_type !== undefined && !CELL_TYPES.includes(args.cell_type)) {
    throw new NotebookEditError('cell_type must be code or markdown.', 'INVALID_CELL_TYPE')
  }
  if (editMode === 'insert' && args.cell_type === undefined) {
    throw new NotebookEditError('Cell type is required when using edit_mode=insert.', 'MISSING_CELL_TYPE')
  }
  if (args.cell_id !== undefined && typeof args.cell_id !== 'string') {
    throw new NotebookEditError('cell_id must be a string.', 'INVALID_CELL_ID')
  }
  if (editMode !== 'insert' && !args.cell_id) {
    throw new NotebookEditError('Cell ID must be specified when not inserting a new cell.', 'MISSING_CELL_ID')
  }

  return {
    notebookPath: args.notebook_path,
    cellId: args.cell_id,
    newSource: args.new_source ?? '',
    cellType: args.cell_type,
    editMode,
  }
}

function sourceText(source) {
  return Array.isArray(source) ? source.join('') : (source ?? '')
}

function resolveCellIndex(cells, cellId) {
  const byId = cells.findIndex((cell) => cell && cell.id === cellId)
  if (byId !== -1) return byId
  const match = /^cell-(\d+)$/.exec(cellId)
  if (!match) return -1
  const index = Number.parseInt(match[1], 10)
  return Number.isInteger(index) && index >= 0 && index < cells.length ? index : -1
}

function newCellId(cells) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const id = randomBytes(8).toString('hex')
    if (!cells.some((cell) => cell && cell.id === id)) return id
  }
  throw new NotebookEditError('Could not allocate a unique cell ID.', 'CELL_ID_ALLOCATION_FAILED')
}

/**
 * Apply one NotebookEdit operation to notebook text.
 * The returned content uses Qoder's one-space JSON formatting and preserves a
 * leading UTF-8 BOM when the source text has one.
 *
 * @param {string} rawText Current notebook text.
 * @param {Record<string, unknown>} rawArgs Model-facing NotebookEdit arguments.
 */
export function editNotebookText(rawText, rawArgs) {
  const request = validateEditRequest(rawArgs)
  const hadBom = rawText.charCodeAt(0) === 0xFEFF
  const jsonText = hadBom ? rawText.slice(1) : rawText

  let parsed
  try {
    parsed = JSON.parse(jsonText)
  } catch {
    throw new NotebookEditError('Notebook is not valid JSON.', 'INVALID_JSON')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new NotebookEditError('Notebook root must be a JSON object.', 'INVALID_NOTEBOOK')
  }

  // Keep unknown top-level fields (for example attachments) losslessly.
  const notebook = { ...parsed }
  if (notebook.cells == null) notebook.cells = []
  if (!Array.isArray(notebook.cells)) {
    throw new NotebookEditError('Notebook cells must be an array.', 'INVALID_NOTEBOOK')
  }
  if (notebook.metadata == null) notebook.metadata = {}
  if (typeof notebook.metadata !== 'object' || Array.isArray(notebook.metadata)) {
    throw new NotebookEditError('Notebook metadata must be an object.', 'INVALID_NOTEBOOK')
  }
  if (notebook.nbformat == null) notebook.nbformat = 4
  if (notebook.nbformat_minor == null) notebook.nbformat_minor = 0

  // Work on a copy of the array so a validation failure never mutates parsed input.
  const cells = [...notebook.cells]
  notebook.cells = cells
  const { editMode, cellId, newSource, cellType } = request
  const modernCellIds = notebook.nbformat > 4 || (notebook.nbformat === 4 && notebook.nbformat_minor >= 5)

  let index = 0
  if (cellId !== undefined) {
    index = resolveCellIndex(cells, cellId)
    if (index === -1) {
      const alias = /^cell-(\d+)$/.exec(cellId)
      const message = alias
        ? `Cell with index ${Number.parseInt(alias[1], 10)} does not exist in notebook.`
        : `Cell with ID "${cellId}" not found in notebook.`
      throw new NotebookEditError(message, 'CELL_NOT_FOUND')
    }
    if (editMode === 'insert') index += 1
  }
  if (index < 0 || (editMode !== 'insert' && index >= cells.length) || index > cells.length) {
    throw new NotebookEditError('The target cell position is outside the notebook.', 'CELL_NOT_FOUND')
  }

  let generatedId
  let action
  let label
  if (editMode === 'delete') {
    const target = cells[index]
    if (!target || typeof target !== 'object') {
      throw new NotebookEditError('The target notebook cell is not an object.', 'INVALID_CELL')
    }
    cells.splice(index, 1)
    action = 'Deleted'
    label = cellId
  } else if (editMode === 'insert') {
    if (modernCellIds) {
      generatedId = newCellId(cells)
      label = generatedId
    } else {
      label = cellType === 'markdown' ? 'new markdown cell' : 'new code cell'
    }
    const inserted = {
      cell_type: cellType,
      ...(generatedId === undefined ? {} : { id: generatedId }),
      source: newSource,
      metadata: {},
    }
    if (cellType === 'code') {
      inserted.execution_count = null
      inserted.outputs = []
    }
    cells.splice(index, 0, inserted)
    action = 'Inserted'
  } else {
    const target = cells[index]
    if (!target || typeof target !== 'object') {
      throw new NotebookEditError('The target notebook cell is not an object.', 'INVALID_CELL')
    }
    const previousType = target.cell_type
    target.source = newSource
    // Match Qoder NotebookEdit: replacing a code cell's source invalidates its
    // previous execution result. Other cells and their outputs stay untouched.
    if (previousType === 'code') {
      target.execution_count = null
      target.outputs = []
    }
    if (cellType !== undefined && cellType !== target.cell_type) target.cell_type = cellType
    action = 'Updated'
    label = cellId
  }

  let content = JSON.stringify(notebook, null, 1)
  if (hadBom) content = '\uFEFF' + content
  return {
    content,
    changed: content !== rawText,
    action,
    label: label ?? cellId ?? 'beginning',
    index,
    editMode,
    cellCount: cells.length,
    generatedId: generatedId ?? null,
  }
}

export function formatEditResult(result) {
  if (!result.changed) {
    return `No change: cell ${result.label} already has the requested source and type (${result.cellCount} cells).`
  }
  if (result.editMode === 'delete') return `Deleted cell ${result.label} (${result.cellCount} cells remain).`
  if (result.editMode === 'insert') {
    return `Inserted cell ${result.label} at index ${result.index} (${result.cellCount} cells total).`
  }
  return `Updated cell ${result.label} at index ${result.index} (${result.cellCount} cells total).`
}

export { sourceText }
