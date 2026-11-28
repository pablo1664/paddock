import { Icon } from '../Icon/Icon'
import styles from './TempoCard.module.css'

export type TempoTone = 'blue' | 'white' | 'red' | 'unknown'

export interface TempoDay {
  /** "Today", "Tomorrow" */
  caption: string
  /** "Blue", "Not known yet" */
  label: string
  tone: TempoTone
}

export interface TempoCardProps {
  title: string
  today: TempoDay
  tomorrow?: TempoDay
  /** Days left in the season, e.g. [{ label: '18 red', tone: 'red' }] */
  remaining: { label: string; tone: TempoTone }[]
}

/** Colour of today and tomorrow on the Tempo electricity rate, and the days left. */
export function TempoCard({ title, today, tomorrow, remaining }: TempoCardProps) {
  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <span className={styles.title}>
          <Icon name="bolt" size={22} filled color="var(--pd-accent-text)" />
          {title}
        </span>
        {remaining.length > 0 && (
          <div className={styles.remaining}>
            {remaining.map((r) => (
              <span key={r.tone} className={styles.left}>
                <span className={`${styles.dot} ${styles[r.tone]}`} />
                {r.label}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className={styles.days}>
        {[today, ...(tomorrow ? [tomorrow] : [])].map((day) => (
          <div key={day.caption} className={`${styles.day} ${styles[day.tone]}`}>
            <span className={styles.caption}>{day.caption}</span>
            <span className={styles.label}>{day.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
