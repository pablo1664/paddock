import { HeatingZoneTile, QuickAction, SwitchTile } from '@paddock/ui'
import type { HeatingAction, HeatingActionConfig, HeatingZone, HeatingZoneConfig } from '@paddock/core'
import { decimal, t } from '../i18n'
import { heating, useStarted } from '../stores/heating.store'

function zoneStatus(cfg: HeatingZoneConfig, zone: HeatingZone): string {
  if (!zone.available) return t(cfg.entity ? 'climate.offline' : 'heating.sensorOffline')
  if (!cfg.entity) return t('heating.sensorOnly')
  if (zone.off) return t('heating.off')
  if (zone.heating) return t('climate.heating')
  return t('climate.reached')
}

/** One room: Heating page, and Home page when there is no thermostat tile. */
export function HeatingZoneWidget({ cfg, zone }: { cfg: HeatingZoneConfig; zone: HeatingZone }) {
  return (
    <HeatingZoneTile
      name={cfg.name}
      icon={cfg.icon}
      current={zone.current === null ? '—' : decimal(zone.current)}
      humidity={zone.humidity === null ? undefined : `${Math.round(zone.humidity)} %`}
      target={zone.target === null ? undefined : `${decimal(zone.target)}°`}
      targetCaption={t(cfg.setpoint ? 'heating.computed' : 'climate.setpoint')}
      status={zoneStatus(cfg, zone)}
      heating={zone.heating}
      off={zone.off}
      onStep={zone.adjustable ? (dir) => heating.step(cfg, zone, dir) : undefined}
      onPower={zone.switchable ? () => heating.power(cfg, zone) : undefined}
      powerLabel={t('heating.power')}
    />
  )
}

function actionDetail(cfg: HeatingActionConfig, action: HeatingAction, started: boolean): string {
  if (!action.available) return t('heating.unavailable')
  if (action.kind === 'toggle') return cfg.detail ?? t(action.active ? 'heating.on' : 'heating.offState')
  return started ? t('heating.started') : action.active ? t('heating.running') : (cfg.detail ?? t('heating.run'))
}

/**
 * A heating button. On the Heating page a toggle is a switch tile; on the Home page (`quick`)
 * every button is a quick action, highlighted while on or running.
 */
export function HeatingActionWidget({ cfg, action, quick = false }: { cfg: HeatingActionConfig; action: HeatingAction; quick?: boolean }) {
  const started = useStarted(cfg.entity)
  const detail = actionDetail(cfg, action, started)
  if (action.kind === 'toggle' && !quick) {
    return <SwitchTile name={cfg.name} icon={cfg.icon} on={action.active} status={detail} onToggle={() => heating.press(cfg, action)} />
  }
  return <QuickAction icon={cfg.icon} label={cfg.name} detail={detail} state={started ? 'done' : action.active ? 'active' : 'idle'} onPress={() => heating.press(cfg, action)} />
}
