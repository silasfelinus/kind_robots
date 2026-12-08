/**
 * Slime City's audio: the on/off choices (all sound, music, effects), saved on
 * this device, and the one synth every Slime City screen plays through. The
 * notes themselves live in `utils/slimeCity/sound.ts`; browsers keep audio
 * silent until the first tap or key press, so `attach()` waits for one.
 *
 * iPhone Safari starts audio only on a finished tap (touchend or click), never
 * on touchstart or pointerdown, and suspends it again after a call or a trip
 * to the home screen, so every gesture on a Slime City screen retries until
 * the synth is really running.
 *
 * Slime City Radio rides the same switches: a tuned station replaces the
 * chiptune loops, ALL SOUND and MUSIC silence it too, and effects still play
 * over it. Songs and scenes stream for every player, signed in or not (Silas,
 * 2026-12-08 PT); the audio element is primed on a tap so iPhone Safari lets
 * later tracks play. With no station the dial rests on CHIPTUNES (the loops)
 * or OFF (music off): two different choices.
 */
import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { createArcadeSound, type ArcadeSound } from '~/utils/arcade/sound'
import { useKindRadioStore } from '~/stores/kindRadioStore'
import {
  kindRadioFamilyStations,
  kindRadioStation,
} from '~/utils/kindRadio/stations'
import {
  radioAnnouncement,
  type RadioAnnouncement,
  type RadioIdle,
} from '~/utils/slimeCity/radio/tuner'
import {
  SLIME_MUSIC,
  parseSlimeAudioPrefs,
  slimeCueSequence,
  type SlimeAudioPrefs,
  type SlimeCue,
  type SlimeMusic,
} from '~/utils/slimeCity/sound'

const PREFS_KEY = 'kr-slime-city-audio-v1'

function readPrefs(): SlimeAudioPrefs {
  if (typeof window === 'undefined') return parseSlimeAudioPrefs(null)
  try {
    return parseSlimeAudioPrefs(
      JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? 'null'),
    )
  } catch {
    return parseSlimeAudioPrefs(null)
  }
}

function writePrefs(prefs: SlimeAudioPrefs): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // Storage can be disabled; the choice still holds for this visit.
  }
}

const UNLOCK_EVENTS = [
  'pointerdown',
  'pointerup',
  'touchend',
  'click',
  'keydown',
] as const

