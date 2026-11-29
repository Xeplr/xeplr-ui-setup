// @xeplr/ui-setup — the App settings page for @xeplr/setup's settingsRouter.
// Model (no React) · controller (hook, no JSX) · designs · rules · page.
export * from './settingsModel.js'
export { createSettingsApi, plainJsonFetch } from './settingsApi.js'
export { useAppSettingsController } from './useAppSettingsController.js'
export { SETTINGS_RULES, settingsRules } from './validateDesign.js'
export { AppSettingsDesign, DesignBroken } from './designs/index.js'
export { AppSettingsPage } from './pages.jsx'
