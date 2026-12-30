import { describe, expect, it } from 'vitest'
import { todayForecast, type Forecast } from './weather'

const day = (date: number, hour = 0): Forecast => ({ datetime: new Date(2026, 10, date, hour).toISOString(), condition: 'rainy', temperature: date, templow: date - 5, precipitation: 2 })

describe('forecast of the day', () => {
  it('is the one dated today, whatever its hour', () => {
    expect(todayForecast([day(24), day(25, 12), day(26)], new Date(2026, 10, 25, 8))?.temperature).toBe(25)
    expect(todayForecast([day(25), day(26)], new Date(2026, 10, 25, 23, 59))?.temperature).toBe(25)
  })

  it('is never the one of another day', () => {
    expect(todayForecast([day(24)], new Date(2026, 10, 25, 0, 5))).toBeUndefined()
    expect(todayForecast([], new Date(2026, 10, 25))).toBeUndefined()
  })
})
