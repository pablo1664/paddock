import { describe, expect, it } from 'vitest'
import type { HassEntity } from '../ha/types'
import { buildAlerts } from './alerts'

const warning = (state: string, attributes: Record<string, unknown> = {}) =>
  buildAlerts({
    entities: { 'sensor.warning': { entity_id: 'sensor.warning', state, attributes, last_changed: '', last_updated: '' } as HassEntity },
    config: { batteries: [], batteryLow: 10, vigilance: 'sensor.warning' },
    offline: [],
    gateOpenMinutes: null,
    gateAlertAfter: 10,
  })

describe('weather warning', () => {
  it('reads an English state with French risks', () => {
    const risks = { options: ['green', 'yellow', 'orange', 'red'], 'Vent violent': 'Orange', Orages: 'Jaune', 'Neige-verglas': 'Vert', friendly_name: 'Orange' }
    expect(warning('orange', risks)).toEqual([{ kind: 'vigilance', level: 'orange', risks: ['vent violent'] }])
  })

  it('reads every level in both languages', () => {
    for (const [state, level] of [['yellow', 'yellow'], ['Jaune', 'yellow'], ['Orange', 'orange'], ['red', 'red'], ['Rouge', 'red']])
      expect(warning(state)).toEqual([{ kind: 'vigilance', level, risks: [] }])
  })

  it('says nothing when all is green or the sensor does not answer', () => {
    for (const state of ['green', 'Vert', 'unknown', 'unavailable']) expect(warning(state)).toEqual([])
  })
})

describe('order of the alerts', () => {
  it('puts equipment before what is offline, and tells reminders', () => {
    const alerts = buildAlerts({
      entities: {},
      config: { batteries: [], batteryLow: 10 },
      offline: ['Lamp'],
      gateOpenMinutes: null,
      gateAlertAfter: 10,
      watch: [{ kind: 'watch', name: 'Boiler' }],
      reminders: [{ title: 'Recycling', calendar: 'Bins' }],
    })
    expect(alerts).toEqual([
      { kind: 'watch', name: 'Boiler' },
      { kind: 'reminder', title: 'Recycling', calendar: 'Bins' },
      { kind: 'offline', name: 'Lamp' },
    ])
  })
})
