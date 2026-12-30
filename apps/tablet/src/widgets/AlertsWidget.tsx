import { AlertBar, type AlertChip } from '@paddock/ui'
import { buildAlerts, eveReminders, minutesOpen, rateAlerts, rateDays, watchAlerts, type Alert } from '@paddock/core'
import { config } from '../config'
import { decimal, t } from '../i18n'
import { useAgenda } from '../stores/agenda.store'
import { useCoverList } from '../stores/covers.store'
import { useGate } from '../stores/gate.store'
import { useShallow } from 'zustand/react/shallow'
import { useHass } from '../stores/hass.store'
import { useLightList } from '../stores/lights.store'
import { useClock, useMinute } from '../stores/clock.store'
import { useCameras } from '../stores/cameras.store'
import { useOpenings } from '../stores/status.store'

const ICONS: Record<Alert['kind'], string> = {
  'gate-open': 'garage_door_open',
  offline: 'cloud_off',
  battery: 'battery_alert',
  vigilance: 'warning',
  rain: 'rainy',
  person: 'person_alert',
  doorbell: 'doorbell',
  rate: 'event_upcoming',
  'rain-open': 'rainy',
  'left-open': 'door_open',
  watch: 'build',
  reminder: 'event_upcoming',
}

function chip(a: Alert): AlertChip {
  const icon = ICONS[a.kind]
  switch (a.kind) {
    case 'gate-open':
      return { icon, title: t('alert.gateOpen', { name: config.home.gate?.name ?? '' }), detail: t('gate.since', { n: a.minutes }) }
    case 'offline':
      return { icon, title: t('alert.offline'), detail: a.name }
    case 'battery':
      return { icon, title: t('alert.battery'), detail: `${a.name} · ${a.percent} %` }
    case 'vigilance':
      return { icon, title: t('alert.vigilance', { level: t(`alert.vigilance.${a.level}`) }), detail: a.risks.join(', ') }
    case 'rain':
      return { icon, title: a.minutes === 0 ? t('alert.raining') : t('alert.rainIn', { n: a.minutes }), detail: a.text }
    case 'rain-open':
      return { icon, title: t('alert.rainOpen'), detail: a.names.join(', ') }
    case 'left-open':
      return { icon, title: t('alert.leftOpen'), detail: t('alert.leftOpenDetail', { name: a.name, n: a.minutes }) }
    case 'person':
      return { icon, title: t('alert.person'), detail: a.camera }
    case 'doorbell':
      return { icon, title: t('alert.doorbell'), detail: t('alert.doorbellDetail') }
    case 'rate':
      return { icon, title: a.name, detail: t(a.day === 'today' ? 'alert.rateToday' : 'alert.rateTomorrow', { rate: config.energy?.rate?.name ?? '' }) }
    case 'watch':
      return { icon: a.icon ?? icon, title: a.name, detail: a.detail ?? (a.value !== undefined ? [decimal(a.value), a.unit].filter(Boolean).join(' ') : a.state) }
    case 'reminder':
      return { icon, title: t('alert.tomorrow', { title: a.title }), detail: a.calendar }
  }
}

/** Entities the alerts look at (batteries, weather warnings, cameras, equipment). */
const a = config.home.alerts
/** Person sensors: from the alerts config, or every camera with one. */
const PEOPLE = a.people ?? (config.cameras?.list ?? []).filter((c) => c.person).map((c) => ({ name: c.name, sensor: c.person! }))
const RATE = config.energy?.rate
const EQUIPMENT = a.watch ?? []
const WATCHED = [...a.batteries, ...EQUIPMENT.map((w) => w.entity), ...PEOPLE.map((p) => p.sensor), a.vigilance, a.nextRain, RATE?.today, RATE?.tomorrow].filter((id): id is string => !!id)

export function AlertsWidget() {
  const watched = useHass(useShallow((s) => WATCHED.map((id) => s.entities[id])))
  const entities = Object.fromEntries(WATCHED.map((id, i) => [id, watched[i]]).filter(([, e]) => e))
  const lights = useLightList(config.lighting.lights)
  const covers = useCoverList()
  const gate = useGate()
  const now = useMinute() * 60000
  const openings = useOpenings()
  const events = useAgenda((s) => s.events)
  const ringAt = useCameras((s) => s.ringAt)
  const ringing = useClock((s) => s.now - ringAt < 120e3)

  const offline = [
    ...(gate && !gate.available ? [config.home.gate!.name] : []),
    ...lights.filter((l) => !l.available).map((l) => l.name),
    ...covers.filter((c) => !c.available).map((c) => c.name),
  ]
  const alerts = buildAlerts({
    entities,
    config: { ...config.home.alerts, people: PEOPLE },
    ringing,
    offline,
    openings,
    gateOpenMinutes: gate?.state === 'open' ? minutesOpen(gate, now) : null,
    gateAlertAfter: config.home.gate?.alertAfterMinutes ?? 10,
    watch: watchAlerts(EQUIPMENT, entities, now),
    reminders: eveReminders(events, new Date(now)),
    rate: RATE ? rateAlerts(rateDays(entities, RATE)) : undefined,
  }).map(chip)

  // every alert: the bar slides when they do not fit
  return <AlertBar alerts={alerts} />
}
