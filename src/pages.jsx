import { useMemo } from 'react'
import { useDesignCheck } from '@xeplr/ui-utils/src/designCheck/useDesignCheck.js'
import { useAppSettingsController } from './useAppSettingsController.js'
import { settingsRules } from './validateDesign.js'
import { createSettingsApi } from './settingsApi.js'
import AppSettingsDesign from './designs/AppSettingsDesign.jsx'
import DesignBroken from './designs/DesignBroken.jsx'

// THE READY-MADE PAGE: controller + design + the blocking design check.
//
//   <AppSettingsPage base="/api/app-settings" fetch={authFetch} statusUrl="/setup/status" />
//   <AppSettingsPage api={myApi} design={MyDesign} />
//
// `design` re-skins it (it must render validateDesign.js's ids); `api`
// replaces the calls (createSettingsApi's shape).
export function AppSettingsPage({ api, base, fetch, statusUrl, design, title, intro, confirm, reload }) {
  const calls = useMemo(() => api || createSettingsApi({ base, fetch, statusUrl }), [api, base, fetch, statusUrl])
  const ctrl = useAppSettingsController({ api: calls, confirm, reload })
  const check = useDesignCheck(settingsRules(ctrl), ctrl)
  if (check.missing.length) return <DesignBroken missing={check.missing} />
  const Design = design || AppSettingsDesign
  return <div ref={check.ref}><Design {...ctrl} title={title} intro={intro} /></div>
}

export default AppSettingsPage
