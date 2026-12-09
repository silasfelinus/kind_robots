import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { createArcadeSound, type ArcadeSound } from '~/utils/arcade/sound'
import { CHAOS_MOVE, CHAOS_MUSIC } from '~/utils/checkmateChaos/sound'
import { useCheckmateChaosSettingsStore } from '~/stores/checkmateChaosSettings'
import { useKindRadioStore } from '~/stores/kindRadioStore'

type Scene = keyof typeof CHAOS_MUSIC
const GESTURES = ['click', 'keydown', 'touchend'] as const

export const useCheckmateChaosSoundStore = defineStore(
  'checkmate-chaos-sound',
  () => {
    const settings = useCheckmateChaosSettingsStore()
    const radio = useKindRadioStore()
    const scene = ref<Scene>('menu')
    const musicActive = ref(false)
    const attached = ref(false)
    let engine: ArcadeSound | null = null
    let playing: Scene | null = null
    let hidden = false
    let resumeOnVisible = false

    function sync() {
      if (!attached.value) return
      radio.setGameMuted(!settings.preferences.music || hidden)
      const next =
        engine &&
        !hidden &&
        settings.preferences.music &&
        !radio.listening
          ? scene.value
          : null
      if (next === playing) return
      playing = next
      if (next) engine?.startMusic(CHAOS_MUSIC[next])
      else engine?.stopMusic()
      musicActive.value = next !== null
    }

    function unlock() {
      if (!attached.value || hidden) return
      if (!settings.preferences.effects && !settings.preferences.music) return
      engine ??= createArcadeSound()
      engine.unlock()
      sync()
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
        window.addEventListener(gesture, unlock, { capture: true, passive: true })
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

    function setScene(next: Scene) {
      scene.value = next
      sync()
    }

    function move() {
      if (attached.value && !hidden && settings.preferences.effects)
        engine?.playNotes(CHAOS_MOVE)
    }

    watch(
      () => [settings.preferences.music, radio.listening],
      sync,
    )
    return { attach, detach, setScene, move, musicActive }
  },
)
