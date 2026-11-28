import { useEffect } from 'react'
import { BatteryCard, EnergyChart, ENERGY_CHART, PowerStat, RingGauge, TempoCard, useTween, type TempoDay, type TempoTone } from '@paddock/ui'
import { chartPaths, numericState, sumKwh, tempoDays, type TempoColor } from '@paddock/core'
import { useShallow } from 'zustand/react/shallow'
import { config } from '../config'
import { decimal, t } from '../i18n'
import { useMinute } from '../stores/clock.store'
import { refreshEnergy, useEnergy } from '../stores/energy.store'
import { useEntity, useHass } from '../stores/hass.store'
import styles from './EnergyPage.module.css'

const tone = (c: TempoColor | null): TempoTone => c ?? 'unknown'
const colorName = (c: TempoColor | null) => t(c ? `energy.tempo.${c}` : 'energy.tempo.unknown')

/** Today's and tomorrow's Tempo colour, and the days left in the season. */
function TempoWidget() {
  const cfg = config.energy!.tempo!
  const ids = [cfg.today, cfg.tomorrow, cfg.remaining?.blue, cfg.remaining?.white, cfg.remaining?.red]
  const found = useHass(useShallow((s) => ids.map((id) => (id ? s.entities[id] : undefined))))
  const entities = Object.fromEntries(found.filter((e) => !!e).map((e) => [e!.entity_id, e!]))
  const days = tempoDays(entities, cfg)
  const today: TempoDay = { caption: t('energy.tempo.today'), label: colorName(days.today), tone: tone(days.today) }
  const tomorrow: TempoDay | undefined = cfg.tomorrow ? { caption: t('energy.tempo.tomorrow'), label: colorName(days.tomorrow), tone: tone(days.tomorrow) } : undefined
  const remaining = (['red', 'white', 'blue'] as const)
    .filter((c) => days.remaining[c] !== undefined)
    .map((c) => ({ tone: c as TempoTone, label: t(`energy.tempo.left.${c}`, { n: days.remaining[c]! }) }))
  return <TempoCard title={t('energy.tempo.title')} today={today} tomorrow={tomorrow} remaining={remaining} />
}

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
      <TempoWidget />
    </div>
  )
  // A home with solar or a battery keeps its top row; Tempo and gas then get a row of their own
  const below = (hasRates || hasBattery) && (!!cfg.tempo || !!cfg.gas)
  if (!below && gasStat) stats.push(gasStat)
  const blocks = (hasRates ? 2 : 0) + (hasBattery ? 1 : 0) + (cfg.tempo && !below ? 2 : 0) + (stats.length ? 1 : 0)

  return (
    <div className={styles.page}>
      <div className={styles.top} style={{ gridTemplateColumns: `repeat(${Math.max(1, blocks)}, minmax(0, 1fr))` }}>
        {hasRates && <RingGauge label={t('energy.autonomy')} value={day?.autonomy ?? autonomySensor} />}
        {hasRates && <RingGauge label={t('energy.selfConsumption')} value={day?.selfConsumption ?? selfSensor} />}
        {hasBattery && <BatteryCard title={t('energy.battery')} kwh={decimal(batteryKwh)} note={capacity ? t('energy.capacity', { n: capacity }) : (cfg.batteryNote ?? '')} percent={percent} />}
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
