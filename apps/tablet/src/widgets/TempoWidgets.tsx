import { TempoCard, TempoStrip, type TempoDay, type TempoTone } from '@paddock/ui'
import { tempoDays, type TempoColor, type TempoDays } from '@paddock/core'
import { useShallow } from 'zustand/react/shallow'
import { config } from '../config'
import { t } from '../i18n'
import { useHass } from '../stores/hass.store'

const tone = (c: TempoColor | null): TempoTone => c ?? 'unknown'
const colorName = (c: TempoColor | null) => t(c ? `energy.tempo.${c}` : 'energy.tempo.unknown')

/** Today's and tomorrow's colours from `energy.tempo` (call only when it is set). */
function useTempo(): { days: TempoDays; today: TempoDay; tomorrow?: TempoDay } {
  const cfg = config.energy!.tempo!
  const ids = [cfg.today, cfg.tomorrow, cfg.remaining?.blue, cfg.remaining?.white, cfg.remaining?.red]
  const found = useHass(useShallow((s) => ids.map((id) => (id ? s.entities[id] : undefined))))
  const entities = Object.fromEntries(found.filter((e) => !!e).map((e) => [e!.entity_id, e!]))
  const days = tempoDays(entities, cfg)
  return {
    days,
    today: { caption: t('energy.tempo.today'), label: colorName(days.today), tone: tone(days.today) },
    tomorrow: cfg.tomorrow ? { caption: t('energy.tempo.tomorrow'), label: colorName(days.tomorrow), tone: tone(days.tomorrow) } : undefined,
  }
}

/** Energy page: the colours and the days left in the season. */
export function TempoCardWidget() {
  const { days, today, tomorrow } = useTempo()
  const remaining = (['red', 'white', 'blue'] as const)
    .filter((c) => days.remaining[c] !== undefined)
    .map((c) => ({ tone: c as TempoTone, label: t(`energy.tempo.left.${c}`, { n: days.remaining[c]! }) }))
  return <TempoCard title={t('energy.tempo.title')} today={today} tomorrow={tomorrow} remaining={remaining} />
}

/** Side panel (`sidebar.tempo`): today and tomorrow, small. */
export function TempoStripWidget() {
  const { today, tomorrow } = useTempo()
  return <TempoStrip title={t('energy.tempo.title')} days={tomorrow ? [today, tomorrow] : [today]} />
}
