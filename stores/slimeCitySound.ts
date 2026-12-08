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
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { createArcadeSound, type ArcadeSound } from '~/utils/arcade/sound'
import { useUserStore } from '~/stores/userStore'
import {
  RADIO_TUNER_KEY,
  nextRadioIndex,
  parseRadioTuning,
  radioAnnouncement,
  radioRotation,
  radioVolume,
  type RadioAnnouncement,
  type RadioIdle,
  type TunerEntry,
  type TunerStation,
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

function readTuning(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return parseRadioTuning(
      JSON.parse(window.localStorage.getItem(RADIO_TUNER_KEY) ?? 'null'),
    )
  } catch {
    return null
  }
}

function writeTuning(station: string | null): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(RADIO_TUNER_KEY, JSON.stringify({ station }))
  } catch {
    // Storage can be disabled; the dial still holds for this visit.
  }
}

/** A silent clip played on a tap so iPhone Safari trusts the audio element. */
const SILENT_WAV =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='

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

  /** Tuned radio station id, or null for the chiptune loops. */
  const radioStation = ref<string | null>(null)
  const radioStations = ref<TunerStation[]>([])
  const radioEntries = ref<TunerEntry[]>([])
  const nowPlaying = ref<TunerEntry | null>(null)
  /** off, loading, playing, paused, or unavailable (nothing on the air). */
  const radioStatus = ref<
    'off' | 'loading' | 'playing' | 'paused' | 'unavailable'
  >('off')
  /** The temporary now-playing card: set when a pick or skip starts a track. */
  const announcement = ref<RadioAnnouncement | null>(null)

  let engine: ArcadeSound | null = null
  let playing: SlimeMusic | null = null
  let attached = 0
  let radioAudio: HTMLAudioElement | null = null
  let radioPrimed = false
  let backgrounded = false
  let radioUrl: string | null = null
  let radioIndex = -1
  let radioTurn = 0
  let radioFailures = 0
  let radioLoad: Promise<boolean> | null = null
  let announceNext = false
  let announceSeq = 0

  function announce(entry: TunerEntry | null, idle: RadioIdle = 'off'): void {
    const station = entry
      ? (radioStations.value.find((item) => item.id === entry.station) ?? null)
      : null
    announcement.value = radioAnnouncement(++announceSeq, station, entry, idle)
  }

  function load(): void {
    if (loaded.value) return
    const prefs = readPrefs()
    sound.value = prefs.sound
    music.value = prefs.music
    effects.value = prefs.effects
    radioStation.value = readTuning()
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
    syncRadio()
    if (!engine) return
    const want = sound.value && music.value && !radioOn() ? scene.value : null
    if (want === playing) return
    playing = want
    if (want) engine.startMusic(SLIME_MUSIC[want])
    else engine.stopMusic()
  }

  function running(): boolean {
    return engine?.context()?.state === 'running'
  }

  // ------------------------------------------------------------- radio

  function radioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined')
      return null
    if (radioAudio) return radioAudio
    const audio = new Audio()
    audio.preload = 'auto'
    audio.addEventListener('ended', () => {
      if (audio.src.startsWith('data:')) return
      radioFailures = 0
      void playNextOnRadio()
    })
    audio.addEventListener('error', () => {
      if (!audio.src || audio.src.startsWith('data:')) return
      radioFailures += 1
      if (radioFailures >= 3) {
        radioStatus.value = 'unavailable'
        syncMusic()
      } else void playNextOnRadio()
    })
    radioAudio = audio
    return audio
  }

  /** Inside a tap: play a silent clip once so later tracks may start. */
  function primeRadio(force = false): void {
    if (radioPrimed || (!force && !radioStation.value)) return
    const audio = radioElement()
    if (!audio) return
    radioPrimed = true
    if (!audio.src) {
      audio.src = SILENT_WAV
      void audio.play().catch(() => {
        radioPrimed = false
      })
    }
  }

  function authHeaders(): Record<string, string> {
    const user = useUserStore()
    const token = user.token || user.user?.token || ''
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  /** Fetch the dial once per visit; false when the player cannot listen. */
  function loadRadio(): Promise<boolean> {
    radioLoad ??= (async () => {
      try {
        const res = await fetch('/api/slime-radio/tune', {
          headers: authHeaders(),
        })
        const body = res.ok ? await res.json() : null
        const data = body?.data
        radioStations.value = Array.isArray(data?.stations) ? data.stations : []
        radioEntries.value = Array.isArray(data?.entries) ? data.entries : []
        return radioEntries.value.length > 0
      } catch {
        return false
      }
    })().then((ok) => {
      if (!ok) {
        radioLoad = null
        radioStatus.value = 'unavailable'
      }
      return ok
    })
    return radioLoad
  }

  function releaseRadioUrl(): void {
    if (radioUrl) URL.revokeObjectURL(radioUrl)
    radioUrl = null
  }

  function setMediaSession(entry: TunerEntry): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator))
      return
    try {
      const station = radioStations.value.find((s) => s.id === entry.station)
      navigator.mediaSession.metadata = new MediaMetadata({
        title: entry.title,
        artist: entry.artist,
        album: station
          ? `${station.name} · ${station.dial}`
          : 'Slime City Radio',
      })
      navigator.mediaSession.setActionHandler('nexttrack', () => skipRadio())
    } catch {
      // Media Session is a nicety; the radio plays without it.
    }
  }

  /** Advance the tuned station's rotation and start the next entry. */
  async function playNextOnRadio(): Promise<void> {
    const turn = ++radioTurn
    if (!(await loadRadio())) {
      syncMusic()
      return
    }
    if (turn !== radioTurn) return
    const rotation = radioRotation(radioEntries.value, radioStation.value)
    if (!rotation.length) {
      radioStatus.value = 'unavailable'
      syncMusic()
      return
    }
    radioIndex = nextRadioIndex(
      rotation.length,
      radioIndex,
      Math.floor(Math.random() * rotation.length),
    )
    const entry = rotation[radioIndex]
    if (!entry) return
    radioStatus.value = 'loading'
    nowPlaying.value = entry
    if (announceNext) {
      announceNext = false
      announce(entry)
    }
    try {
      const res = await fetch(`/api/slime-radio/${entry.id}/audio`, {
        headers: authHeaders(),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const blob = await res.blob()
      if (turn !== radioTurn) return
      const audio = radioElement()
      if (!audio) return
      releaseRadioUrl()
      radioUrl = URL.createObjectURL(blob)
      audio.src = radioUrl
      audio.volume = radioVolume(entry.kind)
      setMediaSession(entry)
      radioStatus.value = 'paused'
      // A refused play() (no tap yet) waits for the next gesture; it is not
      // a broken track.
      if (wantRadio())
        await audio.play().then(
          () => {
            if (turn === radioTurn) radioStatus.value = 'playing'
          },
          () => undefined,
        )
    } catch {
      if (turn !== radioTurn) return
      radioFailures += 1
      if (radioFailures >= 3) {
        radioStatus.value = 'unavailable'
        syncMusic()
      } else void playNextOnRadio()
    }
  }

  function wantRadio(): boolean {
    return (
      attached > 0 && !backgrounded && sound.value && music.value && radioOn()
    )
  }

  /** Play or pause the radio to match the switches and the dial. */
  function syncRadio(): void {
    if (typeof window === 'undefined') return
    if (!wantRadio()) {
      radioAudio?.pause()
      if (radioStatus.value !== 'unavailable')
        radioStatus.value = radioStation.value ? 'paused' : 'off'
      return
    }
    if (radioStatus.value === 'loading') return
    if (
      radioAudio &&
      radioUrl &&
      nowPlaying.value?.station === radioStation.value
    ) {
      void radioAudio
        .play()
        .then(() => {
          radioStatus.value = 'playing'
        })
        .catch(() => {
          radioStatus.value = 'paused'
        })
      return
    }
    void playNextOnRadio()
  }

  /**
   * Tune the dial. A station or CHIPTUNES turns sound and music on; OFF (no
   * station, idle 'off') turns music off and leaves effects alone.
   */
  function tuneRadio(
    station: string | null,
    idle: RadioIdle = 'chiptunes',
  ): void {
    radioStation.value = station
    writeTuning(station)
    radioIndex = -1
    radioFailures = 0
    radioTurn += 1
    nowPlaying.value = null
    releaseRadioUrl()
    radioAudio?.pause()
    radioStatus.value = station ? 'paused' : 'off'
    announceNext = Boolean(station)
    if (!station) announce(null, idle)
    if (station) primeRadio()
    if (station || idle === 'chiptunes') {
      if (!sound.value) setSound(true)
      if (!music.value) setMusic(true)
    } else if (music.value) setMusic(false)
    syncMusic()
  }

  /** With no station tuned: are the chiptunes playing, or is it off? */
  const radioIdle = computed<RadioIdle | null>(() => {
    if (radioStation.value) return null
    return sound.value && music.value ? 'chiptunes' : 'off'
  })

  /** The radio panel opened: prime inside the tap, then fetch the dial. */
  async function openRadio(): Promise<boolean> {
    primeRadio(true)
    const ok = await loadRadio()
    if (!ok) syncMusic()
    return ok
  }

  function skipRadio(): void {
    if (!radioStation.value) return
    radioFailures = 0
    announceNext = true
    void playNextOnRadio()
  }

  /** The native app went to the background (true) or came back (false). */
  function setBackgrounded(hidden: boolean): void {
    if (backgrounded === hidden) return
    backgrounded = hidden
    const ctx = engine?.context()
    if (hidden) {
      radioAudio?.pause()
      if (ctx?.state === 'running') void ctx.suspend()
      return
    }
    if (ctx?.state === 'suspended') void ctx.resume()
    syncMusic()
  }

  /** A gesture: start or resume the synth until it is really running. */
  function unlock(): void {
    primeRadio()
    if (radioStatus.value === 'paused') syncRadio()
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
    if (attached === 1 && radioStation.value) {
      announceNext = true
      syncRadio()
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
    radioTurn += 1
    radioAudio?.pause()
    releaseRadioUrl()
    radioAudio = null
    radioPrimed = false
    radioIndex = -1
    nowPlaying.value = null
    if (radioStatus.value !== 'unavailable') radioStatus.value = 'off'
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
    sound.value = value
    save()
    syncMusic()
  }
  function setMusic(value: boolean): void {
    music.value = value
    save()
    syncMusic()
  }
  function setEffects(value: boolean): void {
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
