import type { HomeRoomConfig, RoomDeviceConfig } from '../config/schema'
import { isAvailable, numericState, type HassEntity } from '../ha/types'

/** What a heater or an air conditioner is doing now. `running`: on, but neither heating nor cooling (drying, only blowing). */
export type RoomActivity = 'heating' | 'cooling' | 'running' | 'idle'

/** A device of the room that is doing something. */
export interface RoomDevice {
  name: string
  icon?: string
  activity: Exclude<RoomActivity, 'idle'>
}

/** One room of the Home page: read only. */
export interface HomeRoom {
  current: number | null
  humidity: number | null
  /** The devices at work; several with the same name (the radiators of a large room) count as one. */
  active: RoomDevice[]
  /** Temperature aimed for, only while something heats or cools. */
  target: number | null
  windowOpen: boolean
  /** Minutes left of the boost under way; null without one. */
  boostMinutes: number | null
  /** None of the room's devices answers. */
  offline: boolean
}

const BY_ACTION: Record<string, RoomActivity> = {
  heating: 'heating',
  preheating: 'heating',
  cooling: 'cooling',
  drying: 'running',
  fan: 'running',
  defrosting: 'running',
  idle: 'idle',
  off: 'idle',
}
const BY_MODE: Record<string, RoomActivity> = { off: 'idle', heat: 'heating', cool: 'cooling' }

/**
 * The entity named in `active` decides first (a valve that never says it heats), then what the thermostat reports
 * (`hvac_action`), then its mode: an air conditioner that only gives its mode is at work as long as it is on.
 */
export function roomActivity(cfg: RoomDeviceConfig, climate: HassEntity | undefined, active?: HassEntity): RoomActivity {
  if (!climate || !isAvailable(climate)) return 'idle'
  if (cfg.active) return isAvailable(active) && active!.state === (cfg.activeState ?? 'on') ? (climate.state === 'cool' ? 'cooling' : 'heating') : 'idle'
  if (climate.state === 'off') return 'idle'
  const action = climate.attributes.hvac_action
  if (typeof action === 'string') return BY_ACTION[action] ?? 'running'
  return BY_MODE[climate.state] ?? 'running'
}

/** Entities a room reads, in the order `toHomeRoom` expects from `find`. */
export const roomEntities = (cfg: HomeRoomConfig): string[] =>
  [cfg.temperature, cfg.humidity, cfg.target, cfg.boost, ...(cfg.windows ?? []), ...cfg.devices.flatMap((d) => [d.entity, d.active])].filter((id): id is string => !!id)

/** A running timer gives the time it ends. The last minute reads 1, never 0. */
function minutesLeft(timer: HassEntity | undefined, now: number): number | null {
  if (timer?.state !== 'active') return null
  const left = Date.parse(timer.attributes.finishes_at) - now
  return left > 0 ? Math.max(1, Math.floor(left / 60000)) : null
}

export function toHomeRoom(cfg: HomeRoomConfig, find: (entity: string) => HassEntity | undefined, now = 0): HomeRoom {
  const active: RoomDevice[] = []
  for (const d of cfg.devices) {
    const activity = roomActivity(d, find(d.entity), d.active ? find(d.active) : undefined)
    if (activity === 'idle' || active.some((a) => a.name === d.name && a.activity === activity)) continue
    active.push({ name: d.name, icon: d.icon, activity })
  }
  const aims = active.some((a) => a.activity !== 'running')
  return {
    current: numericState(find(cfg.temperature)),
    humidity: cfg.humidity ? numericState(find(cfg.humidity)) : null,
    active,
    target: aims && cfg.target ? numericState(find(cfg.target)) : null,
    windowOpen: (cfg.windows ?? []).some((w) => find(w)?.state === 'on'),
    boostMinutes: cfg.boost ? minutesLeft(find(cfg.boost), now) : null,
    offline: cfg.devices.length > 0 && cfg.devices.every((d) => !isAvailable(find(d.entity))),
  }
}
