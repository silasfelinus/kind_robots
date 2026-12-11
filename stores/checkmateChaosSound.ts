import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { createArcadeSound } from '~/utils/arcade/sound'
import {
  createArcadeSoundtrack,
  type ArcadeSoundtrack,
} from '~/utils/arcade/soundtrackMixer'
import {
  CHAOS_CUES,
  chaosMusicLoop,
  type ChaosCue,
  type ChaosMusicScene,
} from '~/utils/checkmateChaos/sound'
import { chaosAudioMix } from '~/utils/checkmateChaos/settings'
import { useCheckmateChaosSettingsStore } from '~/stores/checkmateChaosSettings'
import { useKindRadioStore } from '~/stores/kindRadioStore'

const GESTURES = ['click', 'keydown', 'touchend'] as const

export const useCheckmateChaosSoundStore = defineStore(
  'checkmate-chaos-sound',
  () => {
    const settings = useCheckmateChaosSettingsStore()
    const radio = useKindRadioStore()
    const scene = ref<ChaosMusicScene>('menu')
    const musicActive = ref(false)
    const attached = ref(false)
    let engine: ArcadeSoundtrack | null = null
    let playing: ChaosMusicScene | null = null
    let hidden = false
    let resumeOnVisible = false

    function sync() {
      if (!attached.value) return
      radio.setGameMuted(!settings.preferences.music || hidden)
      const next =
        engine && !hidden && settings.preferences.music && !radio.listening
          ? scene.value
          : null
      if (next === playing) return
      playing = next
      if (next) engine?.startMusic(chaosMusicLoop(next))
      else engine?.stopCabinetMusic()
      musicActive.value = next !== null
    }

    function unlock() {
      if (!attached.value || hidden) return
      if (!settings.preferences.effects && !settings.preferences.music) return
      engine ??= createArcadeSoundtrack(createArcadeSound(), {
        game: 'checkmate-chaos',
        assets: [],
      })
      engine.unlock()
      applyMix()
      sync()
    }

    function applyMix() {
      engine?.setMix(chaosAudioMix(settings.preferences))
    }

    function visibility() {
      hidden = document.hidden
      const context = engine?.context()
      if (hidden) {
        resumeOnVisible = context?.state === 'running'
        if (resumeOnVisible) void context?.suspend().catch(() => undefined)
      } else if (resumeOnVisible) {
        resumeOnVisible = false
        void context?.resume().catch(() => undefined)
      }
      sync()
    }

    function attach() {
      if (!import.meta.client || attached.value) return
      hidden = document.hidden
      attached.value = true
      for (const gesture of GESTURES)
        window.addEventListener(gesture, unlock, {
          capture: true,
          passive: true,
        })
      document.addEventListener('visibilitychange', visibility)
      sync()
    }

    function detach() {
      if (!attached.value) return
      attached.value = false
      for (const gesture of GESTURES)
        window.removeEventListener(gesture, unlock, true)
      document.removeEventListener('visibilitychange', visibility)
      engine?.dispose()
      engine = null
      playing = null
      resumeOnVisible = false
      musicActive.value = false
      radio.setGameMuted(false)
    }

    function setScene(next: ChaosMusicScene) {
      scene.value = next
      sync()
    }

    function cue(name: ChaosCue) {
      if (
        attached.value &&
        !hidden &&
        settings.preferences.effects &&
        settings.preferences.effectsVolume > 0
      )
        engine?.playNotes(CHAOS_CUES[name])
    }

    function move() {
      cue('move')
    }

    watch(() => [settings.preferences.music, radio.listening], sync)
    watch(
      () => [
        settings.preferences.music,
        settings.preferences.effects,
        settings.preferences.musicVolume,
        settings.preferences.effectsVolume,
      ],
      applyMix,
    )
    function musicStatus() {
      return {
        scene: scene.value,
        source: engine?.musicSource ?? 'silent',
      }
    }

    return {
      attach,
      detach,
      setScene,
      move,
      cue,
      musicActive,
      musicStatus,
    }
  },
)
