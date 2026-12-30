import { describe, expect, it } from 'vitest'
import type { HassEntity } from '../ha/types'
import { bulkCovers, closingTime, coverGroups, type Cover } from './covers'

describe('covers', () => {
  const covers = [
    { id: 'shutter', group: 'Bedroom' },
    { id: 'skylight', group: 'Bedroom', window: true },
    { id: 'living', group: 'Living room' },
  ]

  it('never moves a window that opens with the bulk commands', () => {
    expect(bulkCovers(covers).map((c) => c.id)).toEqual(['shutter', 'living'])
  })

  it('keeps the window in its group, for its own tile', () => {
    expect(coverGroups(covers)[0].covers.map((c) => c.id)).toEqual(['shutter', 'skylight'])
  })

  it('says when the open covers close today, not for tomorrow, nor once they are closed', () => {
    const now = new Date(2026, 10, 21, 14, 0).getTime()
    const cover = (position: number) => ({ id: 'c', position, available: true, moving: null }) as Cover
    const at = (d: Date) => ({ state: d.toISOString(), attributes: {} }) as HassEntity
    const dusk = new Date(2026, 10, 21, 18, 11)
    expect(closingTime([cover(0), cover(100)], at(dusk), now)).toBe(dusk.getTime())
    expect(closingTime([cover(0)], at(dusk), now)).toBeNull()
    expect(closingTime([cover(100)], at(new Date(2026, 10, 22, 18, 10)), now)).toBeNull()
    expect(closingTime([cover(100)], at(new Date(2026, 10, 21, 13, 0)), now)).toBeNull()
    expect(closingTime([cover(100)], undefined, now)).toBeNull()
  })
})
