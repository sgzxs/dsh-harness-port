/**
 * Checks the artifact produced by the actual installed DSH tool in the
 * verification session. `integration.ipynb` is the untouched input fixture;
 * `integration.after-live.ipynb` is the file after three live calls:
 * replace load-data -> insert markdown after intro -> delete the inserted cell.
 *
 * This test does not invoke the tool (it needs no running Host); the behavior
 * is covered by the notebook and execution tests.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures')
const baseline = JSON.parse(fs.readFileSync(path.join(fixtures, 'integration.ipynb'), 'utf8'))
const after = JSON.parse(fs.readFileSync(path.join(fixtures, 'integration.after-live.ipynb'), 'utf8'))

test('live DSH run replaced the code cell, cleared its old output, and deleted the inserted cell', () => {
  assert.equal(after.cells.length, 3)
  assert.deepEqual(after.cells.map((cell) => cell.id), ['load-data', 'intro', 'train'])
  assert.equal(after.cells[0].source, "import pandas as pd\n\nprint('updated by notebook_edit')\n")
  assert.equal(after.cells[0].execution_count, null)
  assert.deepEqual(after.cells[0].outputs, [])
  assert.deepEqual(after.cells[0].metadata, baseline.cells[0].metadata)
})

test('live DSH run left unrelated cells, notebook metadata, and unknown top-level fields intact', () => {
  assert.deepEqual(after.cells[1], baseline.cells[1])
  assert.deepEqual(after.cells[2], baseline.cells[2])
  assert.equal(after.cells[2].execution_count, 4)
  assert.equal(after.cells[2].outputs.length, 1)
  assert.deepEqual(after.metadata, baseline.metadata)
  assert.deepEqual(after.custom, baseline.custom)
  assert.equal(after.nbformat, baseline.nbformat)
  assert.equal(after.nbformat_minor, baseline.nbformat_minor)
})
