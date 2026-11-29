# @xeplr/ui-setup

**The App settings page** for apps that use [`@xeplr/setup`](https://www.npmjs.com/package/@xeplr/setup):
the Super Admin sees every setting the install runs with (its env file), changes
one in place, and the app restarts into it. The rules — what may be changed, the
live checks, the audit, the restart — are the server's (`settingsRouter`); this
package only draws and drives the page.

```
npm install @xeplr/ui-setup
```

Peers: `react`, `react-router-dom` (the open section lives in the URL),
`@xeplr/ui-utils` ≥ 1.1.14 (the URL hook and the blocking design check).

## Use it

The ready-made page, signed with `@xeplr/ui-account`'s `authFetch`:

```jsx
import { authFetch } from '@xeplr/ui-account'
import { AppSettingsPage } from '@xeplr/ui-setup'

<Route path="/settings/app" element={
  <AppSettingsPage base="/api/app-settings" fetch={authFetch} statusUrl="/setup/status" />
} />
```

| prop | |
|---|---|
| `base` | where the app mounted `settingsRouter` (behind its gate) — required unless `api` is given |
| `fetch` | the signed fetch: answers the parsed body, throws `{ status, body }` (`authFetch`). Default: plain `fetch` with the same contract (`plainJsonFetch`) |
| `statusUrl` | `GET /setup/status` as the browser reaches it (default `/setup/status`) — asked while the app restarts; served before sign-in by `@xeplr/base-apis` |
| `api` | replaces the calls: `{ load, check, save, serverAnswers }` (`createSettingsApi`'s shape) |
| `design` | your own design component — it receives the controller's props and must render the ids below |
| `title`, `intro` | the heading and the line under it |
| `confirm`, `reload` | `(text) => boolean` before saving (default `window.confirm`); what to do once the restarted app answers (default `location.reload()`) |

## MVC

- **Model** (`settingsModel.js`, `settingsApi.js` — no React): `sectionsOf(view)`, `groupStatus`, `valueText` (a secret is only *Set* / *Not set*), `draftValue`, `changesOf` (an empty secret box keeps the secret; unchanged values are dropped), `confirmText`, `problemsOf`, `openSection`, `inputId`, `loadError`, `restarted`; `createSettingsApi({ base, statusUrl, fetch, rawFetch })`, `plainJsonFetch()`.
- **Controller** (`useAppSettingsController({ api, confirm, reload, pollMs })`, no JSX): load, the open section (`?section=` in the URL), per-section draft, `check`, `save` (asks first: the app restarts), then waits — every 2 s — for `/setup/status` to answer `running` from the *new* process (it must go away first, or 8 s pass) and reloads.
- **Design** (`designs/AppSettingsDesign.jsx` + `AppSettings.css`): presentation only. Classes `xeplr-settings-*`; colours from `@xeplr/ui-account`'s `--xeplr-*` tokens, dark fallbacks.
- **Page** (`AppSettingsPage`): controller + design + the check.

## Design check (blocking)

A design that does not render these does **not load** — `DesignBroken` names
what is missing instead (`@xeplr/ui-utils` `useDesignCheck`). Checked once the
settings are loaded and the app is not restarting:

| id | |
|---|---|
| `xeplr-settings-sections` | the list of sections (Core, then each feature) |
| `xeplr-settings-save` | saves the open section |
| `xeplr-settings-check` | the live checks, nothing written |
| `xeplr-settings-discard` | drops the open section's edits |
| `xeplr-settings-<NAME>` | an input for every **editable** setting of the open section (`inputId(name)`) |

`SETTINGS_RULES` and `settingsRules(controller)` export them.

## The server side

The app mounts `@xeplr/setup`'s `settingsRouter({ schema, envFile, onChange })`
at `base`, behind its sign-in gate and a Super Admin-only permission (a
system-scope `apis` row), keeps the audit row in `onChange` (names only), and
its other processes call `restartOnChange()`. Apps made by `@xeplr/cli` (0.7+)
and xeplr-monitor come wired. Xeplr BI still has its own copy of this page
(`bi/ui/src/appSettings`) and can switch to this package.

## Test

`npm test` — the model; `createSettingsApi` against the real `settingsRouter` +
`statusHandler` over HTTP with a temp env file (save writes the file, is
audited, restarts; 400 / 409 refusals); the default design built with esbuild
and rendered with `react-dom/server` for every section of a real settings list,
carrying every required id and no secret value. No database needed.
