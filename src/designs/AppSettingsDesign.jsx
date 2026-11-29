import { valueText, draftValue, inputId } from '../settingsModel.js'
import './AppSettings.css'

// THE APP SETTINGS PAGE, drawn — presentation only: everything arrives as
// props from useAppSettingsController. Sections down the left (Core, then
// each feature with its on/off), the open section's settings on the right,
// each edited in place; Save per section. A custom design must render the
// ids in validateDesign.js (SETTINGS_RULES + one input per editable setting).
export default function AppSettingsDesign({ title, intro, error, view, sections, section, open, edit, draft, discard, changeCount, check, save, busy, problems, checks, restart }) {
  if (restart) {
    return (
      <section className="xeplr-settings">
        <div className="xeplr-settings-card" role="status">
          <h1 className="xeplr-settings-title">Restarting with the new settings…</h1>
          <p className="xeplr-settings-sub">{restart.message} This page reloads by itself when the app answers again.</p>
        </div>
      </section>
    )
  }
  return (
    <section className="xeplr-settings">
      <header className="xeplr-settings-head">
        <h1 className="xeplr-settings-title">{title || 'App settings'}</h1>
        <p className="xeplr-settings-sub">{intro || 'The settings this install runs with, kept in its env file. Saving one restarts the app to apply it. Secrets are never shown — only whether they are set; type in a Replace box to change one.'}</p>
      </header>
      {error && <p className="xeplr-settings-alert" role="alert">{error}</p>}
      {!view && !error && <p className="xeplr-settings-sub" role="status">Loading…</p>}
      {view && (
        <div className="xeplr-settings-body">
          <nav id="xeplr-settings-sections" className="xeplr-settings-nav" aria-label="Sections">
            {sections.map((s) => (
              <button key={s.key} type="button" className={'xeplr-settings-tab' + (section && s.key === section.key ? ' is-open' : '')} onClick={() => open(s.key)}>
                <span className="xeplr-settings-tab-name">{s.label}</span>
                <span className={'xeplr-settings-pill is-' + s.status.tone}>{s.status.tone === 'good' ? s.status.text : 'Off'}</span>
              </button>
            ))}
          </nav>
          {section && (
            <div className="xeplr-settings-card">
              <div className="xeplr-settings-section-head">
                <h2 className="xeplr-settings-card-title">{section.label}</h2>
                {section.help && <p className="xeplr-settings-sub">{section.help}</p>}
                <p className={'xeplr-settings-status is-' + section.status.tone}>{section.status.text}</p>
              </div>
              <ul className="xeplr-settings-list">
                {section.settings.map((s) => (
                  <li key={s.name} className="xeplr-settings-row">
                    <div className="xeplr-settings-label">
                      <label htmlFor={inputId(s.name)}>{s.label}</label>
                      <code className="xeplr-settings-name">{s.name}</code>
                      {s.help && <p className="xeplr-settings-help">{s.help}</p>}
                    </div>
                    <div className="xeplr-settings-value">
                      {s.editable ? (
                        <>
                          {s.secret && <span className={'xeplr-settings-pill ' + (s.set ? 'is-good' : 'is-neutral')}>{valueText(s)}</span>}
                          <input
                            id={inputId(s.name)} className="xeplr-settings-input" autoComplete="off" spellCheck={false}
                            type={s.secret ? 'password' : 'text'}
                            placeholder={s.secret ? 'Replace — leave empty to keep' : (s.optional ? 'Not set' : '')}
                            value={draftValue(s, draft)} onChange={(e) => edit(s.name, e.target.value)}
                          />
                        </>
                      ) : (
                        <>
                          <span className="xeplr-settings-fixed">{s.kind === 'generated' ? (s.set ? 'Generated' : 'Not generated yet') : valueText(s)}</span>
                          <p className="xeplr-settings-why">{s.why}</p>
                        </>
                      )}
                      {s.problem && <p className="xeplr-settings-problem">{s.problem}</p>}
                    </div>
                  </li>
                ))}
              </ul>
              {problems.length > 0 && (
                <ul className="xeplr-settings-alert xeplr-settings-problems" role="alert">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
              )}
              {checks && checks.length > 0 && (
                <ul className="xeplr-settings-checks" role="status">
                  {checks.map((c) => <li key={c.name} className={c.ok ? 'is-good' : 'is-bad'}>{c.label}: {c.ok ? 'works' : c.error}</li>)}
                </ul>
              )}
              <div className="xeplr-settings-actions">
                <button id="xeplr-settings-save" type="button" className="xeplr-settings-primary" disabled={!changeCount || !!busy} onClick={() => save()}>
                  {busy === 'saving' ? 'Saving…' : 'Save ' + section.label}
                </button>
                <button id="xeplr-settings-check" type="button" className="xeplr-settings-button" disabled={!changeCount || !!busy} onClick={check}>
                  {busy === 'checking' ? 'Checking…' : 'Check'}
                </button>
                <button id="xeplr-settings-discard" type="button" className="xeplr-settings-button" disabled={!changeCount || !!busy} onClick={discard}>Discard</button>
                <span className="xeplr-settings-count">{changeCount ? changeCount + ' change' + (changeCount === 1 ? '' : 's') : 'No changes'}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
