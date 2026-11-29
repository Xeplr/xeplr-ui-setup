// THE DEFAULT DESIGN renders everything the design check requires, for a real
// settings list (@xeplr/setup's answer) — built with esbuild, rendered with
// react-dom/server.
import test from 'node:test'
import assert from 'node:assert'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createSettingsApi } from '../src/settingsApi.js'
import { sectionsOf, openSection } from '../src/settingsModel.js'
import { settingsRules } from '../src/validateDesign.js'
import { startServer } from './helpers.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))

async function load(entry) {
  fs.mkdirSync(path.join(here, '.build'), { recursive: true })
  const out = path.join(fs.mkdtempSync(path.join(here, '.build', 'b-')), 'design.mjs')
  await build({ entryPoints: [path.join(here, '..', 'src', entry)], bundle: true, platform: 'node', format: 'esm', jsx: 'automatic', outfile: out,
    external: ['react', 'react-dom', 'react/jsx-runtime'], loader: { '.css': 'empty' }, logLevel: 'silent', nodePaths: [path.join(here, '..', 'node_modules')] })
  return import(pathToFileURL(out).href)
}

function idsIn(html) {
  return new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))
}

test('every id the check requires is in the default design, for each section', async () => {
  const { default: Design } = await load('designs/AppSettingsDesign.jsx')
  const srv = await startServer()
  try {
    const view = await createSettingsApi({ base: srv.url + '/api/app-settings' }).load()
    const sections = sectionsOf(view)
    for (const s of sections) {
      const ctrl = { view, sections, section: openSection(sections, s.key), draft: {}, problems: ['p'], checks: [{ name: 'pg', label: 'Database', ok: false, error: 'no' }], changeCount: 1, busy: '', open() {}, edit() {}, discard() {}, check() {}, save() {} }
      const html = renderToStaticMarkup(createElement(Design, ctrl))
      const ids = idsIn(html)
      for (const rule of settingsRules(ctrl)) assert.ok(ids.has(rule.id), s.key + ': the design lacks ' + rule.id)
      assert.ok(!/aaaaaaaa/.test(html), 'no secret value reaches the page')
    }
    const restarting = renderToStaticMarkup(createElement(Design, { restart: { message: 'Back soon.' } }))
    assert.match(restarting, /Restarting with the new settings/)
    const loading = renderToStaticMarkup(createElement(Design, { sections: [], problems: [] }))
    assert.match(loading, /Loading/)
    const failed = renderToStaticMarkup(createElement(Design, { error: 'Only the Super Admin', sections: [], problems: [] }))
    assert.match(failed, /role="alert">Only the Super Admin/)
  } finally {
    await srv.close()
  }
})

test('a design without a required id is caught; the broken page names what is missing', async () => {
  const { DesignBroken } = await load('designs/index.js')
  const html = renderToStaticMarkup(createElement(DesignBroken, { missing: ['Save button (id="xeplr-settings-save")'] }))
  assert.match(html, /cannot load/)
  assert.match(html, /xeplr-settings-save/)
  const custom = '<div id="xeplr-settings-sections"></div>'
  const section = { settings: [{ name: 'A', editable: true }] }
  const missing = settingsRules({ section }).filter((r) => !idsIn(custom).has(r.id)).map((r) => r.id)
  assert.deepEqual(missing, ['xeplr-settings-save', 'xeplr-settings-check', 'xeplr-settings-discard', 'xeplr-settings-A'])
})
