import type { WatchConfig } from '../config/schema'
import { numericState, UNKNOWN_STATES, type HassEntities, type HassEntity } from '../ha/types'

/** Something of `home.alerts.watch` that needs a hand. */
export interface WatchAlert {
  kind: 'watch'
  name: string
  icon?: string
  /** Text of the settings; without it, the value or the state says what is wrong. */
  detail?: string
  value?: number
  unit?: string
  state?: string
}

function check(cfg: WatchConfig, e: HassEntity, now: number): Pick<WatchAlert, 'value' | 'unit' | 'state'> | null {
  const value = numericState(e)
  if (value !== null && ((cfg.below !== undefined && value < cfg.below) || (cfg.above !== undefined && value > cfg.above))) {
    const unit = e.attributes.unit_of_measurement
    return unit ? { value, unit } : { value }
  }
  // a number has no delay: its `last_changed` moves with every reading
  if (cfg.afterMinutes !== undefined && !(now - Date.parse(e.last_changed) >= cfg.afterMinutes * 60000)) return null
  if (cfg.notState !== undefined && e.state !== cfg.notState) return { state: e.state }
  const bare = cfg.notState === undefined && cfg.below === undefined && cfg.above === undefined
  const wanted = cfg.state ?? (bare ? 'on' : undefined)
  return wanted !== undefined && e.state === wanted ? {} : null
}

/** An entity that does not answer is no alert: a restart of Home Assistant must not light up the bar. */
export function watchAlerts(list: WatchConfig[], entities: HassEntities, now: number): WatchAlert[] {
  const out: WatchAlert[] = []
  for (const cfg of list) {
    const e = entities[cfg.entity]
    const found = e && ![...UNKNOWN_STATES].includes(e.state) ? check(cfg, e, now) : null
    if (found) out.push({ kind: 'watch', name: cfg.name, ...(cfg.icon ? { icon: cfg.icon } : {}), ...(cfg.detail ? { detail: cfg.detail } : found) })
  }
  return out
}
