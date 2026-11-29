import './AppSettings.css'

// What the page shows INSTEAD of a design that lacks a required element
// (validateDesign.js): the names of what is missing, never a half-working screen.
export default function DesignBroken({ missing }) {
  return (
    <section className="xeplr-settings">
      <div className="xeplr-settings-broken" role="alert">
        <strong>This App settings design cannot load — it is missing:</strong>
        <ul>{(missing || []).map((m) => <li key={m}>{m}</li>)}</ul>
      </div>
    </section>
  )
}
