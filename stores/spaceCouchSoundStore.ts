/**
 * Space Couch's audio (conductor game-of-captains t-046): the music/effects
 * mix saved on this device, and the one `CouchSound` player every Space Couch
 * screen shares. The Playbook Kit's Sound setting is the master switch; the
 * notes and cue rules live in `utils/gameOfCaptains/sound.ts`. Browsers keep
 * audio silent until a tap or key press, so `unlock()` is called from one.
 *
 * Kind Radio rides along: while a station is playing (or loading, or the
 * Spotify embed is on) the lounge score steps aside so the two never overlap,
 * and returns when the radio stops. Sound off (the kit setting or the title
 * screen's mute button) silences the radio too, without changing its volume.
 */
import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useKindRadioStore } from '~/stores/kindRadioStore'
import {
  COUCH_MIX_KEY,
  CouchSound,
  parseCouchMix,
  type CouchCue,
  type CouchMix,
  type CouchMood,
} from '~/utils/gameOfCaptains/sound'

function readMix(): CouchMix {
  if (typeof window === 'undefined') return parseCouchMix(null)
  try {
    return parseCouchMix(window.localStorage.getItem(COUCH_MIX_KEY))
  } catch {
    return parseCouchMix(null)
  }
}

function writeMix(mix: CouchMix): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(COUCH_MIX_KEY, JSON.stringify(mix))
  } catch {
    // Storage can be disabled; the mix still holds for this visit.
  }
}

export const useSpaceCouchSoundStore = defineStore('spaceCouchSound', () => {
  const mix = ref<CouchMix>(readMix())
  const unlocked = ref(false)
  const enabled = ref(true)
  const radio = useKindRadioStore()
  let player: CouchSound | null = null
  let attached = false

  function engine(): CouchSound | null {
    if (typeof window === 'undefined') return null
    if (!player) {
      player = new CouchSound()
      player.setMix(mix.value)
      player.setEnabled(enabled.value)
      player.setYieldToRadio(radio.listening)
    }
    return player
  }

  watch(
    () => radio.listening,
    (listening) => player?.setYieldToRadio(listening),
  )

  function syncRadio(): void {
    if (attached) radio.setGameMuted(!enabled.value)
  }

  /** The Space Couch page is on screen; its Sound switch now gates the radio. */
  function attach() {
    attached = true
    syncRadio()
  }

  function setMix(next: Partial<CouchMix>) {
    mix.value = parseCouchMix(JSON.stringify({ ...mix.value, ...next }))
    writeMix(mix.value)
    engine()?.setMix(mix.value)
  }

  function unlock() {
    const p = engine()
    if (!p) return
    p.unlock()
    unlocked.value = p.unlocked
  }

  function setEnabled(on: boolean) {
    enabled.value = on
    player?.setEnabled(on)
    syncRadio()
  }

  function setMood(mood: CouchMood) {
    engine()?.setMood(mood)
  }

  function play(cues: readonly CouchCue[]) {
    if (cues.length) engine()?.play(cues)
  }

  function setHidden(hidden: boolean) {
    player?.setHidden(hidden)
  }

  function stop() {
    player?.dispose()
    player = null
    unlocked.value = false
    if (attached) radio.setGameMuted(false)
    attached = false
  }

  return {
    mix,
    unlocked,
    enabled,
    attach,
    setMix,
    unlock,
    setEnabled,
    setMood,
    play,
    setHidden,
    stop,
  }
})
