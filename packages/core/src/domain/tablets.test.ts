import { describe, expect, it } from 'vitest'
import type { PaddockConfig } from '../config/schema'
import { configForTablet } from './tablets'

const action = (entity: string, home?: boolean) => ({ entity, name: entity, icon: 'bolt', home })
const base = {
  sidebar: { weather: 'weather.home', indoor: [{ label: 'House', icon: 'home', tone: 'accent', temperature: 'sensor.house' }] },
  heating: { zones: [], actions: [action('script.upstairs', true), action('input_boolean.airing'), action('input_boolean.boost', true)] },
  tablets: {
    office: {
      indoor: [{ label: 'Office', icon: 'desk', tone: 'blue', temperature: 'sensor.office' }],
      homeActions: ['input_boolean.boost', 'input_boolean.airing'],
    },
  },
} as unknown as PaddockConfig

describe('configForTablet', () => {
  it('keeps the common settings for a tablet without a name or unknown', () => {
    expect(configForTablet(base, null)).toBe(base)
    expect(configForTablet(base, 'kitchen')).toBe(base)
  })

  it("shows the tablet's own rooms and Home buttons, in its order", () => {
    const own = configForTablet(base, 'office')
    expect(own.sidebar.indoor.map((r) => r.label)).toEqual(['Office'])
    expect(own.sidebar.weather).toBe('weather.home')
    expect(own.heating!.actions.filter((a) => a.home).map((a) => a.entity)).toEqual(['input_boolean.boost', 'input_boolean.airing'])
    expect(own.heating!.actions).toHaveLength(3)
    expect(base.heating!.actions[0].home).toBe(true)
  })

  it('keeps only the buttons of `home.actions` that the tablet names', () => {
    const home = { alerts: { batteries: [], batteryLow: 10 }, actions: [action('light.terrace'), action('switch.ceiling')] }
    const wanted = (homeActions: string[]) => configForTablet({ ...base, home, tablets: { hall: { homeActions } } }, 'hall').home.actions!.map((a) => a.entity)
    expect(wanted(['switch.ceiling', 'light.terrace'])).toEqual(['switch.ceiling', 'light.terrace'])
    expect(wanted(['input_boolean.boost'])).toEqual([])
  })
})
