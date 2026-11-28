import type { TempoDay } from '../TempoCard/TempoCard'
import styles from './TempoStrip.module.css'

/** Today's and tomorrow's Tempo colours, small, for the side panel. */
export function TempoStrip({ title, days }: { title: string; days: TempoDay[] }) {
  return (
    <div className={styles.strip}>
      <span className={styles.title}>{title}</span>
      <div className={styles.days}>
        {days.map((day) => (
          <div key={day.caption} className={`${styles.day} ${styles[day.tone]}`}>
            <span className={styles.caption}>{day.caption}</span>
            <span className={styles.label}>{day.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
