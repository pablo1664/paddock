import { describe, expect, it } from 'vitest'
import type { HassEntity } from '../ha/types'
import { toTide } from './tide'

const now = new Date('2026-11-25T12:00:00Z')
const sensor = (state: string, attributes: Record<string, unknown> = {}) =>
  ({ entity_id: 'sensor.tide', state, attributes: { finished_time: '2026-11-25T14:30:00+00:00', finished_height: '1.34', coefficient: '67', ...attributes } }) as unknown as HassEntity

describe('next tide', () => {
  it('a falling sea goes to low tide, a rising one to high tide', () => {
    expect(toTide(sensor('falling'), now)).toEqual({ kind: 'low', at: new Date('2026-11-25T14:30:00Z'), height: 1.34, coefficient: 67 })
    expect(toTide(sensor('rising'), now)?.kind).toBe('high')
  })

  it('goes without a height or a coefficient', () => {
    expect(toTide(sensor('rising', { finished_height: undefined, coefficient: null }), now)).toMatchObject({ height: null, coefficient: null })
  })

  it('says nothing when the sensor does not know, or has stopped being updated', () => {
    expect(toTide(undefined, now)).toBeNull()
    expect(toTide(sensor('unavailable'), now)).toBeNull()
    expect(toTide(sensor('rising', { finished_time: undefined }), now)).toBeNull()
    expect(toTide(sensor('falling'), new Date('2026-11-25T14:40:00Z'))).not.toBeNull()
    expect(toTide(sensor('falling'), new Date('2026-11-25T14:46:00Z'))).toBeNull()
  })
})
