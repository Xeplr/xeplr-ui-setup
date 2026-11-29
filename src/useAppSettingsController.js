import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useUrlParams } from '@xeplr/ui-utils/src/url/useUrlState.js'
import { sectionsOf, openSection, changesOf, confirmText, problemsOf, loadError, restarted } from './settingsModel.js'

// THE APP SETTINGS PAGE'S STATE (no JSX): the open section lives in the URL
// (?section=email), edits are kept per section until saved, Save asks first
// (the app restarts), then the page waits for the server to answer again and
// reloads itself.
//
//   useAppSettingsController({ api, confirm, reload, pollMs })
//     api      createSettingsApi(...) — load / check / save / serverAnswers
//     confirm  (text) => boolean; default window.confirm
//     reload   () => void once the restarted app answers; default location.reload
export function useAppSettingsController(opts) {
  const { api, confirm, reload, pollMs } = opts || {}
  if (!api) throw new Error('useAppSettingsController: api (createSettingsApi) is required')
  const url = useUrlParams()
  const [view, setView] = useState(null)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState({})
  const [problems, setProblems] = useState([])
  const [checks, setChecks] = useState(null)
  const [busy, setBusy] = useState('')            // '' | 'checking' | 'saving'
  const [restart, setRestart] = useState(null)    // { seconds, message, startedAt } while waiting
  const waiting = useRef(false)

  const load = useCallback(async () => {
    try {
      setView(await api.load())
      setError('')
    } catch (e) {
      setError(loadError(e))
    }
  }, [api])
  useEffect(() => { load() }, [load])

  const sections = useMemo(() => sectionsOf(view), [view])
  const section = openSection(sections, url.get('section'))
  const changes = section ? changesOf(section.settings, draft) : {}
  const changeCount = Object.keys(changes).length

  function open(key) {
    setProblems([]); setChecks(null)
    url.set({ section: key }, { replace: true })
  }
  function edit(name, value) { setDraft((d) => ({ ...d, [name]: value })) }
  function discard() {
    if (!section) return
    setDraft((d) => {
      const next = { ...d }
      section.settings.forEach((s) => { delete next[s.name] })
      return next
    })
    setProblems([]); setChecks(null)
  }

  async function check() {
    setBusy('checking'); setProblems([]); setChecks(null)
    try {
      const out = await api.check(changes)
      setProblems(out.problems || [])
      setChecks(out.results || [])
    } catch (e) {
      setProblems(problemsOf(e))
    } finally {
      setBusy('')
    }
  }

  async function save() {
    if (!changeCount) return
    const ask = confirm || ((text) => window.confirm(text))
    if (!ask(confirmText(view && view.restartSeconds, changeCount))) return
    setBusy('saving'); setProblems([]); setChecks(null)
    try {
      const out = await api.save(changes)
      setRestart({ seconds: out.restartSeconds, message: out.message, startedAt: Date.now() })
    } catch (e) {
      setProblems(problemsOf(e))
      if (e.body && Array.isArray(e.body.results)) setChecks(e.body.results)
    } finally {
      setBusy('')
    }
  }

  // While it restarts: ask every pollMs whether the server answers again, then reload.
  useEffect(() => {
    if (!restart || waiting.current) return undefined
    waiting.current = true
    let stopped = false
    let wentAway = false
    let timer = null
    const every = pollMs || 2000
    const tick = async () => {
      if (stopped) return
      const up = await api.serverAnswers()
      if (!up) wentAway = true
      if (restarted(up, wentAway, restart.startedAt, Date.now())) {
        (reload || (() => window.location.reload()))()
        return
      }
      timer = setTimeout(tick, every)
    }
    timer = setTimeout(tick, every)
    return () => { stopped = true; clearTimeout(timer) }
  }, [restart, api, reload, pollMs])

  return { view, error, sections, section, open, draft, edit, discard, changes, changeCount, check, save, busy, problems, checks, restart, reload: load }
}
