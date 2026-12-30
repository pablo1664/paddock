import type { AlertsConfig } from '../config/schema'
import type { RateColourConfig } from '../config/schema'
import { numericState, type HassEntities } from '../ha/types'
import type { EveReminder } from './agenda'
import type { Openings } from './status'
import type { WatchAlert } from './watch'

export type Alert =
  | { kind: 'gate-open'; minutes: number }
  | { kind: 'offline'; name: string }
  | { kind: 'battery'; name: string; percent: number }
  | { kind: 'vigilance'; level: WarningLevel; risks: string[] }
  | { kind: 'rain'; minutes: number; text: string }
  /** Rain is coming and these are open: replaces the plain rain alert. */
  | { kind: 'rain-open'; minutes: number; names: string[] }
  /** A door open for longer than its delay (`home.status`). */
  | { kind: 'left-open'; name: string; minutes: number }
  | { kind: 'person'; camera: string }
  | { kind: 'doorbell' }
  /** A colour of the rate of the day that asked for an alert (`energy.rate`). */
  | { kind: 'rate'; day: 'today' | 'tomorrow'; name: string; tone: RateColourConfig['tone'] }
  /** Equipment that needs a hand (`home.alerts.watch`). */
  | WatchAlert
  /** An event of tomorrow to get ready for (`calendars[].remindFrom`). */
  | ({ kind: 'reminder' } & EveReminder)

export type WarningLevel = 'yellow' | 'orange' | 'red'

/** Météo-France has reported its levels in French, then in English; its risks may still be in the other language. */
const WARNING: Record<string, WarningLevel> = { yellow: 'yellow', jaune: 'yellow', orange: 'orange', red: 'red', rouge: 'red' }

/** Level of a warning or of one of its risks; null when there is nothing to say. */
export function warningLevel(value: unknown): WarningLevel | null {
  return (typeof value === 'string' && WARNING[value.trim().toLowerCase()]) || null
}

export interface AlertInputs {
  entities: HassEntities
  config: AlertsConfig
  /** Names of offline lights / covers / gate. */
  offline: string[]
  gateOpenMinutes: number | null
  gateAlertAfter: number
  /** Someone rang in the last 2 minutes */
  ringing?: boolean
  /** Rate-of-day colours that ask for an alert (see `rateAlerts`) */
  rate?: { day: 'today' | 'tomorrow'; colour: RateColourConfig }[]
  /** Doors and windows of `home.status` (see `readOpenings`) */
  openings?: Openings
  /** See `watchAlerts` */
  watch?: WatchAlert[]
  /** See `eveReminders` */
  reminders?: EveReminder[]
}

/** Everything worth a glance, most urgent first. */
export function buildAlerts({ entities, config, offline, gateOpenMinutes, gateAlertAfter, ringing, rate, openings, watch, reminders }: AlertInputs): Alert[] {
  const urgent: Alert[] = ringing ? [{ kind: 'doorbell' }] : []
  const rest: Alert[] = []

  for (const cam of config.people ?? []) if (entities[cam.sensor]?.state === 'on') urgent.push({ kind: 'person', camera: cam.name })

  const vig = config.vigilance ? entities[config.vigilance] : undefined
  const level = warningLevel(vig?.state)
  if (vig && level) {
    const risks = Object.entries(vig.attributes)
      .filter(([k, v]) => warningLevel(v) === level && !['attribution', 'friendly_name', 'icon'].includes(k))
      .map(([k]) => k.replace(/-/g, ' ').toLowerCase())
    urgent.push({ kind: 'vigilance', level, risks })
  }

  for (const r of rate ?? []) urgent.push({ kind: 'rate', day: r.day, name: r.colour.name, tone: r.colour.tone })

  urgent.push(...(watch ?? []))
  for (const r of reminders ?? []) rest.push({ kind: 'reminder', ...r })

  for (const name of offline) rest.push({ kind: 'offline', name })

  for (const id of config.batteries) {
    const v = numericState(entities[id])
    if (v !== null && v < config.batteryLow) {
      const name = String(entities[id]?.attributes.friendly_name ?? id).replace(/\s*Batterie$/i, '')
      rest.push({ kind: 'battery', name, percent: Math.round(v) })
    }
  }

  const rain = config.nextRain ? entities[config.nextRain]?.attributes['1_hour_forecast'] : undefined
  if (rain) {
    // Météo-France: "Temps sec" is dry, "Pas de valeur" is a slot it has no forecast for
    const wet = Object.entries(rain as Record<string, string>)
      .map(([k, v]) => [parseInt(k), v] as const)
      .sort((a, b) => a[0] - b[0])
      .find(([, v]) => !/sec|valeur/i.test(v))
    const exposed = (openings?.open ?? []).filter((o) => o.rain).map((o) => o.name)
    if (wet && exposed.length) urgent.push({ kind: 'rain-open', minutes: wet[0], names: exposed })
    else if (wet) rest.push({ kind: 'rain', minutes: wet[0], text: wet[1] })
  }

  for (const o of openings?.open ?? []) if (o.forgotten) urgent.push({ kind: 'left-open', name: o.name, minutes: o.minutes })

  const gate: Alert[] = gateOpenMinutes !== null && gateOpenMinutes >= gateAlertAfter ? [{ kind: 'gate-open', minutes: gateOpenMinutes }] : []
  return [...gate, ...urgent, ...rest]
}
