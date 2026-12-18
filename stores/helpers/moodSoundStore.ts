import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  parseAudioMix,
  type AudioMix,
  type MoodScoreSound,
} from '~/utils/moodScoreSound'

type MoodSoundOptions<Mood extends string, Cue extends string> = {
  storageKey: string
  defaults: Readonly<AudioMix>
  initialMood: Mood
  create: () => MoodScoreSound<Mood, Cue>
}

function readMix(key: string, defaults: Readonly<AudioMix>): AudioMix {
  if (typeof window === 'undefined') return { ...defaults }
  try {
    return parseAudioMix(window.localStorage.getItem(key), defaults)
  } catch {
    return { ...defaults }
  }
}

function persistMix(key: string, mix: AudioMix): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(mix))
  } catch {
    // Private browsing can disable storage; keep the current session's mix.
  }
}

/** One gesture-unlocked, route-scoped mood-score player per game. */
export function defineMoodSoundStore<Mood extends string, Cue extends string>(
  id: string,
  { storageKey, defaults, initialMood, create }: MoodSoundOptions<Mood, Cue>,
) {
  return defineStore(id, () => {
    const mix = ref<AudioMix>(readMix(storageKey, defaults))
    const unlocked = ref(false)
    const enabled = ref(true)
    const mood = ref(initialMood)
    let player: MoodScoreSound<Mood, Cue> | null = null

    function engine(): MoodScoreSound<Mood, Cue> {
      if (!player) {
        player = create()
        player.setMix(mix.value)
        player.setEnabled(enabled.value)
        player.setMood(mood.value as Mood)
      }
      return player
    }

    function loadMix(): void {
      mix.value = readMix(storageKey, defaults)
      player?.setMix(mix.value)
    }

    function setMix(patch: Partial<AudioMix>): void {
      mix.value = parseAudioMix({ ...mix.value, ...patch }, defaults)
      persistMix(storageKey, mix.value)
      player?.setMix(mix.value)
    }

    function resetMix(): void {
      setMix({ ...defaults })
    }

    function unlock(): void {
      if (typeof window === 'undefined') return
      unlocked.value = engine().unlock()
    }

    function setEnabled(on: boolean): void {
      enabled.value = on
      player?.setEnabled(on)
    }

    function setMood(next: Mood): void {
      mood.value = next as typeof mood.value
      player?.setMood(next)
    }

    function play(cues: readonly Cue[]): void {
      if (cues.length) player?.play(cues)
    }

    function setHidden(hidden: boolean): void {
      player?.setHidden(hidden)
    }

    function stop(): void {
      player?.dispose()
      player = null
      unlocked.value = false
    }

    return {
      mix,
      unlocked,
      enabled,
      mood,
      loadMix,
      setMix,
      resetMix,
      unlock,
      setEnabled,
      setMood,
      play,
      setHidden,
      stop,
    }
  })
}
