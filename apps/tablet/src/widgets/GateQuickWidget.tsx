import { QuickAction } from '@paddock/ui'
import { isMoving, minutesOpen } from '@paddock/core'
import { config } from '../config'
import { t } from '../i18n'
import { useMinute } from '../stores/clock.store'
import { pressGate, useGate } from '../stores/gate.store'
import { createHold } from '../stores/hold'

/** First press on a closed gate: armed for a few seconds, a second press opens it. */
const armed = createHold<boolean>()

/**
 * The gate as a quick action (`home.gate.place: quick`). A button in the bottom row is easy to brush
 * against: opening takes a second press within 4 s, closing only one.
 */
export function GateQuickWidget() {
  const gate = useGate()
  const now = useMinute() * 60000
  const isArmed = armed.useValue('gate') === true
  if (!gate) return null
  const moving = isMoving(gate)
  const open = gate.state === 'open'
  const minutes = minutesOpen(gate, now)

  const detail = !gate.available
    ? t('gate.offline')
    : gate.sent
      ? t('gate.sent')
      : moving
        ? t(`gate.${gate.state}`)
        : isArmed
          ? t('gate.confirmOpen')
          : open
            ? `${t('gate.open')} · ${minutes ? t('gate.since', { n: minutes }) : t('gate.justNow')} · ${t('gate.tapToClose')}`
            : t('gate.closed')

  function press() {
    if (!gate || !gate.available || gate.sent || moving) return
    if (gate.state === 'closed' && !isArmed) return armed.hold('gate', true, 4000)
    armed.hold('gate', false, 1)
    pressGate(gate)
  }

  return (
    <QuickAction
      icon={gate.state === 'closed' ? 'garage_door' : 'garage_door_open'}
      label={config.home.gate!.name}
      detail={detail}
      state={open || moving || isArmed ? 'active' : 'idle'}
      onPress={press}
    />
  )
}
