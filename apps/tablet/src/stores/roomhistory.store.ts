import { create } from 'zustand'
import { config } from '../config'
import { ha } from '../ha'
import { history } from './history.store'

/** Temperature of the last 24 hours in the rooms with a `chart`: [time ms, value] per sensor. */
export const useRoomHistory = create<Record<string, [number, number][]>>()(() => ({}))

const DAY = 24 * 3600e3
const sensors = [...new Set((config.home.rooms ?? []).filter((r) => r.chart).map((r) => r.temperature))]

async function load() {
  try {
    useRoomHistory.setState(await history(sensors, Date.now() - DAY))
  } catch (error) {
    console.warn('[paddock] room history', error)
  }
}

if (sensors.length) {
  let started = false
  ha.onStatus((status) => {
    if (status !== 'live' || started) return
    started = true
    load()
    setInterval(load, 10 * 60e3)
  })
}
