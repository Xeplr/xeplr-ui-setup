// THE APP SETTINGS PAGE, AS DATA (no React, no fetch): which sections there
// are, what each one says about its feature, what a setting shows, and which
// edits are real changes. The shape read here is what @xeplr/setup's
// settingsRouter answers (GET <mount> → { groups, settings, restartSeconds }).

/** Each group (Core first, then a feature) with its settings and its status line. */
export function sectionsOf(view) {
  if (!view || !Array.isArray(view.groups)) return []
  const settings = view.settings || []
  return view.groups.map((g) => ({
    key: g.key,
    label: g.label,
    help: g.help || '',
    status: groupStatus(g),
    settings: settings.filter((s) => s.group === g.key)
  })).filter((s) => s.settings.length > 0)
}

/**
 * on / off — needs a setting / off — wrong value (with the server's reason).
 * Core is "complete" rather than "on": the app does not run without it.
 */
export function groupStatus(group) {
  const needs = (group && group.needs) || []
  const core = group && group.key === 'core'
  if (!needs.length) return { tone: 'good', text: core ? 'Complete' : 'On' }
  const wrong = needs.filter((n) => n.reason)
  if (wrong.length) return { tone: 'bad', text: (core ? 'Wrong value' : 'Off — wrong value') + ': ' + wrong.map((n) => n.reason).join('; ') }
  return { tone: 'warn', text: (core ? 'Needs ' : 'Off — needs ') + needs.map((n) => n.label).join(', ') }
}

/** What a setting shows when it is not being edited. A secret never has a value here. */
export function valueText(setting) {
  if (!setting) return ''
  if (setting.secret) return setting.set ? 'Set' : 'Not set'
  return setting.set ? setting.value : 'Not set'
}

/** The box's starting text: the current value; a secret's Replace box starts empty. */
export function draftValue(setting, draft) {
  if (draft && Object.prototype.hasOwnProperty.call(draft, setting.name)) return draft[setting.name]
  return setting.secret ? '' : (setting.value || '')
}

/**
 * The edits in one section that change something → { NAME: value }.
 * An empty secret box means "keep it"; a value typed as it already is is no change.
 */
export function changesOf(settings, draft) {
  const out = {}
  ;(settings || []).forEach((s) => {
    if (!s.editable || !draft || !Object.prototype.hasOwnProperty.call(draft, s.name)) return
    const v = String(draft[s.name] == null ? '' : draft[s.name]).trim()
    if (s.secret) { if (v) out[s.name] = v; return }
    if (v !== String(s.value || '')) out[s.name] = v
  })
  return out
}

/** The confirm before saving. */
export function confirmText(seconds, count) {
  const n = Number(seconds) > 0 ? Math.round(Number(seconds)) : 15
  return 'Save ' + count + ' setting' + (count === 1 ? '' : 's') + '? The app restarts to apply this — about ' + n + ' seconds. Everyone using it is disconnected for that time.'
}

/** The reasons a refusal carries, as lines. */
export function problemsOf(err) {
  const body = err && err.body
  if (body && Array.isArray(body.problems) && body.problems.length) return body.problems
  if (body && body.message) return [body.message]
  if (body && body.error && typeof body.error === 'string' && body.error.indexOf(' ') !== -1) return [body.error]
  return [(err && err.message) || 'Could not save the settings']
}

/** The section open in the URL, or the first one. */
export function openSection(sections, key) {
  if (!sections.length) return null
  return sections.find((s) => s.key === key) || sections[0]
}

/** The id of a setting's input box — what the design must render and the design check looks for. */
export function inputId(name) {
  return 'xeplr-settings-' + name
}

/** The message when the list cannot be loaded (403 = not the Super Admin). */
export function loadError(err) {
  if (err && err.status === 403) return 'Only the Super Admin can see the app\'s settings.'
  return (err && err.message) || 'Could not load the settings'
}

/**
 * Whether the restarted server is the new one: it must have gone away first,
 * or `graceMs` passed — so the old process answering its last requests is not
 * taken for the new one.
 */
export function restarted(up, wentAway, startedAt, now, graceMs) {
  return Boolean(up && (wentAway || now - startedAt > (graceMs == null ? 8000 : graceMs)))
}
