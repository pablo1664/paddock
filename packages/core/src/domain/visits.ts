import { UNKNOWN_STATES } from '../ha/types'

export interface Visit {
  /** Someone rang, or was only seen by the camera */
  kind: 'ring' | 'person'
  /** ms */
  at: number
}

/** Someone still in front of the door this long after ringing is the same visit. */
const SAME_VISIT = 10 * 60e3

/** Times found in the history of a doorbell or person sensor: [ms, state], oldest first. */
export function visitTimes(points: [number, string][]): number[] {
  const times = points.flatMap(([at, state], i) => {
    // a sensor that comes back, or stays on, is nobody new
    if (state === 'on') return i && ['on', ...UNKNOWN_STATES].includes(points[i - 1][1]) ? [] : [at]
    // an `event` entity: its state is the time of the last ring
    const ring = /^\d{4}-/.test(state) ? Date.parse(state) : NaN
    return Number.isNaN(ring) ? [] : [ring]
  })
  return [...new Set(times)]
}

/** The latest visit; a ring wins over the person seen around it. */
export function lastVisit(rings: number[], persons: number[]): Visit | null {
  const ring = Math.max(...rings, -Infinity)
  const person = Math.max(...persons, -Infinity)
  if (ring === -Infinity && person === -Infinity) return null
  return ring >= person - SAME_VISIT ? { kind: 'ring', at: ring } : { kind: 'person', at: person }
}
