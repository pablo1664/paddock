import { describe, expect, it } from 'vitest'
import { batteryLevel, lastDay } from './energy'

describe('energy', () => {
  it('draws the battery against its capacity when it has one', () => {
    expect(batteryLevel(5, { batteryCapacityKwh: 10 })).toBe(50)
    expect(batteryLevel(14, { batteryCapacityKwh: 10 })).toBe(100)
  })

  it('draws a battery without capacity against 100 kWh, or the scale of paddock.yaml', () => {
    expect(batteryLevel(25, {})).toBe(25)
    expect(batteryLevel(25, { batteryScaleKwh: 50 })).toBe(50)
    expect(batteryLevel(-3, {})).toBe(0)
  })
})

describe('gas', () => {
  it('shows the newest day with gas used, since the meter reports late', () => {
    const points = [
      { start: Date.parse('2026-11-24T00:00:00'), change: 31.2 },
      { start: Date.parse('2026-11-25T00:00:00'), change: 28.4 },
      { start: Date.parse('2026-11-26T00:00:00'), change: 0 },
      { start: Date.parse('2026-11-27T00:00:00'), change: null },
    ]
    expect(lastDay(points)).toEqual({ kwh: 28.4, start: Date.parse('2026-11-25T00:00:00') })
  })

  it('knows nothing without data', () => {
    expect(lastDay(undefined)).toBeNull()
    expect(lastDay([{ start: '2026-11-25T00:00:00Z', change: 0 }])).toBeNull()
  })
})
