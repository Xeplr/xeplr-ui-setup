# @xeplr/ui-setup — map

The App settings page for `@xeplr/setup`'s `settingsRouter` (a running app's env file, Super Admin only, restart into
the change). Browser only, MVC + blocking design check. Used by `@xeplr/cli` apps and xeplr-monitor; BI has its own copy
(`bi/ui/src/appSettings`) to switch over later.

## Where things are
- `src/settingsModel.js` — pure: `sectionsOf`, `groupStatus`, `valueText`, `draftValue`, `changesOf`, `confirmText`, `problemsOf`, `openSection`, `inputId`, `loadError`, `restarted`
- `src/settingsApi.js` — `createSettingsApi({ base, statusUrl, fetch, rawFetch })` → `load/check/save/serverAnswers`; `plainJsonFetch()` (authFetch's contract over plain fetch)
- `src/useAppSettingsController.js` — state; `?section=` via `@xeplr/ui-utils/src/url/useUrlState.js`; restart wait loop
- `src/validateDesign.js` — `SETTINGS_RULES`, `settingsRules(ctrl)` (one input id per editable setting)
- `src/designs/AppSettingsDesign.jsx` + `AppSettings.css` (`xeplr-settings-*`), `DesignBroken.jsx`, `designs/index.js`
- `src/pages.jsx` — `AppSettingsPage` (controller + `useDesignCheck` + design); `src/index.js` exports all

## Flow
Page → `createSettingsApi` → `GET <base>` → `sectionsOf` → edit → `POST <base>/check` | `POST <base>` → `{ restartSeconds }` →
restart screen → poll `statusUrl` until the new process says `running` → reload.

## Rules and traps
- The server decides everything (what is editable, checks, audit); never add rules here that the server lacks.
- A secret has no value in any answer; the design shows only Set / Not set and an empty Replace box.
- Required ids are the contract with custom designs — change `validateDesign.js`, the default design and README together.
- Imports from `@xeplr/ui-utils` by file path (not its index) to keep the bundle small.

## Test
- `npm test` (`node --test test/*.test.mjs`): `model`, `api` (real `@xeplr/setup` server over HTTP), `design` (esbuild + react-dom/server; bundles go to `test/.build/`, gitignored).
