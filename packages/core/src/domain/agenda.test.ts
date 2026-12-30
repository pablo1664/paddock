import { describe, expect, it } from 'vitest'
import type { CalendarConfig } from '../config/schema'
import { buildAgenda, eveReminders, eventTiming, upcoming, type RawEvent } from './agenda'

const calendar = { entity: 'calendar.family', name: 'Family' }
const people = [{ name: 'Alex', entity: 'person.alex' }, { name: 'Sam', entity: 'person.sam' }]
const now = new Date('2026-11-21T09:00:00')

describe('agenda', () => {
  const events = buildAgenda(
    [
      { summary: 'Tennis with Sam', start: '2026-11-21T18:30:00', end: '2026-11-21T19:30:00', calendar },
      { summary: 'Dentist', start: '2026-11-21T09:30:00', end: '2026-11-21T10:00:00', calendar },
      { summary: 'Holidays', start: '2026-11-23', end: '2026-11-26', calendar },
      { summary: 'Too far', start: '2026-12-20T10:00:00', end: '2026-12-20T11:00:00', calendar },
    ],
    people,
    now,
  )

  it('sorts by start and drops events beyond two weeks', () => {
    expect(events.map((e) => e.title)).toEqual(['Dentist', 'Tennis with Sam', 'Holidays'])
  })

  it('finds people named in the title', () => {
    expect(events[1].people).toEqual(['S'])
  })

  it('counts all-day events in days', () => {
    expect(events[2]).toMatchObject({ allDay: true, days: 3, day: 2 })
  })

  it('describes timing relative to now', () => {
    expect(eventTiming(events[0], now)).toEqual({ kind: 'in', minutes: 30 })
    expect(eventTiming(events[1], now)).toEqual({ kind: 'today-at' })
    expect(eventTiming(events[2], now)).toEqual({ kind: 'later', day: 2 })
  })

  it('returns the next event and what is left today', () => {
    expect(upcoming(events, now)).toMatchObject({ next: { title: 'Dentist' }, leftToday: 2 })
  })
})

describe('reminders the evening before', () => {
  const bins = { entity: 'calendar.bins', name: 'Bins', remindFrom: 18 }
  const event = (start: string, end: string, calendar: CalendarConfig = bins): RawEvent => ({ summary: 'Recycling', start, end, calendar })
  const at = (time: string, ...events: RawEvent[]) => eveReminders(events, new Date(time)).map((r) => r.title)
  const thursday = event('2026-12-31', '2027-01-01')

  it('from the hour asked for until midnight', () => {
    expect(at('2026-12-30T17:59', thursday)).toEqual([])
    expect(at('2026-12-30T18:00', thursday)).toEqual(['Recycling'])
    expect(at('2026-12-30T23:59', thursday)).toEqual(['Recycling'])
    expect(at('2026-12-31T00:00', thursday)).toEqual([])
  })

  it('only for an all-day event that starts tomorrow', () => {
    expect(at('2026-12-29T20:00', thursday)).toEqual([])
    expect(at('2026-12-31T20:00', event('2027-01-01', '2027-01-02'))).toEqual(['Recycling'])
    expect(at('2026-12-30T20:00', event('2026-12-31T08:00:00', '2026-12-31T09:00:00'))).toEqual([])
    expect(at('2026-12-31T20:00', event('2026-12-30', '2027-01-03'))).toEqual([])
  })

  it('on the day the clocks change, tomorrow is still tomorrow', () => {
    expect(at('2027-03-28T20:00', event('2027-03-29', '2027-03-30'))).toEqual(['Recycling'])
    expect(at('2026-10-25T20:00', event('2026-10-26', '2026-10-27'))).toEqual(['Recycling'])
  })

  it('only for the calendars that ask for it', () => {
    expect(at('2026-12-30T20:00', event('2026-12-31', '2027-01-01', { entity: 'calendar.family', name: 'Family' }))).toEqual([])
  })
})
