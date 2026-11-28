import type { HeatingActionConfig, HeatingZoneConfig } from '../config/schema'
import { isAvailable, numericState, type HassEntity, type ServiceCall } from '../ha/types'
import { isHeating, toThermostat } from './climate'

/** One room of the Heating page. */
export interface HeatingZone {
  available: boolean
  /** Room temperature: the configured sensor first (a heater's own probe is often wrong), else the thermostat's. */
  current: number | null
  humidity: number | null
  /** Setpoint shown: the configured setpoint sensor, else the thermostat's; null when there is none. */
  target: number | null
  /** The thermostat is off (or there is no thermostat). */
  off: boolean
  heating: boolean
  /** − / + are offered: a thermostat that the configuration does not keep read-only. */
  adjustable: boolean
  /** The power button too: adjustable, and the thermostat has an "off" mode (some only have auto / heat). */
  switchable: boolean
  step: number
  min: number
  max: number
}

/** What the setpoint of a zone may be moved to: the thermostat's limits and step. */
const SETPOINT = { min: 5, max: 30, step: 0.5 }

export function toZone(
  cfg: HeatingZoneConfig,
  entities: { climate?: HassEntity; temperature?: HassEntity; humidity?: HassEntity; setpoint?: HassEntity },
): HeatingZone {
  const { climate, temperature, humidity, setpoint } = entities
  const a = climate?.attributes ?? {}
  const own = climate ? toThermostat(climate) : null
  const current = numericState(temperature) ?? own?.current ?? null
  const off = !climate || climate.state === 'off'
  const target = numericState(setpoint) ?? (climate && typeof a.temperature === 'number' ? a.temperature : null)
  // with the room's own temperature, "heating" follows hvac_action when the thermostat reports it
  const adjustable = !!cfg.entity && !cfg.readOnly && !cfg.setpoint && typeof a.temperature === 'number'
  const heating = !!own && isAvailable(climate) && !off && isHeating({ ...own, current, target: target ?? own.target })
  return {
    available: cfg.entity ? isAvailable(climate) : isAvailable(temperature),
    current,
    humidity: numericState(humidity),
    target,
    off,
    heating,
    adjustable,
    switchable: adjustable && Array.isArray(a.hvac_modes) && a.hvac_modes.includes('off'),
    step: typeof a.target_temp_step === 'number' && a.target_temp_step > 0 ? a.target_temp_step : SETPOINT.step,
    min: typeof a.min_temp === 'number' ? a.min_temp : SETPOINT.min,
    max: typeof a.max_temp === 'number' ? a.max_temp : SETPOINT.max,
  }
}

/** The setpoint one step up or down, kept within the thermostat's limits; null when it cannot move. */
export function steppedSetpoint(zone: HeatingZone, direction: 1 | -1): number | null {
  if (!zone.adjustable || zone.target === null) return null
  const next = Math.round((zone.target + direction * zone.step) / zone.step) * zone.step
  const clamped = Math.max(zone.min, Math.min(zone.max, Number(next.toFixed(2))))
  return clamped === zone.target ? null : clamped
}

/**
 * Power button of a zone. On means heating: an air conditioner turned back on in its last mode could cool.
 * A thermostat without a "heat" mode is turned on in its own last mode.
 */
export function zonePowerCall(entity: string, off: boolean, hvacModes: unknown = []): ServiceCall {
  if (!off) return { domain: 'climate', service: 'turn_off', target: entity }
  if (Array.isArray(hvacModes) && hvacModes.includes('heat')) return { domain: 'climate', service: 'set_hvac_mode', target: entity, data: { hvac_mode: 'heat' } }
  return { domain: 'climate', service: 'turn_on', target: entity }
}

// ---------- actions (buttons of the Heating page) ----------

/**
 * toggle: switched on and off (input_boolean, switch, fan…).
 * run: started, never stopped from the wall (script, scene, button): stopping a script half-way
 * would leave the house in the middle of what it does (a boost that never ends).
 */
export type HeatingActionKind = 'toggle' | 'run'

const RUN_DOMAINS = ['script', 'scene', 'button', 'input_button']

export const actionKind = (entity: string): HeatingActionKind => (RUN_DOMAINS.includes(entity.split('.')[0]) ? 'run' : 'toggle')

export interface HeatingAction {
  kind: HeatingActionKind
  available: boolean
  /** toggle: on · run: running now (a script that waits, e.g. a one-hour boost) */
  active: boolean
}

export function toAction(cfg: HeatingActionConfig, entity: HassEntity | undefined): HeatingAction {
  const kind = actionKind(cfg.entity)
  return { kind, available: isAvailable(entity), active: entity?.state === 'on' }
}

/** What a press does; null when there is nothing to do (a script already running is not started twice). */
export function actionCall(cfg: HeatingActionConfig, action: HeatingAction): ServiceCall | null {
  const domain = cfg.entity.split('.')[0]
  if (action.kind === 'toggle') return { domain: 'homeassistant', service: action.active ? 'turn_off' : 'turn_on', target: cfg.entity }
  if (action.active) return null
  if (domain === 'button' || domain === 'input_button') return { domain, service: 'press', target: cfg.entity }
  return { domain, service: 'turn_on', target: cfg.entity }
}

// ---------- mode (input_select / select) ----------

export interface HeatingMode {
  available: boolean
  value: string | null
  options: string[]
}

export function toMode(entity: HassEntity | undefined): HeatingMode {
  const options = entity?.attributes?.options
  return {
    available: isAvailable(entity),
    value: isAvailable(entity) ? (entity!.state ?? null) : null,
    options: Array.isArray(options) ? options.filter((o): o is string => typeof o === 'string') : [],
  }
}

export function modeCall(entity: string, option: string): ServiceCall {
  const domain = entity.split('.')[0] === 'select' ? 'select' : 'input_select'
  return { domain, service: 'select_option', target: entity, data: { option } }
}
