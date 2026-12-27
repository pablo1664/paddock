import { useShallow } from 'zustand/react/shallow'
import { readOpenings, withGate, type Openings } from '@paddock/core'
import { config } from '../config'
import { useMinute } from './clock.store'
import { useGate } from './gate.store'
import { useHass } from './hass.store'

const OPENINGS = config.home.status?.openings ?? []

/** Doors and windows of `home.status`, without the gate (it has its own alert). */
export function useOpenings(): Openings {
  const found = useHass(useShallow((s) => OPENINGS.map((o) => s.entities[o.entity])))
  const now = useMinute() * 60000
  return readOpenings(OPENINGS, (id) => found[OPENINGS.findIndex((o) => o.entity === id)], now)
}

/** The same, with the gate. */
export function useAllOpenings(): Openings {
  const openings = useOpenings()
  const now = useMinute() * 60000
  return withGate(openings, useGate(), config.home.gate?.name ?? '', now)
}
