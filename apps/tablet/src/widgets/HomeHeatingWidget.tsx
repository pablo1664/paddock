import { config } from '../config'
import { useHeatingZones } from '../stores/heating.store'
import { HeatingZoneWidget } from './HeatingWidgets'
import styles from './HomeHeatingWidget.module.css'

/** Rooms flagged `home: true` (else the first ones), at most 4. */
const ZONES = (() => {
  const zones = config.heating?.zones ?? []
  const chosen = zones.filter((z) => z.home)
  return (chosen.length ? chosen : zones).slice(0, 4)
})()

/** Home page without a thermostat tile: the main rooms of the Heating page instead. */
export function HomeHeatingWidget() {
  const zones = useHeatingZones(ZONES)
  if (!ZONES.length) return <div />
  return (
    <div className={styles.grid} style={{ gridTemplateRows: `repeat(${Math.ceil(ZONES.length / 2)}, minmax(0, 1fr))` }}>
      {ZONES.map((z, i) => (
        <HeatingZoneWidget key={`${z.name}-${i}`} cfg={z} zone={zones[i]} />
      ))}
    </div>
  )
}
