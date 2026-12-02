import { useEffect, type CSSProperties } from 'react'
import { BatteryCard, EnergyChart, ENERGY_CHART, PowerStat, RingGauge, useTween } from '@paddock/ui'
import { batteryLevel, chartPaths, numericState, sumKwh } from '@paddock/core'
import { config } from '../config'
import { decimal, t } from '../i18n'
import { useMinute } from '../stores/clock.store'
import { refreshEnergy, useEnergy } from '../stores/energy.store'
import { useEntity } from '../stores/hass.store'
import { TempoCardWidget } from '../widgets/TempoWidgets'
import styles from './EnergyPage.module.css'

/** Live power in kW (or kVA), from a sensor in W, kW or VA. */
function livePower(value: number | null, unit: string | undefined): { value: number; unit: string } | null {
  if (value === null) return null
  if (unit === 'W') return { value: value / 1000, unit: 'kW' }
  if (unit === 'VA') return { value: value / 1000, unit: 'kVA' }
  return { value, unit: unit ?? 'kW' }
}

export function EnergyPage() {
  const cfg = config.energy!
  const day = useEnergy((s) => s.day)
  const gas = useEnergy((s) => s.gas)
  const now = new Date(useMinute() * 60000)
  useEffect(refreshEnergy, [])

  const hasSolar = !!cfg.solar
  const hasRates = hasSolar || !!cfg.autonomy || !!cfg.selfConsumption
  const hasBattery = !!cfg.battery

  const autonomySensor = numericState(useEntity(cfg.autonomy)) ?? 0
  const selfSensor = numericState(useEntity(cfg.selfConsumption)) ?? 0
  const battery = numericState(useEntity(cfg.battery)) ?? 0
  const powerEntity = useEntity(cfg.power)
  const power = livePower(numericState(powerEntity), powerEntity?.attributes.unit_of_measurement)
  const chart = chartPaths(day, now, ENERGY_CHART.width, ENERGY_CHART.height)

  // Values count up from 0 when the tab opens
  const batteryKwh = useTween(battery, 200, 0.005, 0).value
  const solarNow = useTween(chart.solarNow, 200, 0.005, 0).value
  const gridNow = useTween(power?.value ?? chart.gridNow, 200, 0.005, 0).value
  const gasKwh = useTween(gas?.kwh ?? 0, 200, 0.005, 0).value
  const capacity = cfg.batteryCapacityKwh
  const level = batteryLevel(batteryKwh, cfg)
  const percent = capacity ? Math.max(0, Math.min(100, Math.round((batteryKwh / capacity) * 100))) : undefined
  const gasDay = gas ? new Date(gas.start).toLocaleDateString(config.locale === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : null

  const stats = [
    hasSolar && (
      <PowerStat key="solar" title={t('energy.solar')} icon="solar_power" tone="accent" value={decimal(solarNow)} unit="kW" detail={t('energy.today', { n: decimal(day ? sumKwh(day.solar) : 0) })} />
    ),
    cfg.grid && (
      <PowerStat key="grid" title={t('energy.grid')} icon="electric_bolt" tone="blue" value={decimal(gridNow)} unit={power?.unit ?? 'kW'} detail={t('energy.today', { n: decimal(day ? sumKwh(day.grid) : 0) })} />
    ),
  ].filter(Boolean)
  const gasStat = cfg.gas && (
    <PowerStat key="gas" title={t('energy.gas')} icon="local_fire_department" tone="accent" value={gas ? decimal(gasKwh) : '—'} unit="kWh" detail={gasDay ? t('energy.gasDay', { day: gasDay }) : t('energy.gasNone')} />
  )
  const tempo = cfg.tempo && (
    <div className={styles.wide}>
      <TempoCardWidget />
    </div>
  )
  // A home with solar or a battery keeps its top row; Tempo and gas then get a row of their own
  const below = (hasRates || hasBattery) && (!!cfg.tempo || !!cfg.gas)
  if (!below && gasStat) stats.push(gasStat)
  const blocks = (hasRates ? 2 : 0) + (hasBattery ? 1 : 0) + (cfg.tempo && !below ? 2 : 0) + (stats.length ? 1 : 0)

  return (
    <div className={styles.page}>
      <div className={styles.top} style={{ '--blocks': Math.max(1, blocks) } as CSSProperties}>
        {hasRates && <RingGauge label={t('energy.autonomy')} value={day?.autonomy ?? autonomySensor} />}
        {hasRates && <RingGauge label={t('energy.selfConsumption')} value={day?.selfConsumption ?? selfSensor} />}
        {hasBattery && <BatteryCard title={t('energy.battery')} kwh={decimal(batteryKwh)} note={capacity ? t('energy.capacity', { n: capacity }) : (cfg.batteryNote ?? '')} level={level} percent={percent} />}
        {!below && tempo}
        {stats.length > 0 && <div className={styles.stats}>{stats}</div>}
      </div>
      {below && (
        <div className={styles.below}>
          {tempo}
          {gasStat && <div className={styles.stats}>{gasStat}</div>}
        </div>
      )}
      <EnergyChart
        title={t('energy.chartTitle')}
        productionLabel={hasSolar ? t('energy.production') : undefined}
        consumptionLabel={t('energy.consumption')}
        scaleLabel={`${chart.maxKw} kW`}
        production={chart.production}
        area={chart.area}
        consumption={chart.consumption}
        now={chart.now}
        hours={['0 h', '6 h', '12 h', '18 h', '24 h']}
      />
    </div>
  )
}
