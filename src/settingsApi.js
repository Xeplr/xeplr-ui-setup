// THE CALLS THE APP SETTINGS PAGE MAKES (no React). The routes are
// @xeplr/setup's settingsRouter, mounted by the app at `base` behind its own
// gate and Super Admin permission:
//
//   GET  <base>          { groups, settings, restartSeconds, restarting }
//   POST <base>/check    { values } → { problems, results }   nothing written
//   POST <base>          { values } → { ok, changed, restartSeconds, message }
//
// plus `statusUrl` — GET /setup/status, served by @xeplr/base-apis before
// sign-in — asked while the app restarts, to know when it answers again.
//
// `fetch` is the app's signed fetch (@xeplr/ui-account's authFetch): it
// returns the parsed body and throws { status, body } on a refusal. Without
// one, plainJsonFetch does the same over the browser's fetch (no sign-in).

/** fetch that answers the parsed body and throws an Error carrying { status, body } — authFetch's contract. */
export function plainJsonFetch(fetchImpl) {
  const f = fetchImpl || globalThis.fetch
  return async function jsonFetch(url, opts) {
    const o = Object.assign({}, opts || {})
    o.headers = Object.assign({ 'content-type': 'application/json' }, o.headers || {})
    const res = await f(url, o)
    const text = await res.text()
    let body = null
    try { body = text ? JSON.parse(text) : null } catch (_) { body = text }
    if (!res.ok) {
      const err = new Error((body && (body.message || body.error)) || ('HTTP ' + res.status))
      err.status = res.status
      err.body = body
      throw err
    }
    return body
  }
}

/**
 * @param {object} opts
 * @param {string} opts.base         where the app mounted settingsRouter, e.g. '/api/app-settings'
 * @param {string} [opts.statusUrl]  GET /setup/status as the browser reaches it (default '/setup/status')
 * @param {function} [opts.fetch]    authFetch; default plainJsonFetch()
 * @param {function} [opts.rawFetch] the unsigned fetch for statusUrl (default globalThis.fetch)
 */
export function createSettingsApi(opts) {
  opts = opts || {}
  if (!opts.base) throw new Error('createSettingsApi: base (where settingsRouter is mounted) is required')
  const base = String(opts.base).replace(/\/+$/, '')
  const call = opts.fetch || plainJsonFetch(opts.rawFetch)
  const statusUrl = opts.statusUrl || '/setup/status'
  const raw = opts.rawFetch || ((u, o) => globalThis.fetch(u, o))
  return {
    load: () => call(base),
    check: (values) => call(base + '/check', { method: 'POST', body: JSON.stringify({ values }) }),
    save: (values) => call(base, { method: 'POST', body: JSON.stringify({ values }) }),
    /** Whether the API answers again after its restart (mode 'running'). Never throws. */
    serverAnswers: async () => {
      try {
        const res = await raw(statusUrl, { cache: 'no-store' })
        if (!res.ok) return false
        const body = await res.json()
        return body.mode === 'running'
      } catch (_) {
        return false
      }
    }
  }
}
