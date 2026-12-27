import { AlertsWidget } from '../widgets/AlertsWidget'
import { GateWidget } from '../widgets/GateWidget'
import { QuickActionsWidget } from '../widgets/QuickActionsWidget'
import { SummaryWidget } from '../widgets/SummaryWidget'
import { HomeHeatingWidget } from '../widgets/HomeHeatingWidget'
import { HomeRoomsWidget } from '../widgets/HomeRoomsWidget'
import { StatusWidget } from '../widgets/StatusWidget'
import { ThermostatWidget } from '../widgets/ThermostatWidget'
import { config } from '../config'
import styles from './HomePage.module.css'

/** The gate gets the big card next to the thermostat, unless it lives among the quick actions. */
const gateCard = !!config.home.gate && config.home.gate.place !== 'quick'

export function HomePage() {
  return (
    <div className={styles.page}>
      <AlertsWidget />
      <SummaryWidget />
      <div className={gateCard ? styles.main : `${styles.main} ${styles.single}`}>
        {config.home.climate ? (
          <ThermostatWidget />
        ) : config.home.rooms?.length ? (
          <HomeRoomsWidget wide={!gateCard} />
        ) : (
          <HomeHeatingWidget wide={!gateCard} compact={gateCard} />
        )}
        {gateCard && <GateWidget />}
      </div>
      <StatusWidget />
      <div className={styles.quick}>
        <QuickActionsWidget />
      </div>
    </div>
  )
}
