import { QuickAction } from '@paddock/ui'
import { bulkCovers, countLit, isOpen, pauseCall, type HeatingAction, type HomeActionConfig } from '@paddock/core'
import { config } from '../config'
import { ha } from '../ha'
import { t } from '../i18n'
import { cinema, useCinema } from '../stores/cinema.store'
import { moveCovers, useCoverList } from '../stores/covers.store'
import { useEntity } from '../stores/hass.store'
import { createHold } from '../stores/hold'
import { useLightList, useLights } from '../stores/lights.store'
import { useMusicPlayer } from '../stores/music.store'
import { heating, useHeatingActions, useStarted } from '../stores/heating.store'
import { GateQuickWidget } from './GateQuickWidget'
import { HeatingActionWidget } from './HeatingWidgets'

/** Heating buttons flagged `home: true`: they fill the free places of the row (4 in all). */
const GATE = config.home.gate?.place === 'quick'
const HEATING = (config.heating?.actions ?? []).filter((a) => a.home)

/** Buttons of `home.actions`: always there, before the others. */
const ACTIONS = config.home.actions ?? []
const CLOSE_COVERS = config.home.closeCovers !== false

/** A light, a switch, a script… of `home.actions`. */
function HomeAction({ cfg, action }: { cfg: HomeActionConfig; action: HeatingAction }) {
  const started = useStarted(cfg.entity)
  const plain = action.kind === 'toggle' ? t(action.active ? 'quick.on' : 'quick.off') : t(action.active ? 'heating.running' : 'heating.run')
  const detail = !action.available ? t('heating.unavailable') : started ? t('heating.started') : (cfg.detail ?? plain)
  return <QuickAction icon={cfg.icon} label={cfg.name} detail={detail} state={started ? 'done' : action.active ? 'active' : 'idle'} onPress={() => action.available && heating.press(cfg, action)} />
}

/** Green "done" check for 1.8 s after a press. */
const done = createHold<boolean>()

export function QuickActionsWidget() {
  const lights = useLightList(config.lighting.lights)
  const covers = bulkCovers(useCoverList())
  const lit = lights.filter((l) => l.on && l.available).map((l) => l.id)
  const cine = useCinema(lit)
  const video = useEntity(config.home.cinema?.player?.media)
  const musicPlayer = useMusicPlayer()
  const offDone = done.useValue('off')
  const coversDone = done.useValue('covers')

  const devicesOn = countLit(lights) + (cine?.steps.projector ? 1 : 0) + (cine?.steps.amplifier ? 1 : 0)
  const openCovers = covers.filter(isOpen).length

  function allOff() {
    useLights.getState().allOff(lights)
    if (cine?.on) cinema.toggle(cine)
    else {
      if (cine?.steps.amplifier) cinema.amplifierOff()
      if (cine?.steps.projector) cinema.projectorOff()
    }
    if (video?.state === 'playing') ha.call(pauseCall(video.entity_id))
    if (musicPlayer.player?.state === 'playing') ha.call(pauseCall(musicPlayer.player.entity))
    done.hold('off', true, 1800)
  }

  // nothing it could turn off: no lights, no cinema, no music
  const canTurnOff = lights.length > 0 || !!config.home.cinema || !!config.music
  const heatingActions = useHeatingActions(HEATING)
  const homeActions = useHeatingActions(ACTIONS)
  const free = 4 - ACTIONS.length - (canTurnOff ? 1 : 0) - (CLOSE_COVERS ? 1 : 0) - (GATE ? 1 : 0) - (cine ? 1 : 0)

  return (
    <>
      {ACTIONS.map((a, i) => (
        <HomeAction key={a.entity} cfg={a} action={homeActions[i]} />
      ))}
      {canTurnOff && (
        <QuickAction
          icon="power_settings_new"
          label={t('quick.allOff')}
          detail={offDone ? t('quick.done') : devicesOn ? t('quick.devicesOn', { n: devicesOn }) : t('quick.nothingOn')}
          state={offDone ? 'done' : devicesOn ? 'ready' : 'quiet'}
          onPress={allOff}
        />
      )}
      {CLOSE_COVERS && (
        <QuickAction
          icon="blinds_closed"
          label={t('quick.closeCovers')}
          detail={coversDone ? t('quick.done') : openCovers ? t('quick.coversOpen', { n: openCovers }) : t('quick.allClosed')}
          state={coversDone ? 'done' : openCovers ? 'ready' : 'quiet'}
          onPress={() => {
            moveCovers(covers, 'down')
            done.hold('covers', true, 1800)
          }}
        />
      )}
      {GATE && <GateQuickWidget />}
      {cine && (
        <QuickAction
          icon="movie"
          label={t('quick.cinema')}
          detail={cine.status === 'on' ? t('quick.cinemaOn') : cine.status === 'starting' ? t('quick.cinemaStarting') : t('quick.cinemaIdle')}
          state={cine.status === 'off' ? 'idle' : 'active'}
          onPress={() => cinema.toggle(cine)}
        />
      )}
      {HEATING.slice(0, Math.max(0, free)).map((a, i) => (
        <HeatingActionWidget key={a.entity} cfg={a} action={heatingActions[i]} quick />
      ))}
    </>
  )
}
