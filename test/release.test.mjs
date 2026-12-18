import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { VERSION } from '../index.js'

const root = new URL('../', import.meta.url)
const read = (path) => readFile(new URL(path, root), 'utf8')
const json = async (path) => JSON.parse(await read(path))
const pkg = await json('package.json')

function jpegSize(bytes) {
  assert.equal(bytes[0], 0xff)
  assert.equal(bytes[1], 0xd8)
  let offset = 2
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1
      continue
    }
    const marker = bytes[offset + 1]
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) }
    }
    offset += 2 + bytes.readUInt16BE(offset + 2)
  }
  throw new Error('JPEG dimensions not found')
}

test('manifest and Host report the same release-candidate version and publish configuration', async () => {
  assert.equal(VERSION, pkg.version)
  assert.equal(pkg.version, '0.3.0-beta.2')
  assert.notEqual(pkg.private, true)
  assert.deepEqual(pkg.publishConfig, { access: 'public' })
  assert.equal(pkg.scripts['publish:beta'], 'npm publish --tag beta')
  assert.equal(pkg.license, 'MIT')
  assert.deepEqual(pkg.repository, { type: 'git', url: 'git+https://github.com/sgzxs/dsh-harness-port.git' })
  assert.equal(pkg.homepage, 'https://github.com/sgzxs/dsh-harness-port#readme')
  assert.equal(pkg.bugs.url, 'https://github.com/sgzxs/dsh-harness-port/issues')
  assert.ok(pkg.engines.dsh)
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.equal(pkg.main, './index.js')
  for (const script of ['build:client', 'typecheck', 'test', 'check', 'prepare', 'prepack']) {
    assert.equal(typeof pkg.scripts[script], 'string', `missing script ${script}`)
  }
})

test('runtime exports, display exports, and whitelisted package files resolve to real files', async () => {
  for (const key of ['.', './client', './notebook', './locale/*.json', './icon', './package.json']) {
    assert.ok(pkg.exports[key], `missing export ${key}`)
  }
  assert.equal(pkg.exports['./icon'], './icon.svg')
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json')
  for (const path of ['index.js', 'lib/analysis.js', 'lib/execution.js', 'lib/notebook.js', 'lib/notebook-tool.js', 'lib/client.js', 'cordis.patch.yml', 'locale/zh.json', 'locale/en.json', 'icon.svg', 'README.md', 'CHANGELOG.md', 'LICENSE', 'docs/FEASIBILITY.md']) {
    assert.equal(existsSync(new URL(path, root)), true, `missing packaged file ${path}`)
  }
  for (const required of ['index.js', 'lib', 'cordis.patch.yml', 'locale', 'icon.svg', 'README.md', 'CHANGELOG.md', 'docs']) {
    assert.ok(pkg.files.includes(required), `files whitelist missing ${required}`)
  }
  assert.equal(pkg.files.includes('src'), false, 'source must not ship')
  assert.equal(pkg.files.includes('test'), false, 'tests must not ship')
  assert.equal(pkg.files.includes('node_modules'), false, 'node_modules must not ship')
})

test('both display locales are complete, distinct, and explain usage, risk, and disable behavior', async () => {
  const en = await json('locale/en.json')
  const zh = await json('locale/zh.json')
  for (const [locale, data] of [['en', en], ['zh', zh]]) {
    assert.equal(typeof data.meta.title, 'string', `${locale}.meta.title`)
    assert.ok(data.meta.title.length >= 3, `${locale}.meta.title too short`)
    assert.equal(typeof data.meta.description, 'string', `${locale}.meta.description`)
    assert.ok(data.meta.description.length >= 180, `${locale}.meta.description too short`)
    assert.ok(data.meta.description.length <= 2000, `${locale}.meta.description too long`)
    assert.match(data.meta.description, /notebook_edit/)
  }
  assert.notEqual(en.meta.title, zh.meta.title)
  assert.notEqual(en.meta.description, zh.meta.description)
  assert.match(en.meta.description, /Plugins/)
  assert.match(en.meta.description, /quota/)
  assert.match(en.meta.description, /Pausing cancels/)
  assert.match(en.meta.description, /Turning the plugin off/)
  assert.match(zh.meta.description, /额度/)
  assert.match(zh.meta.description, /关闭插件/)
  assert.equal(en.meta.detail, undefined, 'README is the intentional fallback detail document')
  assert.equal(zh.meta.detail, undefined)
})

