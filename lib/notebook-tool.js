/**
 * DSH Host tool definition for the ported NotebookEdit capability.
 * Kept separate from index.js so the workbench can register/dispose it as a
 * managed port without coupling its execution body to the registry.
 */

import { NotebookEditError, editNotebookText, formatEditResult, validateEditRequest } from './notebook.js'

const textOutputSchema = {
  type: 'object',
  additionalProperties: false,
  properties: { text: { type: 'string' } },
  required: ['text'],
}

export function createNotebookEditTool(ctx) {
  return {
    name: 'notebook_edit',
    description: 'Edit a Jupyter notebook (.ipynb): replace, insert, or delete one cell while preserving the rest of the notebook. The notebook_path parameter must be an absolute path. Identify the target with its Jupyter cell id or a 0-based cell-N alias (for example cell-0). Use edit_mode=insert to add a new cell after cell_id (or at the beginning when cell_id is omitted). Use edit_mode=delete to delete the specified cell. Replacing a code cell resets its previous execution output.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['notebook_path'],
      properties: {
        notebook_path: {
          type: 'string',
          description: 'The absolute path to the Jupyter notebook file to edit (must be an absolute path ending in .ipynb).',
        },
        cell_id: {
          type: 'string',
          description: 'The ID of the cell to edit. For insert, the new cell is inserted after this cell; omit it to insert at the beginning. Required for replace and delete. A 0-based cell-N alias is accepted when no real cell id matches.',
        },
        new_source: {
          type: 'string',
          description: 'The new source for the cell. Required unless edit_mode is delete.',
        },
        cell_type: {
          type: 'string',
          enum: ['code', 'markdown'],
          description: 'The type of the cell. For replace it defaults to the current type. Required for insert.',
        },
        edit_mode: {
          type: 'string',
          enum: ['replace', 'insert', 'delete'],
          description: 'The type of edit to make. Defaults to replace.',
        },
      },
    },
    output: {
      schema: textOutputSchema,
      render: (_args, value) => [{ type: 'text', text: value.text }],
    },
    async execute(args, exec) {
      try {
        validateEditRequest(args)
        const target = await ctx.fs.resolve(args.notebook_path, { signal: exec.signal })
        const info = await ctx.fs.stat(target, exec.signal)
        if (info === undefined) throw new NotebookEditError(`Notebook not found: ${ctx.fs.processPath(target)}`, 'NOTEBOOK_NOT_FOUND')
        const original = await ctx.fs.readText(target, exec.signal)
        ctx.emit('fs/observed', target, { kind: 'present', version: info.version }, exec)
        const result = editNotebookText(original, args)
        if (result.changed) {
          const intent = await ctx.waterfall('fs/edit-intent', target, exec, () => undefined)
          const sandboxPolicyService = typeof ctx.get === 'function' ? ctx.get('sandboxPolicy') : undefined
          if (ctx.fs.sandboxMode !== undefined && sandboxPolicyService === undefined) {
            throw new Error('harness-port: the mounted filesystem confines writes but sandboxPolicy is unavailable')
          }
          const policy = sandboxPolicyService?.resolve({ ...(exec.agent ? { session: exec.agent.session } : {}) })
          await ctx.fs.editText(target, { oldString: original, newString: result.content, replaceAll: false }, intent, exec.signal, policy)
        }
        return { text: `${formatEditResult(result)} — ${ctx.fs.processPath(target)}` }
      } catch (error) {
        if (error instanceof NotebookEditError) throw new Error(error.message)
        throw error
      }
    },
  }
}
