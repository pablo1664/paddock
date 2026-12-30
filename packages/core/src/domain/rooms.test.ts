import { describe, expect, it } from 'vitest'
import type { HassEntity } from '../ha/types'
import type { HomeRoomConfig } from '../config/schema'
import type { Cover } from './covers'
import { absoluteHumidity, roomActivity, roomEntities, roomNotes, shouldAir, toHomeRoom } from './rooms'

const entity = (entity_id: string, state: string, attributes: Record<string, unknown> = {}) =>
  ({ entity_id, state, attributes, last_changed: '', last_updated: '' }) as HassEntity
const home = (...list: HassEntity[]) => (id: string) => list.find((e) => e.entity_id === id)

const living: HomeRoomConfig = {
  name: 'Living room',
  icon: 'weekend',
  temperature: 'sensor.living_room_temperature',
  target: 'sensor.living_room_target',
  windows: ['binary_sensor.window'],
  devices: [
    { name: 'Stove', entity: 'climate.stove' },
    { name: 'Air con', entity: 'climate.air_con' },
    { name: 'Radiators', entity: 'climate.radiator_1' },
    { name: 'Radiators', entity: 'climate.radiator_2' },
  ],
}
const base = [entity('sensor.living_room_temperature', '19.5'), entity('sensor.living_room_target', '22.5'), entity('binary_sensor.window', 'off')]

describe('home rooms', () => {
  it("shows one temperature per room, the room's own sensor, whatever the devices measure", () => {
    const room = toHomeRoom(living, home(...base, entity('climate.air_con', 'heat', { current_temperature: 26.5, temperature: 25 })))
    expect(room.current).toBe(19.5)
  })

  it('names every device at work, with the target of the room', () => {
    const room = toHomeRoom(living, home(...base, entity('climate.stove', 'heat', { hvac_action: 'heating', temperature: 26 }), entity('climate.air_con', 'heat')))
    expect(room.active.map((d) => [d.name, d.activity])).toEqual([
      ['Stove', 'heating'],
      ['Air con', 'heating'],
    ])
    expect(room.target).toBe(22.5)
  })

  it('counts several radiators of a room as one', () => {
    const heating = { hvac_action: 'heating' }
    const room = toHomeRoom(living, home(...base, entity('climate.radiator_1', 'heat', heating), entity('climate.radiator_2', 'heat', heating)))
    expect(room.active).toHaveLength(1)
  })

  it('hides the target when nothing heats or cools (it may only be the frost protection)', () => {
    const idle = toHomeRoom(living, home(...base, entity('climate.stove', 'heat', { hvac_action: 'idle' }), entity('climate.air_con', 'off')))
    expect(idle.active).toEqual([])
    expect(idle.target).toBeNull()
    expect(toHomeRoom(living, home(...base, entity('climate.air_con', 'fan_only'))).target).toBeNull()
  })

  it('tells cooling and drying from heating', () => {
    const cfg = { name: 'Air con', entity: 'climate.air_con' }
    expect(roomActivity(cfg, entity('climate.air_con', 'cool'))).toBe('cooling')
    expect(roomActivity(cfg, entity('climate.air_con', 'dry'))).toBe('running')
    expect(roomActivity(cfg, entity('climate.air_con', 'heat_cool', { hvac_action: 'cooling' }))).toBe('cooling')
  })

  it('believes the entity named in `active` rather than a valve that always says off', () => {
    const cfg = { name: 'Radiator', entity: 'climate.valve', active: 'sensor.source', activeState: 'boiler' }
    const valve = entity('climate.valve', 'off')
    expect(roomActivity(cfg, valve, entity('sensor.source', 'boiler'))).toBe('heating')
    expect(roomActivity(cfg, valve, entity('sensor.source', 'none'))).toBe('idle')
    expect(roomActivity(cfg, valve, undefined)).toBe('idle')
    expect(roomActivity({ ...cfg, activeState: undefined }, valve, entity('sensor.source', 'on'))).toBe('heating')
  })

  it('says a window is open, and that a room is offline only when no device answers', () => {
    const open = [base[0], base[1], entity('binary_sensor.window', 'on')]
    expect(toHomeRoom(living, home(...open)).windowOpen).toBe(true)
    expect(toHomeRoom(living, home(...base)).offline).toBe(true)
    expect(toHomeRoom(living, home(...base, entity('climate.stove', 'unavailable'), entity('climate.air_con', 'off'))).offline).toBe(false)
    expect(toHomeRoom({ ...living, devices: [] }, home(...base)).offline).toBe(false)
  })

  it('tells the minutes left of a boost, only while its timer runs', () => {
    const now = Date.parse('2026-11-21T10:00:00Z')
    const left = (state: string, attributes = {}) => toHomeRoom({ ...living, boost: 'timer.boost' }, home(...base, entity('timer.boost', state, attributes)), now).boostMinutes
    expect(left('active', { finishes_at: '2026-11-21T10:42:30+00:00' })).toBe(42)
    expect(left('active', { finishes_at: '2026-11-21T10:00:20+00:00' })).toBe(1)
    expect(left('active', { finishes_at: '2026-11-21T09:59:00+00:00' })).toBeNull()
    expect(left('active')).toBeNull()
    expect(left('idle', { finishes_at: '2026-11-21T10:42:30+00:00' })).toBeNull()
    expect(left('unavailable')).toBeNull()
    expect(toHomeRoom(living, home(...base), now).boostMinutes).toBeNull()
    expect(roomEntities({ ...living, boost: 'timer.boost' })).toContain('timer.boost')
  })

  it('reads every entity it needs, and no empty one', () => {
    expect(roomEntities(living)).toEqual([
      'sensor.living_room_temperature', 'sensor.living_room_target', 'binary_sensor.window',
      'climate.stove', 'climate.air_con', 'climate.radiator_1', 'climate.radiator_2',
    ])
  })
})

