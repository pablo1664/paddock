import { UNKNOWN_STATES, type HassEntity } from '../ha/types'

export interface Tide {
  /** The next slack water: high or low */
  kind: 'high' | 'low'
  at: Date
  /** Metres */
  height: number | null
  coefficient: number | null
}

/** The sensor is refreshed every few minutes: past its hour by more than this, it is no longer updated. */
const STALE = 15 * 60e3

const number = (value: unknown) => (value == null || value === '' || !Number.isFinite(Number(value)) ? null : Number(value))

/** Next tide from the "current tide" sensor of the Marées France integration: rising or falling, and until when. */
export function toTide(entity: HassEntity | undefined, now: Date): Tide | null {
  if (!entity || UNKNOWN_STATES.includes(entity.state)) return null
  const kind = entity.state === 'rising' ? 'high' : entity.state === 'falling' ? 'low' : null
  const at = Date.parse(entity.attributes.finished_time ?? '')
  if (!kind || Number.isNaN(at) || now.getTime() - at > STALE) return null
  return { kind, at: new Date(at), height: number(entity.attributes.finished_height), coefficient: number(entity.attributes.coefficient) }
}
