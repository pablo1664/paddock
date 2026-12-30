import { StatusLine, type StatusItem } from '@paddock/ui'
import { alarmPanelState, isOpen, livePower, numericState, ratePeriod, type AlarmPanelState, type Cover, type HassEntity, type Openings, type RatePeriod } from '@paddock/core'
import { config } from '../config'
import { useShallow } from 'zustand/react/shallow'
import { decimal, formatTime, t } from '../i18n'
import { useMinute } from '../stores/clock.store'
import { useCoverList } from '../stores/covers.store'
import { useEntity, useHass } from '../stores/hass.store'
import { useAllOpenings } from '../stores/status.store'
import { useUi } from '../stores/ui.store'

const ALARM_TONES: Record<AlarmPanelState, StatusItem['tone']> = {
  disarmed: 'neutral',
  armed: 'good',
  home: 'good',
  night: 'good',
  arming: 'notice',
  pending: 'alert',
  triggered: 'alert',
  offline: 'notice',
}

function openingsItem({ open, silent }: Openings): StatusItem {
  const base = { id: 'openings', wide: true }
  const muted = silent.length ? t('status.silent', { n: silent.length }) : ''
  if (!open.length) {
    // a sensor that does not answer: "all closed" would be a guess
    return muted
      ? { ...base, icon: 'sensors_off', label: t('status.openings'), value: silent.length === 1 ? `${muted} : ${silent[0]}` : muted, tone: 'notice' }
      : { ...base, icon: 'door_front', label: t('status.openings'), value: t('status.allClosed'), tone: 'good' }
  }
  const label = [open.length > 1 ? t('status.openCount', { n: open.length }) : t('status.open'), muted].filter(Boolean).join(' · ')
  return { ...base, icon: 'door_open', label, value: open.map((o) => o.name).join(', '), tone: 'notice' }
}

function coversItem(covers: Cover[]): StatusItem {
  const open = covers.filter((c) => c.available && isOpen(c)).length
  const offline = covers.filter((c) => !c.available).length
  const value = open ? t('status.coversOpen', { n: open }) : offline ? t('status.coversOffline', { n: offline }) : t('status.coversClosed')
  return { id: 'covers', icon: 'blinds', label: t('tab.covers'), value, tone: !open && offline ? 'notice' : 'neutral', onPress: () => useUi.getState().go('covers') }
}

const RATE = config.energy?.rate
const RATE_IDS = [RATE?.today, RATE?.offPeak, RATE?.offPeakChange].filter((id): id is string => !!id)

/** "Peak red → 22:00"; the plain label when the period is not known. */
function powerLabel(period: RatePeriod | null): string {
  if (!period) return t('status.power')
  const name = [t(period.offPeak ? 'status.offPeak' : 'status.peak'), period.colour?.name.toLowerCase()].filter(Boolean).join(' ')
  return period.until ? t('status.periodUntil', { name, time: formatTime(new Date(period.until)) }) : name
}

function powerItem(entity: HassEntity | undefined, period: RatePeriod | null): StatusItem {
  const power = livePower(numericState(entity), entity?.attributes.unit_of_measurement)
  return { id: 'power', icon: 'bolt', label: powerLabel(period), value: power ? `${decimal(power.value)} ${power.unit}` : '—', tone: period?.costly ? 'notice' : 'neutral', onPress: () => useUi.getState().go('energy') }
}

/** `home.status`: is everything closed, and is anything unusual. Nothing to set here. */
export function StatusWidget() {
  const cfg = config.home.status
  const openings = useAllOpenings()
  const covers = useCoverList()
  const alarm = useEntity(cfg?.alarm)
  const power = useEntity(config.energy?.power)
  const rate = useHass(useShallow((s) => RATE_IDS.map((id) => s.entities[id])))
  const now = useMinute() * 60000
  if (!cfg) return null

  const items: StatusItem[] = []
  if (cfg.openings.length || config.home.gate) items.push(openingsItem(openings))
  if (covers.length) items.push(coversItem(covers))
  if (cfg.alarm) {
    const state = alarmPanelState(alarm)
    items.push({ id: 'alarm', icon: state === 'disarmed' ? 'shield' : 'shield_lock', label: t('status.alarm'), value: t(`status.alarm.${state}`), tone: ALARM_TONES[state] })
  }
  if (config.energy?.power) {
    const entities = Object.fromEntries(RATE_IDS.map((id, i) => [id, rate[i]]).filter(([, e]) => e))
    items.push(powerItem(power, RATE ? ratePeriod(entities, RATE, now) : null))
  }
  return <StatusLine items={items} />
}
