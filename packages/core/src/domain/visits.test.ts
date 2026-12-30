import { describe, expect, it } from 'vitest'
import { lastVisit, visitTimes } from './visits'

const at = (hour: number, minute = 0) => new Date(2026, 10, 25, hour, minute).getTime()

describe('visits at the door', () => {
  it('a binary sensor: each time it turns on', () => {
    expect(visitTimes([[at(8), 'off'], [at(9), 'on'], [at(9, 1), 'off'], [at(10), 'on']])).toEqual([at(9), at(10)])
  })

  it('a sensor coming back while on is nobody new', () => {
    expect(visitTimes([[at(8), 'unavailable'], [at(9), 'on'], [at(9, 1), 'on']])).toEqual([])
  })

  it('an event entity: its state is the time of the ring', () => {
    const ring = new Date(at(9)).toISOString()
    expect(visitTimes([[at(9), ring], [at(10), 'unavailable'], [at(11), ring]])).toEqual([at(9)])
  })

  it('keeps the latest, and a ring rather than the person who rang', () => {
    expect(lastVisit([at(9)], [at(12)])).toEqual({ kind: 'person', at: at(12) })
    expect(lastVisit([at(12)], [at(9)])).toEqual({ kind: 'ring', at: at(12) })
    expect(lastVisit([at(12)], [at(12, 2)])).toEqual({ kind: 'ring', at: at(12) })
    expect(lastVisit([], [])).toBeNull()
  })
})