test('the original icon is a transparent 36px SVG with no embedded code, text, or external assets', async () => {
  const icon = await read('icon.svg')
  assert.ok(Buffer.byteLength(icon, 'utf8') < 256 * 1024)
  assert.match(icon, /^<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
  assert.match(icon, /width="36"/)
  assert.match(icon, /height="36"/)
  assert.match(icon, /viewBox="0 0 36 36"/)
  assert.match(icon, /<\/svg>\s*$/)
  assert.doesNotMatch(icon, /<(?:script|style|text|image|foreignObject|rect\b[^>]*width="36")/i)
  assert.doesNotMatch(icon, /\son[a-z]+\s*=/i)
  const withoutNamespace = icon.replace('xmlns="http://www.w3.org/2000/svg"', '')
  assert.doesNotMatch(withoutNamespace, /(?:https?:|data:)/i)
  assert.match(icon, /<path\b/)
  assert.match(icon, /<circle\b/)
})

test('Client CSS remains token-only and the built factory bundle is present', async () => {
  const css = await read('src/client/Workbench.module.css')
  assert.equal(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(css), false, 'literal color found')
  assert.match(css, /\.switch\s*\{[^}]*width:\s*36px;[^}]*height:\s*20px;/s)
  assert.match(css, /\.switchThumb\s*\{[^}]*width:\s*16px;[^}]*height:\s*16px;/s)
  assert.match(css, /\.switch\[aria-checked="true"\]/)
  const bundle = await read('lib/client.js')
  assert.match(bundle, /window\.__ModuleLoader__\.load\(\{\s*id:\s*["']dsh-harness-port["']/)
  assert.match(bundle, /data-plugin-css/)
  assert.doesNotMatch(bundle, /function PlanCardV3\b/)
  assert.doesNotMatch(bundle, /dsw-icon-dsh-icon-/)
})

test('published screenshots are cropped to plugin-only content with no local DSH sidebar', async () => {
  const names = readdirSync(new URL('../docs/assets/', import.meta.url)).filter((name) => /\.(?:jpe?g|png|webp)$/i.test(name)).sort()
  assert.deepEqual(names, [
    'canvas-plan-expanded-dark.jpg',
    'plugin-details-beta.jpg',
    'scheduler-awaiting-review.jpg',
    'scheduler-paused.jpg',
    'scheduler-running.jpg',
    'workbench-dark.jpg',
  ])
  const readme = await read('README.md')
  assert.match(readme, /裁去 DSH 侧栏|裁掉.*侧栏|plugin-only|plugin content only/)
  for (const name of names) {
    const bytes = await readFile(new URL(`../docs/assets/${name}`, import.meta.url))
    const size = jpegSize(bytes)
    assert.deepEqual(size, { width: 704, height: 925 }, `${name} must contain only the plugin content region`)
    assert.ok(bytes.length < 110 * 1024, `${name} is unexpectedly large`)
  }
  const showcase = await read('docs/index.html')
  const localImages = [...new Set([...showcase.matchAll(/(?:src|href)="(assets\/[^"#?]+)"/g)].map((match) => match[1]))]
  assert.ok(localImages.includes('assets/plugin-icon.svg'))
  for (const localImage of localImages) {
    assert.equal(existsSync(new URL(`../docs/${localImage}`, import.meta.url)), true, `showcase asset missing: ${localImage}`)
  }
  assert.doesNotMatch(showcase, /<img\b[^>]*\bsrc="(?:https?:)?\/\//i, 'showcase images must be local sanitized files')
  assert.match(showcase, /id="demoWindow"/)
  const deckCss = await read('docs/deck.css')
  const deckJs = await read('docs/deck.js')
  assert.match(showcase, /href="deck\.css"/)
  assert.match(showcase, /src="deck\.js"/)
  assert.match(showcase, /class="slide slide-cover"/)
  assert.equal((showcase.match(/<section class="slide\b/g) || []).length, 12)
  assert.match(deckCss, /\.slide\.is-active/)
  assert.match(deckCss, /prefers-reduced-motion/)
  assert.match(deckJs, /addEventListener\('wheel'/)
  assert.match(deckJs, /goTo\(current \+ direction\)/)
  assert.match(deckJs, /toggleAttribute\('inert'/)
})
