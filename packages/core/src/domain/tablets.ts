import type { PaddockConfig } from '../config/schema'

/**
 * The settings as one tablet sees them: what `tablets.<name>` says replaces the common values.
 * An unknown or missing name leaves the settings as they are.
 */
export function configForTablet(config: PaddockConfig, name: string | null | undefined): PaddockConfig {
  const own = name ? config.tablets?.[name] : undefined
  if (!own) return config
  const result: PaddockConfig = { ...config }
  if (own.indoor) result.sidebar = { ...config.sidebar, indoor: own.indoor }
  if (own.homeActions) {
    const wanted = own.homeActions
    const place = (entity: string) => {
      const i = wanted.indexOf(entity)
      return i < 0 ? wanted.length : i
    }
    const inOrder = <T extends { entity: string }>(list: T[]) => [...list].sort((a, b) => place(a.entity) - place(b.entity))
    if (config.home?.actions) result.home = { ...config.home, actions: inOrder(config.home.actions.filter((a) => wanted.includes(a.entity))) }
    // chosen ones first, in the tablet's order (the Home row only has a few free places)
    if (config.heating) result.heating = { ...config.heating, actions: inOrder(config.heating.actions.map((a) => ({ ...a, home: wanted.includes(a.entity) }))) }
  }
  return result
}
