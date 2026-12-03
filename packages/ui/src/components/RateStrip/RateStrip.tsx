import type { RateDay } from '../RateCard/RateCard'
import styles from './RateStrip.module.css'

/** Today's and tomorrow's colour of the rate of the day, small, for the side panel. */
export function RateStrip({ title, days }: { title: string; days: RateDay[] }) {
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
