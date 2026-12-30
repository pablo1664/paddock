import { describe, expect, it } from 'vitest'
import type { WatchConfig } from '../config/schema'
import type { HassEntity } from '../ha/types'
import { watchAlerts } from './watch'

const now = Date.parse('2026-11-21T10:20:00Z')
const run = (cfg: Partial<WatchConfig>, state?: string, unit?: string, last_changed = '2026-11-21T10:10:00Z') =>
  watchAlerts(
    [{ name: 'Boiler', entity: 'sensor.x', ...cfg }],
    state === undefined ? {} : { 'sensor.x': { entity_id: 'sensor.x', state, attributes: { unit_of_measurement: unit }, last_changed, last_updated: last_changed } as HassEntity },
    now,
  )

describe('watched equipment', () => {
  it('without a condition, alerts when the entity is on', () => {
    expect(run({}, 'on')).toEqual([{ kind: 'watch', name: 'Boiler' }])
    expect(run({}, 'off')).toEqual([])
  })

  it('alerts on a given state, or on anything but the normal one', () => {
    expect(run({ state: 'off' }, 'off')).toHaveLength(1)
    expect(run({ state: 'off' }, 'on')).toEqual([])
    expect(run({ notState: 'OK' }, 'OK')).toEqual([])
    expect(run({ notState: 'OK' }, 'No pellets')).toEqual([{ kind: 'watch', name: 'Boiler', state: 'No pellets' }])
  })

  it('alerts strictly under or over a number, and gives the value', () => {
    expect(run({ below: 1.1 }, '1.0', 'bar')).toEqual([{ kind: 'watch', name: 'Boiler', value: 1, unit: 'bar' }])
    expect(run({ below: 1.1 }, '1.1', 'bar')).toEqual([])
    expect(run({ above: 30 }, '31')).toHaveLength(1)
    expect(run({ above: 30 }, '30')).toEqual([])
    expect(run({ below: 5 }, 'text')).toEqual([])
  })

  it('one condition met is enough', () => {
    expect(run({ below: 1, above: 2 }, '2.5')).toHaveLength(1)
    expect(run({ below: 1, above: 2 }, '1.5')).toEqual([])
  })

  it('keeps the detail and the icon of the settings', () => {
    expect(run({ below: 2, detail: 'add water', icon: 'water_drop' }, '1', 'bar')).toEqual([{ kind: 'watch', name: 'Boiler', icon: 'water_drop', detail: 'add water' }])
  })

  it('waits for the delay of a state, never of a number', () => {
    expect(run({ afterMinutes: 10 }, 'on')).toHaveLength(1)
    expect(run({ afterMinutes: 11 }, 'on')).toEqual([])
    expect(run({ below: 2, afterMinutes: 60 }, '1')).toHaveLength(1)
  })

  it('an entity that is missing or does not answer is no alert', () => {
    expect(run({ notState: 'OK' })).toEqual([])
    for (const state of ['unknown', 'unavailable']) expect(run({ notState: 'OK' }, state)).toEqual([])
  })
})
