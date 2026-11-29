// createSettingsApi against the real settings screen (@xeplr/setup), over HTTP.
import test from 'node:test'
import assert from 'node:assert'
import fs from 'node:fs'
import { createSettingsApi, plainJsonFetch } from '../src/settingsApi.js'
import { sectionsOf, changesOf } from '../src/settingsModel.js'
import { startServer } from './helpers.mjs'

test('load → edit → check → save: the file changes, the change is audited, the app restarts', async () => {
  const srv = await startServer()
  try {
    const api = createSettingsApi({ base: srv.url + '/api/app-settings/', statusUrl: srv.url + '/setup/status' })
    const view = await api.load()
    const sections = sectionsOf(view)
    assert.deepEqual(sections.map((s) => s.key), ['core', 'email'])
    const key = view.settings.find((s) => s.name === 'ENCRYPTION_KEY')
    assert.equal(key.editable, false)
    assert.equal('value' in key, false, 'a secret carries no value')

    const bad = await api.check({ ADMIN_EMAIL: 'nope' })
    assert.ok(bad.problems.length, 'a bad email is refused by the check')

    const changes = changesOf(sections[1].settings, { SMTP_HOST: 'mail.local', SMTP_PASS: 'pw' })
    const out = await api.save(changes)
    assert.equal(out.ok, true)
    assert.deepEqual(out.changed.sort(), ['SMTP_HOST', 'SMTP_PASS'])
    assert.equal(out.restartSeconds, 7)
    const text = fs.readFileSync(srv.envFile, 'utf8')
    assert.match(text, /SMTP_HOST=mail\.local/)
    assert.deepEqual(srv.audits[0].names.sort(), ['SMTP_HOST', 'SMTP_PASS'])
    assert.equal(srv.audits[0].who, 'root@b.co')
    await new Promise((r) => setTimeout(r, 30))
    assert.equal(srv.restarts.length, 1)

    // A second save while restarting: refused, and the error carries the body.
    await assert.rejects(api.save({ SMTP_HOST: 'x' }), (err) => err.status === 409 && err.body && err.body.error === 'RESTARTING')
    assert.equal(await api.serverAnswers(), true)
  } finally {
    await srv.close()
  }
})

test('a refusal throws with its status and body; serverAnswers is false when nobody answers', async () => {
  const srv = await startServer()
  const api = createSettingsApi({ base: srv.url + '/api/app-settings', statusUrl: srv.url + '/setup/status' })
  try {
    await assert.rejects(api.save({ NOT_IN_SCHEMA: 'x' }), (err) => err.status === 400 && Array.isArray(err.body.problems))
    await assert.rejects(api.save({ DB_API: '' }), (err) => err.status === 400)
    const missing = createSettingsApi({ base: srv.url + '/nothing', statusUrl: srv.url + '/nothing' })
    assert.equal(await missing.serverAnswers(), false)
  } finally {
    await srv.close()
  }
  assert.equal(await api.serverAnswers(), false, 'the server is gone')
})

test('createSettingsApi needs a base; plainJsonFetch keeps a non-JSON body', async () => {
  assert.throws(() => createSettingsApi({}), /base/)
  assert.throws(() => createSettingsApi(), /base/)
  const f = plainJsonFetch(async () => new Response('plain words', { status: 500 }))
  await assert.rejects(f('/x'), (err) => err.status === 500 && err.body === 'plain words' && err.message === 'HTTP 500')
  const ok = plainJsonFetch(async () => new Response('', { status: 200 }))
  assert.equal(await ok('/x'), null)
  const signed = createSettingsApi({ base: '/b', fetch: async (u, o) => ({ u, o }) })
  assert.deepEqual(await signed.load(), { u: '/b', o: undefined })
  assert.equal((await signed.check({ A: '1' })).u, '/b/check')
})
