import { Icon } from '../Icon/Icon'
import styles from './WeatherSummary.module.css'

export interface WeatherSummaryProps {
  title: string
  link: string
  icon: string
  temperature: string
  condition: string
  detail: string
  /** Second line: lowest and highest of the day, expected rain */
  today?: { range: string; rain: string; wet: boolean }
  /** Third line: the next tide */
  tide?: { next: string; coefficient: string }
  onPress?: () => void
}

export function WeatherSummary({ title, link, icon, temperature, condition, detail, today, tide, onPress }: WeatherSummaryProps) {
  return (
    <button className={styles.card} onClick={onPress}>
      <div className={styles.head}>
        <span className={styles.title}>{title}</span>
        <span className={styles.link}>
          {link}
          <Icon name="chevron_right" size={18} />
        </span>
      </div>
      <div className={styles.row}>
        <Icon name={icon} size={36} filled color="var(--pd-accent-text)" />
        <span className={styles.temperature}>{temperature}</span>
        <div className={styles.side}>
          <span className={styles.condition}>{condition}</span>
          <span className={styles.detail}>{detail}</span>
        </div>
      </div>
      {today && (
        <div className={styles.today}>
          <span>{today.range}</span>
          {today.rain && (
            <span className={today.wet ? `${styles.rain} ${styles.wet}` : styles.rain}>
              <Icon name="water_drop" size={14} filled={today.wet} />
              {today.rain}
            </span>
          )}
        </div>
      )}
      {tide && (
        <div className={styles.today}>
          <span className={styles.tide}>
            <Icon name="waves" size={14} />
            {tide.next}
          </span>
          <span>{tide.coefficient}</span>
        </div>
      )}
    </button>
  )
}
