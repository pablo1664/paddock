import { describe, expect, it } from 'vitest'
import { buildAlerts } from './alerts'
import { tempoColor, tempoDays } from './tempo'
import type { HassEntities, HassEntity } from '../ha/types'

const entity = (entity_id: string, state: string) => ({ entity_id, state, attributes: {}, last_changed: '', last_updated: '' }) as HassEntity
const entities = (...list: HassEntity[]): HassEntities => Object.fromEntries(list.map((e) => [e.entity_id, e]))

describe('tempo', () => {
  it('reads French and English colour names, in any case', () => {
    expect(tempoColor('Bleu')).toBe('blue')
    expect(tempoColor('WHITE')).toBe('white')
    expect(tempoColor('rouge')).toBe('red')
  })

  it('does not know an unpublished or unavailable day', () => {
    for (const state of ['inconnu', 'unknown', 'unavailable', '', undefined]) expect(tempoColor(state)).toBeNull()
  })

  it('gives today, tomorrow and the days left', () => {
    const cfg = { today: 'sensor.tempo_today', tomorrow: 'sensor.tempo_tomorrow', remaining: { red: 'sensor.tempo_red_left', white: 'sensor.tempo_white_left' } }
    const days = tempoDays(
      entities(entity('sensor.tempo_today', 'Blanc'), entity('sensor.tempo_tomorrow', 'inconnu'), entity('sensor.tempo_red_left', '18'), entity('sensor.tempo_white_left', 'unavailable')),
      cfg,
    )
    expect(days).toEqual({ today: 'white', tomorrow: null, remaining: { red: 18 } })
  })
})

describe('tempo alerts', () => {
  const base = { entities: {}, config: { batteries: [], batteryLow: 20 }, offline: [], gateOpenMinutes: null, gateAlertAfter: 10 }

  it('warns of a red day, and of a white or red day tomorrow', () => {
    expect(buildAlerts({ ...base, tempo: { today: 'red', tomorrow: 'white' } })).toEqual([
      { kind: 'tempo', day: 'today', color: 'red' },
      { kind: 'tempo', day: 'tomorrow', color: 'white' },
    ])
  })

  it('stays quiet on blue days and while tomorrow is not known', () => {
    expect(buildAlerts({ ...base, tempo: { today: 'blue', tomorrow: null } })).toEqual([])
    expect(buildAlerts({ ...base, tempo: { today: 'white', tomorrow: 'blue' } })).toEqual([])
  })
})
