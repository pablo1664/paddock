import { create } from 'zustand'
import { doorbellMark, lastVisit, visitTimes, type Visit } from '@paddock/core'
import { config } from '../config'
import { ha } from '../ha'

/** Last visit at the doorbell; undefined until the history has answered, null when nobody came these last days. */
export const useLastVisit = create<{ visit: Visit | null | undefined }>()(() => ({ visit: undefined }))

/** Less than a week: the day of the week is enough to name the day. */
const DAYS = 6

const doorbell = config.home.status?.doorbell ? config.cameras?.doorbell : undefined
const person = config.cameras?.list.find((c) => c.entity === doorbell?.camera)?.person
const sensors = doorbell ? [doorbell.event, ...(person ? [person] : [])] : []

/** From the history: the state alone forgets the last visit each time Home Assistant restarts. */
async function load() {
  type Point = { s: string; lu?: number; lc?: number }
  try {
    const r = await ha.command<Record<string, Point[]>>({
      type: 'history/history_during_period',
      start_time: new Date(Date.now() - DAYS * 864e5).toISOString(),
      entity_ids: sensors,
      include_start_time_state: false,
      minimal_response: true,
      no_attributes: true,
      significant_changes_only: false,
    })
    const times = (id?: string) => visitTimes(((id && r?.[id]) || []).map((p) => [(p.lc ?? p.lu ?? 0) * 1000, p.s]))
    useLastVisit.setState({ visit: lastVisit(times(doorbell?.event), times(person)) })
  } catch (error) {
    console.warn('[paddock] doorbell history', error)
  }
}

if (sensors.length) {
  let started = false
  ha.onStatus((status) => {
    if (status !== 'live' || started) return
    started = true
    load()
    setInterval(load, 30 * 60e3)
  })

  // Home Assistant writes its history every few seconds: read it once the change is in
  let marks = ''
  let timer: ReturnType<typeof setTimeout>
  ha.onEntities((entities) => {
    const now = sensors.map((id) => (entities[id] ? doorbellMark(entities[id]) : '')).join('|')
    if (now === marks) return
    if (marks) {
      clearTimeout(timer)
      timer = setTimeout(load, 10e3)
    }
    marks = now
  })
}
