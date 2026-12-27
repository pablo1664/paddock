import type { OpeningConfig } from '../config/schema'
import { isAvailable, type HassEntity } from '../ha/types'
import { minutesOpen, type Gate } from './gate'

/** Doors and windows of the home, at a glance. */
export interface Openings {
  open: OpenOpening[]
  /** Names of the sensors that do not answer: nobody can say that everything is closed. */
  silent: string[]
}

export interface OpenOpening {
  name: string
  minutes: number
  /** Rain can come in. */
  rain: boolean
  /** Open for longer than its `alertAfterMinutes`. */
  forgotten: boolean
}

export function readOpenings(configs: OpeningConfig[], find: (entity: string) => HassEntity | undefined, now: number): Openings {
  const open: OpenOpening[] = []
  const silent: string[] = []
  for (const cfg of configs) {
    const e = find(cfg.entity)
    if (!e || !isAvailable(e) || !['on', 'off'].includes(e.state)) silent.push(cfg.name)
    else if (e.state === 'on') {
      const minutes = Math.max(0, Math.floor((now - Date.parse(e.last_changed)) / 60000))
      open.push({ name: cfg.name, minutes, rain: cfg.rain ?? false, forgotten: cfg.alertAfterMinutes !== undefined && minutes >= cfg.alertAfterMinutes })
    }
  }
  return { open, silent }
}

/** The gate counts as a door of the home; it has its own alert, so it is never "forgotten" here. */
export function withGate(openings: Openings, gate: Gate | null, name: string, now: number): Openings {
  if (!gate) return openings
  if (!gate.available) return { ...openings, silent: [...openings.silent, name] }
  if (gate.state === 'closed') return openings
  return { ...openings, open: [...openings.open, { name, minutes: minutesOpen(gate, now), rain: false, forgotten: false }] }
}

export type AlarmPanelState = 'disarmed' | 'armed' | 'home' | 'night' | 'arming' | 'pending' | 'triggered' | 'offline'

const ALARM: Record<string, AlarmPanelState> = {
  disarmed: 'disarmed',
  armed_home: 'home',
  armed_night: 'night',
  arming: 'arming',
  pending: 'pending',
  triggered: 'triggered',
}

/** State of an `alarm_control_panel`; the other armed modes (away, vacation, custom…) read "armed". */
export function alarmPanelState(e: HassEntity | undefined): AlarmPanelState {
  if (!e || !isAvailable(e)) return 'offline'
  return ALARM[e.state] ?? (e.state.startsWith('armed') ? 'armed' : 'offline')
}