export const useSlimeCitySoundStore = defineStore('slimeCitySound', () => {
  const sound = ref(true)
  const music = ref(true)
  const effects = ref(true)
  const loaded = ref(false)
  const scene = ref<SlimeMusic | null>(null)
  const unlocked = ref(false)
  /** A fight is on and a boss is low: BATTLE gives way to SHOWDOWN. */
  const tense = ref(false)

  const radio = useKindRadioStore()
  const radioStations = computed(() => kindRadioFamilyStations('slime-city'))
  const radioEntries = computed(() =>
    radio.entries.filter((entry) =>
      radioStations.value.some((station) => station.id === entry.station),
    ),
  )
  const radioStation = computed(() =>
    radio.listening || radio.status !== 'idle' ? radio.tunedId : null,
  )
  const nowPlaying = computed(() => radio.nowPlaying)
  const radioStatus = computed(() => {
    if (radio.spotifyActive) return 'playing'
    if (radio.status === 'idle') return 'off'
    if (radio.status === 'empty' || radio.status === 'error')
      return 'unavailable'
    return radio.status
  })
  const announcement = ref<RadioAnnouncement | null>(null)
  let engine: ArcadeSound | null = null
  let playing: SlimeMusic | null = null
  let attached = 0
  let backgrounded = false
  let resumeStation: string | null = null
  let announceSeq = 0

  function announce(
    entry: typeof radio.nowPlaying,
    idle: RadioIdle = 'off',
  ): void {
    const station = entry ? kindRadioStation(entry.station) : null
    announcement.value = radioAnnouncement(++announceSeq, station, entry, idle)
  }

  function load(): void {
    if (loaded.value) return
    const prefs = readPrefs()
    sound.value = prefs.sound
    music.value = prefs.music
    effects.value = prefs.effects
    loaded.value = true
  }

  function save(): void {
    writePrefs({
      version: 1,
      sound: sound.value,
      music: music.value,
      effects: effects.value,
    })
  }

  function radioOn(): boolean {
    return Boolean(radioStation.value) && radioStatus.value !== 'unavailable'
  }

  function syncMusic(): void {
    if (attached > 0) {
      radio.setGameMuted(!sound.value || !music.value || backgrounded)
    }
    if (!engine) return
    const want =
      sound.value && music.value && !radioOn() && !backgrounded
        ? scene.value
        : null
    if (want === playing) return
    playing = want
    if (want) engine.startMusic(SLIME_MUSIC[want])
    else engine.stopMusic()
  }

  watch(
    () => [radio.status, radio.spotifyActive],
    () => {
      if (attached > 0) syncMusic()
    },
  )
  watch(nowPlaying, (entry) => {
    if (attached > 0 && entry) announce(entry)
  })

  function running(): boolean {
    return engine?.context()?.state === 'running'
  }

  /** Tune the shared player or choose either local music idle mode. */
  function tuneRadio(
    station: string | null,
    idle: RadioIdle = 'chiptunes',
  ): void {
    load()
    radio.initialize()
    if (station || idle === 'chiptunes') {
      if (!sound.value) setSound(true)
      if (!music.value) setMusic(true)
    } else if (music.value) setMusic(false)
    if (station) radio.tune(station)
    else {
      radio.stop()
      announce(null, idle)
    }
    syncMusic()
  }

  const radioIdle = computed<RadioIdle | null>(() => {
    if (radioStation.value) return null
    return sound.value && music.value ? 'chiptunes' : 'off'
  })

  async function loadRadio(): Promise<boolean> {
    radio.initialize()
    return radio.refreshEntries()
  }

  async function openRadio(): Promise<boolean> {
    return loadRadio()
  }

  function skipRadio(): void {
    if (radioStation.value) radio.skip()
  }

  /** Native lifecycle pauses playback and resumes only the interrupted station. */
  function setBackgrounded(hidden: boolean): void {
    if (backgrounded === hidden) return
    backgrounded = hidden
    const ctx = engine?.context()
    if (hidden) {
      resumeStation =
        radio.listening && !radio.spotifyActive ? radio.tunedId : null
      if (radio.spotifyActive) radio.stop()
      else if (radio.listening) radio.pause()
      if (ctx?.state === 'running') void ctx.suspend()
      syncMusic()
      return
    }
    if (ctx?.state === 'suspended') void ctx.resume()
    syncMusic()
    if (
      resumeStation === radio.tunedId &&
      radio.status === 'paused' &&
      sound.value &&
      music.value
    ) {
      radio.resume()
    }
    resumeStation = null
  }

  /** A gesture: start or resume the synth until it is really running. */
  function unlock(): void {
    if (typeof window === 'undefined' || running()) return
    engine ??= createArcadeSound()
    engine.unlock()
    const ctx = engine.context()
    if (ctx && !ctx.onstatechange)
      ctx.onstatechange = () => {
        unlocked.value = ctx.state === 'running'
      }
    unlocked.value = running()
    syncMusic()
  }

  /** A Slime City screen mounted: load the choices and listen for gestures. */
  function attach(): void {
    load()
    attached += 1
    if (typeof window === 'undefined') return
    if (attached === 1) {
      radio.initialize()
      radio.followRoute('/play/slime-city', {})
      syncMusic()
    }
    for (const name of UNLOCK_EVENTS)
      window.addEventListener(name, unlock, { capture: true, passive: true })
  }

  /** The last Slime City screen left: silence and release the synth. */
  function detach(): void {
    attached = Math.max(0, attached - 1)
    if (attached > 0) return
    scene.value = null
    tense.value = false
    playing = null
    engine?.dispose()
    engine = null
    unlocked.value = false
    radio.setGameMuted(false)
    resumeStation = null
    if (typeof window !== 'undefined')
      for (const name of UNLOCK_EVENTS)
        window.removeEventListener(name, unlock, true)
  }

  /** Which loop the current screen wants; null is silence. */
  function setScene(next: SlimeMusic | null): void {
    scene.value = next
    syncMusic()
  }

  /** Play effect cues in order (nothing while sound or effects are off). */
  function cue(cues: SlimeCue | readonly SlimeCue[]): void {
    if (!engine || !sound.value || !effects.value) return
    const list = typeof cues === 'string' ? [cues] : cues
    if (list.length) engine.playNotes(slimeCueSequence(list))
  }

  function setTense(value: boolean): void {
    tense.value = value
  }

  function setSound(value: boolean): void {
    load()
    sound.value = value
    save()
    syncMusic()
  }
  function setMusic(value: boolean): void {
    load()
    music.value = value
    save()
    syncMusic()
  }
  function setEffects(value: boolean): void {
    load()
    effects.value = value
    save()
  }
  function toggleSound(): void {
    setSound(!sound.value)
    if (sound.value) cue('select')
  }

  return {
    sound,
    music,
    effects,
    loaded,
    scene,
    unlocked,
    tense,
    radioStation,
    radioStations,
    radioEntries,
    nowPlaying,
    announcement,
    radioStatus,
    radioIdle,
    tuneRadio,
    setBackgrounded,
    openRadio,
    skipRadio,
    loadRadio,
    attach,
    detach,
    unlock,
    setScene,
    setTense,
    cue,
    setSound,
    setMusic,
    setEffects,
    toggleSound,
  }
})
