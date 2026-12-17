// Build the DSH Client closure-factory bundle for the workbench UI.
// The CSS Modules treatment mirrors the installed dsh-global-task-list client
// build and DSH's own tsdown client pipeline.
import { readFile } from 'node:fs/promises'
import { basename, dirname, resolve as resolvePath, sep } from 'node:path'
import { defineConfig } from 'tsdown'
import { transform } from 'lightningcss'

const ID = 'dsh-harness-port'
const EXTERNALS = [
  'react',
  'react/jsx-runtime',
  'react-dom',
  'react-dom/client',
  '@deepseek-ai/cordis',
  '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots',
]

const CSS_VIRTUAL_PREFIX = '\0dsh-hp-css:'
const CSS_VIRTUAL_SUFFIX = '.mjs'

function sourceAssetPath(source, importer) {
  const emitted = resolvePath(dirname(importer), source)
  const marker = `${sep}lib${sep}types${sep}`
  const boundary = emitted.indexOf(marker)
  return boundary < 0 ? emitted : resolvePath(emitted.slice(0, boundary), 'src', emitted.slice(boundary + marker.length))
}

export default defineConfig({
  name: `${ID}/client`,
  entry: { client: 'src/client/index.tsx' },
  outDir: 'lib',
  format: 'cjs',
  // The Client factory needs CJS-style module/exports inside its closure.
  // tsdown maps CJS to a Node platform internally; "neutral" keeps the browser
  // package externals authoritative without emitting a platform warning.
  platform: 'neutral',
  dts: false,
  sourcemap: true,
  clean: false,
  deps: { neverBundle: EXTERNALS },
  plugins: [{
    name: 'dsh-harness-port-css-modules-inline',
    resolveId(source, importer) {
      if (!source.endsWith('.module.css')) return null
      return CSS_VIRTUAL_PREFIX + sourceAssetPath(source, importer) + CSS_VIRTUAL_SUFFIX
    },
    async load(virtualId) {
      if (!virtualId.startsWith(CSS_VIRTUAL_PREFIX)) return null
      const fileId = virtualId.slice(CSS_VIRTUAL_PREFIX.length, -CSS_VIRTUAL_SUFFIX.length)
      this.addWatchFile(fileId)
      const source = await readFile(fileId)
      const { code, exports: cssExports } = transform({
        filename: fileId,
        code: source,
        cssModules: { pattern: '[hash]_[local]' },
        minify: true,
      })
      const classMap = {}
      for (const [local, exp] of Object.entries(cssExports ?? {})) classMap[local] = exp.name
      return [
        `const css = ${JSON.stringify(code.toString())};`,
        `const tagId = ${JSON.stringify(`${ID}/${basename(fileId)}`)};`,
        `if (typeof document !== 'undefined') {`,
        `  let tag = document.querySelector('style[data-plugin-css=' + JSON.stringify(tagId) + ']');`,
        '  if (tag === null) {',
        '    tag = document.createElement("style");',
        `    tag.dataset.plugin = ${JSON.stringify(ID)};`,
        '    tag.dataset.pluginCss = tagId;',
        '    document.head.appendChild(tag);',
        '  }',
        '  tag.textContent = css;',
        '}',
        `export default ${JSON.stringify(classMap)};`,
      ].join('\n')
    },
  }],
  outputOptions: {
    entryFileNames: 'client.js',
    banner: `window.__ModuleLoader__.load({ id: ${JSON.stringify(ID)}, factory: (require) => {`,
    footer: 'return module.exports; } });',
    intro: 'var module = { exports: {} }; var exports = module.exports;',
  },
})
