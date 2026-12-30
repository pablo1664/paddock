import { RoomTile, type RoomTileDevice } from '@paddock/ui'
import type { HomeRoom, HomeRoomConfig, RoomDevice } from '@paddock/core'
import { config } from '../config'
import { decimal, t } from '../i18n'
import { useHomeRooms } from '../stores/rooms.store'
import { useUi } from '../stores/ui.store'
import styles from './HomeHeatingWidget.module.css'

const ROOMS = config.home.rooms ?? []

function toDevice(d: RoomDevice): RoomTileDevice {
  // heating is what is expected of a stove or a radiator: only the rest is spelled out
  if (d.activity === 'heating') return { label: d.name, icon: d.icon ?? 'local_fire_department', tone: 'heating' }
  if (d.activity === 'cooling') return { label: `${d.name} · ${t('rooms.cooling')}`, icon: d.icon ?? 'ac_unit', tone: 'cooling' }
  return { label: d.name, icon: d.icon ?? 'mode_fan', tone: 'neutral' }
}

function Room({ cfg, room }: { cfg: HomeRoomConfig; room: HomeRoom }) {
  return (
    <RoomTile
      name={cfg.name}
      icon={cfg.icon}
      current={room.current === null ? '—' : decimal(room.current)}
      humidity={room.humidity === null ? undefined : `${Math.round(room.humidity)} %`}
      devices={room.active.map(toDevice)}
      idle={room.offline ? t('rooms.offline') : cfg.devices.length ? t('rooms.idle') : ''}
      target={room.target === null ? undefined : t('rooms.target', { n: decimal(room.target) })}
      window={room.windowOpen ? t('rooms.windowOpen') : undefined}
      boost={room.boostMinutes === null ? undefined : t('rooms.boost', { n: room.boostMinutes })}
      onPress={config.heating?.zones.length ? () => useUi.getState().go('heating') : undefined}
    />
  )
}

/** The rooms of `home.rooms`: temperature and heating at a glance; everything is set on the Heating page. */
export function HomeRoomsWidget({ wide = false }: { wide?: boolean }) {
  const shown = ROOMS.slice(0, wide ? 6 : 4)
  const rooms = useHomeRooms(shown)
  const columns = wide && shown.length > 4 ? 3 : 2
  return (
    <div
      className={styles.grid}
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${Math.ceil(shown.length / columns)}, minmax(0, 1fr))` }}
    >
      {shown.map((r, i) => (
        <Room key={`${r.name}-${i}`} cfg={r} room={rooms[i]} />
      ))}
    </div>
  )
}
