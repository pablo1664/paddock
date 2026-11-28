import type { TempoConfig } from '../config/schema'
import { numericState, type HassEntities } from '../ha/types'

/** Colour of a day on the French "Tempo" electricity rate (blue: cheap, white: dearer, red: dearest). */
export type TempoColor = 'blue' | 'white' | 'red'

const NAMES: Record<string, TempoColor> = { bleu: 'blue', blue: 'blue', blanc: 'white', white: 'white', rouge: 'red', red: 'red' }

/**
 * The colour from a sensor state: French or English names, any case ("Bleu", "BLUE", "red").
 * Anything else (inconnu, unknown, unavailable — tomorrow is only known once RTE publishes it, around 11:00) is null.
 */
export function tempoColor(state: string | undefined): TempoColor | null {
  return (state && NAMES[state.trim().toLowerCase()]) || null
}

export interface TempoDays {
  today: TempoColor | null
  tomorrow: TempoColor | null
  /** Days of each colour left in the season, when the sensors are configured. */
  remaining: Partial<Record<TempoColor, number>>
}

export function tempoDays(entities: HassEntities, cfg: TempoConfig): TempoDays {
  const remaining: Partial<Record<TempoColor, number>> = {}
  for (const color of ['blue', 'white', 'red'] as const) {
    const n = numericState(entities[cfg.remaining?.[color] ?? ''])
    if (n !== null) remaining[color] = Math.round(n)
  }
  return {
    today: tempoColor(entities[cfg.today]?.state),
    tomorrow: cfg.tomorrow ? tempoColor(entities[cfg.tomorrow]?.state) : null,
    remaining,
  }
}
