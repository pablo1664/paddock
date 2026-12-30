import { useShallow } from 'zustand/react/shallow'
import { roomEntities, toHomeRoom, type HomeRoom, type HomeRoomConfig } from '@paddock/core'
import { useMinute } from './clock.store'
import { useHass } from './hass.store'

/** The rooms of the Home page, read only. */
export function useHomeRooms(rooms: HomeRoomConfig[]): HomeRoom[] {
  const ids = rooms.flatMap(roomEntities)
  const found = useHass(useShallow((s) => ids.map((id) => s.entities[id])))
  const now = useMinute() * 60000
  return rooms.map((cfg) => toHomeRoom(cfg, (id) => found[ids.indexOf(id)], now))
}
