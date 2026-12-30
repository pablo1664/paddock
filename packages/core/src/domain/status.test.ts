import { describe, expect, it } from 'vitest'
import type { HassEntity } from '../ha/types'
import { buildAlerts } from './alerts'
import { toGate } from './gate'
import { alarmPanelState, readOpenings, withGate, type Openings } from './status'

const now = Date.parse('2026-11-21T10:20:00Z')
const e = (state: string, attributes: Record<string, unknown> = {}, last_changed = '2026-11-21T10:00:00Z') =>
  ({ entity_id: 'x', state, attributes, last_changed, last_updated: last_changed }) as HassEntity
const window = { name: 'Office window', entity: 'binary_sensor.window', rain: true }
const door = { name: 'Front door', entity: 'binary_sensor.door', alertAfterMinutes: 15 }
const read = (states: Record<string, HassEntity>) => readOpenings([window, door], (id) => states[id], now)

describe('doors and windows', () => {
  it('lists what is open, and since when', () => {
    expect(read({ 'binary_sensor.window': e('on'), 'binary_sensor.door': e('off') })).toEqual({
      open: [{ name: 'Office window', minutes: 20, rain: true, forgotten: false }],
      silent: [],
    })
  })

  it('a sensor that is offline, unknown or missing is silent, never closed', () => {
    expect(read({ 'binary_sensor.window': e('unavailable') }).silent).toEqual(['Office window', 'Front door'])
    expect(read({ 'binary_sensor.window': e('unknown'), 'binary_sensor.door': e('off') }).silent).toEqual(['Office window'])
  })

  it('a door is forgotten only once its delay has passed', () => {
    const at = (time: string) => read({ 'binary_sensor.window': e('off'), 'binary_sensor.door': e('on', {}, time) }).open[0].forgotten
    expect(at('2026-11-21T10:05:00Z')).toBe(true)
    expect(at('2026-11-21T10:06:00Z')).toBe(false)
  })

  it('counts the gate: open or moving is not closed, offline is silent', () => {
    const none: Openings = { open: [], silent: [] }
    const gate = (state: string) => withGate(none, toGate('cover.gate', e(state)), 'Garage', now)
    expect(gate('closed')).toEqual(none)
    expect(gate('open').open).toEqual([{ name: 'Garage', minutes: 20, rain: false, forgotten: false }])
    expect(gate('closing').open).toHaveLength(1)
    expect(gate('unavailable').silent).toEqual(['Garage'])
  })
})

describe('alerts about doors and windows', () => {
  const alerts = (openings: Openings, forecast: Record<string, string>) =>
    buildAlerts({
      entities: { 'sensor.rain': e('unknown', { '1_hour_forecast': forecast }) },
      config: { batteries: [], batteryLow: 10, nextRain: 'sensor.rain' },
      offline: [],
      gateOpenMinutes: null,
      gateAlertAfter: 10,
      openings,
    })
  const both = read({ 'binary_sensor.window': e('on'), 'binary_sensor.door': e('on') })
  const dry = { '0 min': 'Temps sec', '5 min': 'Temps sec' }
  const wet = { '0 min': 'Temps sec', '5 min': 'Pluie faible' }

  it('says which windows to close when rain is coming, in place of the rain alert', () => {
    expect(alerts(both, wet)).toEqual([
      { kind: 'rain-open', minutes: 5, names: ['Office window'] },
      { kind: 'left-open', name: 'Front door', minutes: 20 },
    ])
  })

  it('an open window is no alert in dry weather, and rain alone stays a plain rain alert', () => {
    expect(alerts(both, dry)).toEqual([{ kind: 'left-open', name: 'Front door', minutes: 20 }])
    expect(alerts({ open: [], silent: [] }, wet)).toEqual([{ kind: 'rain', minutes: 5, text: 'Pluie faible' }])
  })

  it('a slot without a forecast is not rain, and does not hide the rain after it', () => {
    const unknown = { '0 min': 'Temps sec', '45 min': 'Pas de valeur', '55 min': 'Pas de valeur' }
    expect(alerts({ open: [], silent: [] }, unknown)).toEqual([])
    expect(alerts(both, unknown)).toEqual([{ kind: 'left-open', name: 'Front door', minutes: 20 }])
    expect(alerts({ open: [], silent: [] }, { '0 min': 'Pas de valeur', '5 min': 'Pluie forte' })).toEqual([{ kind: 'rain', minutes: 5, text: 'Pluie forte' }])
  })
})

describe('alarm panel', () => {
  it('reads the usual modes, any other armed mode as armed, and says when it does not answer', () => {
    expect(['disarmed', 'armed_away', 'armed_vacation', 'armed_night', 'triggered', 'unavailable'].map((s) => alarmPanelState(e(s)))).toEqual([
      'disarmed', 'armed', 'armed', 'night', 'triggered', 'offline',
    ])
    expect(alarmPanelState(undefined)).toBe('offline')
  })
})
