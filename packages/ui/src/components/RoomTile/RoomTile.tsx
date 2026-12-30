import { Flames } from '../Ambience/Ambience'
import { Icon } from '../Icon/Icon'
import styles from './RoomTile.module.css'

export interface RoomTileDevice {
  /** "Stove", "Air con · cooling"… */
  label: string
  icon: string
  tone: 'heating' | 'cooling' | 'neutral'
}

export interface RoomTileNote {
  icon: string
  text: string
  tone: 'neutral' | 'blue' | 'accent'
}

/** What the right-hand half of the tile shows. */
export interface RoomTileDetails {
  /** Curve of the last hours: SVG paths in a `width` × `height` box. */
  chart?: { line: string; area: string; width: number; height: number; label: string; range: string }
  notes: RoomTileNote[]
}

export interface RoomTileProps {
  name: string
  icon: string
  /** Room temperature, already formatted ("20,4"), or '—'. */
  current: string
  /** e.g. "54 %" */
  humidity?: string
  /** What is at work in the room. */
  devices: RoomTileDevice[]
  /** Said when nothing is at work ("At rest", "Offline"). */
  idle: string
  /** Temperature aimed for, as a phrase ("to 22,5°"). */
  target?: string
  /** "Window open", when one is. */
  window?: string
  /** "Boost · 42 min", while one runs. */
  boost?: string
  /** Splits the tile in two. */
  details?: RoomTileDetails
  onPress?: () => void
}

function Details({ chart, notes }: RoomTileDetails) {
  return (
    <span className={styles.details}>
      {chart && (
        <span className={styles.chart}>
          <svg viewBox={`0 0 ${chart.width} ${chart.height}`} preserveAspectRatio="none" aria-hidden>
            <path className={styles.area} d={chart.area} />
            <path className={styles.curve} d={chart.line} />
          </svg>
          <span className={styles.legend}>
            <span>{chart.label}</span>
            <span>{chart.range}</span>
          </span>
        </span>
      )}
      <span className={styles.notes}>
        {notes.map((n) => (
          <span key={n.icon + n.text} className={`${styles.note} ${styles[n.tone]}`}>
            <Icon name={n.icon} size={18} />
            <span className={styles.noteText}>{n.text}</span>
          </span>
        ))}
      </span>
    </span>
  )
}

/** One room of the Home page: its temperature and what heats or cools it. Nothing to set here. */
export function RoomTile(p: RoomTileProps) {
  const warm = p.devices.some((d) => d.tone === 'heating')
  const cool = !warm && p.devices.some((d) => d.tone === 'cooling')
  return (
    <button className={`${styles.tile} ${warm ? styles.warm : cool ? styles.cool : ''} ${p.details ? styles.split : ''}`} onClick={p.onPress} disabled={!p.onPress}>
      <Flames active={warm} height={30} />
      <span className={styles.main}>
        <span className={styles.head}>
          <span className={styles.iconCircle}>
            <Icon name={p.icon} size={24} filled={warm || cool} />
          </span>
          <span className={styles.name}>{p.name}</span>
          {(p.boost || p.window) && (
            <span className={styles.badges}>
              {p.boost && (
                <span className={`${styles.badge} ${styles.boost}`}>
                  <Icon name="bolt" size={18} filled />
                  {p.boost}
                </span>
              )}
              {p.window && (
                <span className={`${styles.badge} ${styles.window}`}>
                  <Icon name="window" size={18} />
                  {p.window}
                </span>
              )}
            </span>
          )}
        </span>
        <span className={styles.readout}>
          <span className={styles.current}>{p.current}</span>
          <span className={styles.degree}>°</span>
          {p.humidity && <span className={styles.humidity}>{p.humidity}</span>}
        </span>
        <span className={styles.foot}>
          {p.devices.length === 0 && <span className={styles.idle}>{p.idle}</span>}
          {p.devices.map((d) => (
            <span key={d.label} className={`${styles.device} ${styles[d.tone]}`}>
              <Icon name={d.icon} size={18} filled />
              {d.label}
            </span>
          ))}
          {p.target && <span className={styles.target}>{p.target}</span>}
        </span>
      </span>
      {p.details && <Details {...p.details} />}
    </button>
  )
}
