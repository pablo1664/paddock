import { StatusLine, type StatusItem } from '@paddock/ui'
import { alarmPanelState, closingTime, isOpen, livePower, numericState, ratePeriod, type AlarmPanelState, type Cover, type HassEntity, type Openings, type RatePeriod, type Visit } from '@paddock/core'
import { config } from '../config'
import { useShallow } from 'zustand/react/shallow'
import { decimal, formatMoney, formatTime, formatWeekday, t } from '../i18n'
import { useMinute } from '../stores/clock.store'
import { cameras } from '../stores/cameras.store'
import { useCoverList } from '../stores/covers.store'
import { useEnergy } from '../stores/energy.store'
import { useEntity, useHass } from '../stores/hass.store'
import { useAllOpenings } from '../stores/status.store'
import { useUi } from '../stores/ui.store'
import { useLastVisit } from '../stores/visits.store'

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

function coversItem(covers: Cover[], closing: number | null): StatusItem {
  const open = covers.filter((c) => c.available && isOpen(c)).length
  const offline = covers.filter((c) => !c.available).length
  const label = closing ? t('status.coversCount', { n: open }) : t('tab.covers')
  const value = closing ? t('status.coversClose', { time: formatTime(new Date(closing)) }) : open ? t('status.coversOpen', { n: open }) : offline ? t('status.coversOffline', { n: offline }) : t('status.coversClosed')
  return { id: 'covers', icon: 'blinds', label, value, tone: !open && offline ? 'notice' : 'neutral', onPress: () => useUi.getState().go('covers') }
}

/** "14:12", "Yesterday 14:12", "Mon. 14:12" */
function visitTime(at: number, now: number): string {
  const date = new Date(at)
  const today = new Date(now)
  if (date.toDateString() === today.toDateString()) return formatTime(date)
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  return `${date.toDateString() === yesterday.toDateString() ? t('status.yesterday') : formatWeekday(date)} ${formatTime(date)}`
}

function visitItem(visit: Visit | null | undefined, camera: string, now: number): StatusItem {
  const label = visit ? t(`status.visit.${visit.kind}`) : t('status.doorbell')
  const value = visit ? visitTime(visit.at, now) : visit === null ? t('status.noVisit') : '—'
  return {
    id: 'doorbell',
    icon: 'doorbell',
    label,
    value,
    tone: 'neutral',
    onPress: () => {
      useUi.getState().go('cameras')
      cameras.openCamera(camera)
    },
  }
}

const RATE = config.energy?.rate
const RATE_IDS = [RATE?.today, RATE?.offPeak, RATE?.offPeakChange].filter((id): id is string => !!id)

/** "Peak red → 22:00"; the plain label when the period is not known. */
function powerLabel(period: RatePeriod | null): string {
  if (!period) return t('status.power')
  const name = [t(period.offPeak ? 'status.offPeak' : 'status.peak'), period.colour?.name.toLowerCase()].filter(Boolean).join(' ')
  return period.until ? t('status.periodUntil', { name, time: formatTime(new Date(period.until)) }) : name
}

function powerItem(entity: HassEntity | undefined, period: RatePeriod | null, cost: string): StatusItem {
  const power = livePower(numericState(entity), entity?.attributes.unit_of_measurement)
  const value = [power && `${decimal(power.value)} ${power.unit}`, cost].filter(Boolean).join(' · ') || '—'
  return { id: 'power', icon: 'bolt', label: powerLabel(period), value, tone: period?.costly ? 'notice' : 'neutral', onPress: () => useUi.getState().go('energy') }
}

/** `home.status`: is everything closed, and is anything unusual. Nothing to set here. */
export function StatusWidget() {
  const cfg = config.home.status
  const openings = useAllOpenings()
  const covers = useCoverList()
  const alarm = useEntity(cfg?.alarm)
  const closing = useEntity(cfg?.coversClose)
  const power = useEntity(config.energy?.power)
  const rate = useHass(useShallow((s) => RATE_IDS.map((id) => s.entities[id])))
  const now = useMinute() * 60000
  const visit = useLastVisit((s) => s.visit)
  const spent = useEnergy((s) => s.day?.cost ?? null)
  const currency = useEntity(config.energy?.cost?.[0])?.attributes.unit_of_measurement
  if (!cfg) return null

  const items: StatusItem[] = []
  if (cfg.openings.length || config.home.gate) items.push(openingsItem(openings))
  if (covers.length) items.push(coversItem(covers, closingTime(covers, closing, now)))
  if (cfg.alarm) {
    const state = alarmPanelState(alarm)
    items.push({ id: 'alarm', icon: state === 'disarmed' ? 'shield' : 'shield_lock', label: t('status.alarm'), value: t(`status.alarm.${state}`), tone: ALARM_TONES[state] })
  }
  const doorbell = config.cameras?.doorbell
  if (cfg.doorbell && doorbell) items.push(visitItem(visit, doorbell.camera, now))
  if (config.energy?.power) {
    const entities = Object.fromEntries(RATE_IDS.map((id, i) => [id, rate[i]]).filter(([, e]) => e))
    const money = spent === null ? null : formatMoney(spent, currency)
    items.push(powerItem(power, RATE ? ratePeriod(entities, RATE, now) : null, money ? `${money.value} ${money.unit}` : ''))
  }
  return <StatusLine items={items} />
}
