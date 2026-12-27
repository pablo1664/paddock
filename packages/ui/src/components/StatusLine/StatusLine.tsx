import { Icon } from '../Icon/Icon'
import styles from './StatusLine.module.css'

export interface StatusItem {
  id: string
  icon: string
  /** What it is about, small: "Doors and windows". */
  label: string
  /** The answer: "All closed", "Office window". */
  value: string
  /** good: nothing to do; notice: worth a look; alert: act now; neutral: a plain reading. */
  tone: 'good' | 'notice' | 'alert' | 'neutral'
  /** Takes more room than the others (names of what is open). */
  wide?: boolean
  onPress?: () => void
}

/** The home in one line: read only, a press opens the page about it. */
export function StatusLine({ items }: { items: StatusItem[] }) {
  return (
    <div className={styles.line}>
      {items.map((item) => (
        <button key={item.id} className={`${styles.item} ${styles[item.tone]} ${item.wide ? styles.wide : ''}`} onClick={item.onPress} disabled={!item.onPress}>
          <span className={styles.icon}>
            <Icon name={item.icon} size={24} filled />
          </span>
          <span className={styles.texts}>
            <span className={styles.label}>{item.label}</span>
            <span className={styles.value}>{item.value}</span>
          </span>
        </button>
      ))}
    </div>
  )
}
