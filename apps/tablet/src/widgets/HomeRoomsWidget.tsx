import { RoomTile, type RoomTileDetails, type RoomTileDevice, type RoomTileNote } from '@paddock/ui'
import { historyChart, resample, seriesStats, type HomeRoom, type HomeRoomConfig, type RoomDevice, type RoomNote } from '@paddock/core'
import { config } from '../config'
import { decimal, formatTime, t } from '../i18n'
import { useMinute } from '../stores/clock.store'
import { useRoomHistory } from '../stores/roomhistory.store'
import { useHomeRooms, useRoomNotes } from '../stores/rooms.store'
import { useUi } from '../stores/ui.store'
import styles from './HomeHeatingWidget.module.css'

const ROOMS = config.home.rooms ?? []

function toDevice(d: RoomDevice): RoomTileDevice {
  // heating is what is expected of a stove or a radiator: only the rest is spelled out
  if (d.activity === 'heating') return { label: d.name, icon: d.icon ?? 'local_fire_department', tone: 'heating' }
  if (d.activity === 'cooling') return { label: `${d.name} · ${t('rooms.cooling')}`, icon: d.icon ?? 'ac_unit', tone: 'cooling' }
  return { label: d.name, icon: d.icon ?? 'mode_fan', tone: 'neutral' }
}

function coversText(open: number, total: number): string {
  if (total === 1) return t(open ? 'rooms.coverOpen' : 'rooms.coverClosed')
  if (!open) return t('rooms.coversClosed')
  return open === total ? t('rooms.coversOpen') : t('rooms.coversSome', { n: open, total })
}

function toNote(note: RoomNote): RoomTileNote {
  switch (note.kind) {
    case 'boost':
      return { icon: 'bolt', text: t('rooms.boost', { n: note.minutes }), tone: 'accent' }
    case 'open':
      return { icon: 'window', text: note.names.length > 1 ? t('status.openCount', { n: note.names.length }) : t('rooms.opened', { name: note.names[0] }), tone: 'blue' }
    case 'window':
      return { icon: 'window', text: t('rooms.windowOpen'), tone: 'blue' }
    case 'silent':
      return { icon: 'sensors_off', text: t('status.silent', { n: note.names.length }), tone: 'accent' }
    case 'air':
      return { icon: 'air', text: t('rooms.air'), tone: 'accent' }
    case 'next':
      return { icon: 'schedule', text: t('rooms.next', { time: formatTime(new Date(note.at)), n: decimal(note.target, Number.isInteger(note.target) ? 0 : 1) }), tone: 'neutral' }
    case 'covers':
      return { icon: 'blinds', text: coversText(note.open, note.total), tone: 'neutral' }
    case 'closed':
      return { icon: 'window', text: t('rooms.closed'), tone: 'neutral' }
  }
}

const CHART = { width: 200, height: 60 }

/** The right-hand half of the tile, when the room asks for one. */
function useDetails(cfg: HomeRoomConfig, room: HomeRoom): RoomTileDetails | undefined {
  const notes = useRoomNotes(cfg, room)
  const points = useRoomHistory((s) => (cfg.chart ? s[cfg.temperature] : undefined))
  const now = useMinute() * 60000
  if (!(cfg.chart || cfg.next || cfg.openings || cfg.covers || cfg.airAbove !== undefined)) return undefined
  let chart: RoomTileDetails['chart']
  if (points && points.length > 1) {
    const { lineA, areaA } = historyChart(resample(points, '24h', now, room.current), [], null, CHART.width, CHART.height)
    const { min, max } = seriesStats([...points.map((p) => p[1]), ...(room.current === null ? [] : [room.current])])
    chart = { ...CHART, line: lineA, area: areaA, label: t('rooms.day'), range: t('rooms.range', { min: decimal(min), max: decimal(max) }) }
  }
  return { chart, notes: notes.map(toNote) }
}

function Room({ cfg, room }: { cfg: HomeRoomConfig; room: HomeRoom }) {
  const details = useDetails(cfg, room)
  return (
    <RoomTile
      name={cfg.name}
      icon={cfg.icon}
      current={room.current === null ? '—' : decimal(room.current)}
      humidity={room.humidity === null ? undefined : `${Math.round(room.humidity)} %`}
      devices={room.active.map(toDevice)}
      idle={room.offline ? t('rooms.offline') : cfg.devices.length ? t('rooms.idle') : ''}
      target={room.target === null ? undefined : t('rooms.target', { n: decimal(room.target) })}
      // with details, the open windows and the boost are said among the notes
      window={!details && room.windowOpen ? t('rooms.windowOpen') : undefined}
      boost={details || room.boostMinutes === null ? undefined : t('rooms.boost', { n: room.boostMinutes })}
      details={details}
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
