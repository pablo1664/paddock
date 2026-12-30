import { useShallow } from 'zustand/react/shallow'
import { numericState, readOpenings, roomEntities, roomNotes, shouldAir, toHomeRoom, type HomeRoom, type HomeRoomConfig, type RoomNote } from '@paddock/core'
import { config } from '../config'
import { useMinute } from './clock.store'
import { useCoverList } from './covers.store'
import { useEntity, useHass } from './hass.store'

/** The rooms of the Home page, read only. */
export function useHomeRooms(rooms: HomeRoomConfig[]): HomeRoom[] {
  const ids = rooms.flatMap(roomEntities)
  const found = useHass(useShallow((s) => ids.map((id) => s.entities[id])))
  const now = useMinute() * 60000
  return rooms.map((cfg) => toHomeRoom(cfg, (id) => found[ids.indexOf(id)], now))
}

/** Notes of one room's tile: next change, windows, covers, airing. */
export function useRoomNotes(cfg: HomeRoomConfig, room: HomeRoom): RoomNote[] {
  const openings = (config.home.status?.openings ?? []).filter((o) => cfg.openings?.includes(o.entity))
  const covers = useCoverList(config.covers.filter((c) => cfg.covers?.includes(c.id)))
  const found = useHass(useShallow((s) => openings.map((o) => s.entities[o.entity])))
  const temperature = useEntity(config.sidebar.outdoorTemperature)
  const humidity = useEntity(config.sidebar.outdoorHumidity)
  const now = useMinute() * 60000
  return roomNotes(room, {
    openings: openings.length ? readOpenings(openings, (id) => found[openings.findIndex((o) => o.entity === id)], now) : undefined,
    covers,
    air: shouldAir(cfg.airAbove, { temperature: room.current, humidity: room.humidity }, { temperature: numericState(temperature), humidity: numericState(humidity) }),
  })
}
