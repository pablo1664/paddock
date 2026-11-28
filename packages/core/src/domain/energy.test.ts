import { describe, expect, it } from 'vitest'
import { lastDay } from './energy'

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
