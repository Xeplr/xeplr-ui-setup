// WHAT ANY APP SETTINGS DESIGN MUST RENDER — the blocking check
// (@xeplr/ui-utils useDesignCheck): a design missing one of these does not
// load; the page shows what is missing instead of a screen that half works.
//
//   xeplr-settings-sections   the list of sections (Core, each feature)
//   xeplr-settings-save       saves the open section's changes
//   xeplr-settings-check      the live checks, nothing written
//   xeplr-settings-discard    drops the open section's edits
//   xeplr-settings-<NAME>     an input for every EDITABLE setting of the open section
//
// Checked only once the settings are loaded and the page is not restarting.
import { inputId } from './settingsModel.js'

const ready = (c) => Boolean(c && c.section && !c.restart)

export const SETTINGS_RULES = [
  { id: 'xeplr-settings-sections', label: 'Sections list', when: ready },
  { id: 'xeplr-settings-save', label: 'Save button', when: ready },
  { id: 'xeplr-settings-check', label: 'Check button', when: ready },
  { id: 'xeplr-settings-discard', label: 'Discard button', when: ready }
]

/** The rules for the page as it is now: the fixed ones, and one input per editable setting of the open section. */
export function settingsRules(controller) {
  const section = controller && controller.section
  if (!ready(controller)) return SETTINGS_RULES
  const inputs = section.settings.filter((s) => s.editable).map((s) => ({
    id: inputId(s.name), label: 'Input for ' + s.name, when: ready
  }))
  return SETTINGS_RULES.concat(inputs)
}