describe('details of a room', () => {
  const now = Date.parse('2026-11-21T17:00:00Z')
  const next = { entity: 'sensor.plan', time: 'next_change', target: 'next_target' }
  const plan = (attributes: Record<string, unknown>) => toHomeRoom({ ...living, next }, home(...base, entity('sensor.plan', '22.5', attributes)), now).next

  it('reads the next change of temperature, and nothing when there is none, or a stale one', () => {
    expect(plan({ next_change: '2026-11-21T19:00:00+01:00', next_target: 16 })).toEqual({ at: Date.parse('2026-11-21T18:00:00Z'), target: 16 })
    expect(plan({ next_change: '2026-11-21T19:00:00+01:00', next_target: '16.5' })?.target).toBe(16.5)
    expect(plan({ next_change: null, next_target: null })).toBeNull()
    expect(plan({ next_change: '2026-11-21T19:00:00+01:00', next_target: null })).toBeNull()
    expect(plan({ next_change: '2026-11-21T17:00:00+01:00', next_target: 16 })).toBeNull()
    expect(toHomeRoom(living, home(...base), now).next).toBeNull()
    expect(roomEntities({ ...living, next })).toContain('sensor.plan')
  })

  it('advises airing a damp room only when the air outside holds clearly less water', () => {
    expect(absoluteHumidity(20, 50)).toBeCloseTo(8.6, 1)
    expect(shouldAir(65, { temperature: 19.8, humidity: 68 }, { temperature: 12.5, humidity: 81 })).toBe(true)
    // as damp in %, but warm rain: opening would bring water in
    expect(shouldAir(65, { temperature: 19.8, humidity: 68 }, { temperature: 18, humidity: 95 })).toBe(false)
    expect(shouldAir(65, { temperature: 20, humidity: 58 }, { temperature: 5, humidity: 60 })).toBe(false)
    expect(shouldAir(undefined, { temperature: 20, humidity: 80 }, { temperature: 5, humidity: 60 })).toBe(false)
    expect(shouldAir(65, { temperature: 20, humidity: 80 }, { temperature: null, humidity: 60 })).toBe(false)
  })

  const cover = (position: number, available = true) => ({ id: 'c', entity: 'cover.c', name: 'C', group: 'G', position, available, moving: null }) as Cover
  const quiet = { boostMinutes: null, windowOpen: false, next: null }
  const at = { at: now + 3600e3, target: 16 }
  const kinds = (...a: Parameters<typeof roomNotes>) => roomNotes(...a).map((n) => n.kind)

  it('keeps the two notes that matter most, the next change first', () => {
    const closed = { open: [], silent: [] }
    const open = { open: [{ name: 'Roof window', minutes: 3, rain: true, forgotten: false }], silent: [] }
    expect(kinds({ ...quiet, next: at }, { openings: closed, covers: [cover(100)] })).toEqual(['next', 'covers'])
    expect(kinds(quiet, { openings: closed, covers: [cover(100)] })).toEqual(['covers', 'closed'])
    expect(kinds({ ...quiet, next: at }, { openings: open, covers: [cover(100)] })).toEqual(['next', 'open'])
    expect(kinds({ ...quiet, next: at }, { openings: closed, covers: [cover(0)], air: true })).toEqual(['next', 'air'])
    expect(kinds({ ...quiet, next: at, boostMinutes: 42 }, { openings: open, covers: [] })).toEqual(['boost', 'open'])
  })

  it('does not advise airing with a window open, nor say closed when a sensor is silent', () => {
    const open = { open: [{ name: 'Roof window', minutes: 3, rain: true, forgotten: false }], silent: [] }
    expect(kinds(quiet, { openings: open, covers: [], air: true })).toEqual(['open'])
    expect(kinds({ ...quiet, windowOpen: true }, { covers: [], air: true })).toEqual(['window'])
    expect(roomNotes(quiet, { openings: { open: [], silent: ['Door'] }, covers: [] })).toEqual([{ kind: 'silent', names: ['Door'] }])
    expect(roomNotes(quiet, { covers: [] })).toEqual([])
  })

  it('counts the covers that are open, and those that do not answer apart', () => {
    expect(roomNotes(quiet, { covers: [cover(100), cover(0), cover(50, false)] })).toEqual([{ kind: 'covers', open: 1, total: 2 }])
    expect(roomNotes(quiet, { covers: [cover(50, false)] })).toEqual([])
  })
})
