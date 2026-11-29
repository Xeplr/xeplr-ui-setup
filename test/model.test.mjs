import test from 'node:test'
import assert from 'node:assert'
import { sectionsOf, groupStatus, valueText, draftValue, changesOf, confirmText, problemsOf, openSection, inputId, loadError, restarted } from '../src/settingsModel.js'
import { settingsRules, SETTINGS_RULES } from '../src/validateDesign.js'

const view = {
  groups: [{ key: 'core', label: 'Core', needs: [] }, { key: 'email', label: 'Email', help: 'h', needs: [{ name: 'SMTP_HOST', label: 'Mail server' }] }, { key: 'empty', label: 'Nothing', needs: [] }],
  settings: [
    { name: 'DB_API', group: 'core', editable: true, set: true, value: 'demo' },
    { name: 'KEY', group: 'core', editable: false, secret: true, set: true },
    { name: 'SMTP_PASS', group: 'email', editable: true, secret: true, set: false }
  ]
}

test('sections: groups with settings, in order, each with its status', () => {
  const s = sectionsOf(view)
  assert.deepEqual(s.map((x) => x.key), ['core', 'email'])
  assert.deepEqual(s[0].status, { tone: 'good', text: 'Complete' })
  assert.equal(s[1].status.text, 'Off — needs Mail server')
  assert.deepEqual(sectionsOf(null), [])
})

test('status: on, wrong value with the reason, core wording', () => {
  assert.equal(groupStatus({ key: 'email', needs: [] }).text, 'On')
  assert.deepEqual(groupStatus({ key: 'x', needs: [{ label: 'L', reason: 'a number' }] }), { tone: 'bad', text: 'Off — wrong value: a number' })
  assert.equal(groupStatus({ key: 'core', needs: [{ label: 'L', reason: 'r' }] }).text, 'Wrong value: r')
  assert.equal(groupStatus({ key: 'core', needs: [{ label: 'L' }] }).text, 'Needs L')
})

test('a secret never shows a value; its box starts empty', () => {
  assert.equal(valueText({ secret: true, set: true, value: 'leak' }), 'Set')
  assert.equal(valueText({ secret: true, set: false }), 'Not set')
  assert.equal(valueText({ set: true, value: 'v' }), 'v')
  assert.equal(valueText({ set: false }), 'Not set')
  assert.equal(valueText(null), '')
  assert.equal(draftValue({ name: 'S', secret: true, value: 'x' }, {}), '')
  assert.equal(draftValue({ name: 'A', value: 'x' }, {}), 'x')
  assert.equal(draftValue({ name: 'A', value: 'x' }, { A: 'y' }), 'y')
})

test('changes: only real edits of editable settings; an empty secret is kept', () => {
  const settings = view.settings
  assert.deepEqual(changesOf(settings, { DB_API: 'demo', KEY: 'z', SMTP_PASS: '' }), {})
  assert.deepEqual(changesOf(settings, { DB_API: ' other ', SMTP_PASS: 'p' }), { DB_API: 'other', SMTP_PASS: 'p' })
  assert.deepEqual(changesOf(settings, null), {})
})

test('confirm, problems, open section, ids, load errors', () => {
  assert.match(confirmText(20, 1), /Save 1 setting\?.*about 20 seconds/)
  assert.match(confirmText(0, 2), /2 settings.*about 15 seconds/)
  assert.deepEqual(problemsOf({ body: { problems: ['a'] } }), ['a'])
  assert.deepEqual(problemsOf({ body: { message: 'm' } }), ['m'])
  assert.deepEqual(problemsOf({ body: { error: 'two words' } }), ['two words'])
  assert.deepEqual(problemsOf({ body: { error: 'CODE' }, message: 'x' }), ['x'])
  assert.deepEqual(problemsOf(null), ['Could not save the settings'])
  const s = sectionsOf(view)
  assert.equal(openSection(s, 'email').key, 'email')
  assert.equal(openSection(s, 'nope').key, 'core')
  assert.equal(openSection([], 'x'), null)
  assert.equal(inputId('DB_API'), 'xeplr-settings-DB_API')
  assert.match(loadError({ status: 403 }), /Only the Super Admin/)
  assert.equal(loadError({ message: 'm' }), 'm')
  assert.equal(loadError(null), 'Could not load the settings')
})

test('restarted: the new process, not the old one still answering', () => {
  assert.equal(restarted(true, false, 0, 1000), false)
  assert.equal(restarted(true, true, 0, 1000), true)
  assert.equal(restarted(true, false, 0, 9000), true)
  assert.equal(restarted(false, true, 0, 9000), false)
  assert.equal(restarted(true, false, 0, 600, 500), true)
})

test('design rules: fixed ids, plus one input per editable setting of the open section', () => {
  assert.equal(settingsRules(null), SETTINGS_RULES)
  const section = sectionsOf(view)[0]
  const rules = settingsRules({ section })
  assert.deepEqual(rules.map((r) => r.id), ['xeplr-settings-sections', 'xeplr-settings-save', 'xeplr-settings-check', 'xeplr-settings-discard', 'xeplr-settings-DB_API'])
  assert.equal(rules[0].when({ section }), true)
  assert.equal(rules[0].when({ section, restart: {} }), false)
  assert.equal(settingsRules({ section, restart: {} }), SETTINGS_RULES)
})
