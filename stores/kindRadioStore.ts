// /stores/kindRadioStore.ts
//
// Kind Radio (conductor kind-radio): the site-wide radio in the header. The
// dial starts on the page's game-family station (or the listener's remembered
// or pinned choice), never plays until the listener presses play, and keeps
// playing across navigation. Generated stations play finished radio studio
// entries; the Spotify station plays in Spotify's own embed. Slime City
// shares this player while retaining local synth and effects preferences.

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'
import {
  KIND_RADIO_FAMILIES,
  KIND_RADIO_STATIONS,
  kindRadioFamily,
  kindRadioFamilyStations,
  kindRadioStation,
  type KindRadioStation,
} from '~/utils/kindRadio/stations'
import {
  emptyKindRadioPrefs,
  KIND_RADIO_HOUSE,
  KIND_RADIO_KEY,
  kindRadioDefaultStation,
  kindRadioFamilyForRoute,
  migrateSlimeRadioTuning,
  parseKindRadioPrefs,
  pinKindRadioStation,
  rememberKindRadioStation,
  type KindRadioPrefs,
} from '~/utils/kindRadio/tuning'
import { kindRadioArtUrl, kindRadioWorldKey } from '~/utils/kindRadio/art'
import { radioReadinessByStation } from '~/utils/kindRadio/readiness'
import {
  spotifyCard as spotifyEmbedCard,
  type KindRadioSpotifyCard,
} from '~/utils/kindRadio/spotify'
import {
  nextRadioIndex,
  radioRotation,
  radioVolume,
  RADIO_TUNER_KEY,
  type TunerEntry,
} from '~/utils/slimeCity/radio/tuner'

export type KindRadioStatus =
  'idle' | 'loading' | 'playing' | 'paused' | 'empty' | 'error'

const SILENT_WAV =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='

export const useKindRadioStore = defineStore('kindRadio', () => {
  const prefs = ref<KindRadioPrefs>(emptyKindRadioPrefs())
  const routeFamily = ref(KIND_RADIO_HOUSE)
  const tunedId = ref('kind-fm')
  const status = ref<KindRadioStatus>('idle')
  const entries = ref<TunerEntry[]>([])
  const entriesLoaded = ref(false)
  const nowPlaying = ref<TunerEntry | null>(null)
  const panelOpen = ref(false)
  const gameMuted = ref(false)
  const spotifyActive = ref(false)
  const initialized = ref(false)
  /** Painted art: art key (station id or world-<family>) to ArtImage id. */
  const art = ref<Record<string, number>>({})

  let audio: HTMLAudioElement | null = null
  let audioUrl: string | null = null
  let rotationIndex = -1
  let turn = 0
  let failures = 0
  let entriesLoad: Promise<boolean> | null = null
  let artLoad: Promise<void> | null = null

  const tuned = computed<KindRadioStation | null>(() =>
    kindRadioStation(tunedId.value),
  )
  const localFamily = computed(() => kindRadioFamily(routeFamily.value))
  const localStation = computed(() =>
    kindRadioStation(kindRadioDefaultStation(routeFamily.value, prefs.value)),
  )
  const pinnedId = computed(() => prefs.value.everywhere)
  const stationReadiness = computed(() =>
    radioReadinessByStation(entries.value),
  )
  const onAir = computed(
    () =>
      new Set(
        KIND_RADIO_STATIONS.filter(
          (station) => stationReadiness.value[station.id]?.playable,
        ).map((station) => station.id),
      ),
  )
  const families = computed(() => {
    const local = routeFamily.value
    return [...KIND_RADIO_FAMILIES]
      .sort((a, b) => Number(b.id === local) - Number(a.id === local))
      .map((family) => ({
        family,
        local: family.id === local,
        stations: kindRadioFamilyStations(family.id),
      }))
  })
  const active = computed(
    () => status.value === 'playing' || status.value === 'loading',
  )
  const listening = computed(() => active.value || spotifyActive.value)
  const spotifyCard = computed<KindRadioSpotifyCard | null>(() => {
    const station = tuned.value
    if (station?.source !== 'spotify' || !station.spotifyPlaylist) return null
    return spotifyEmbedCard(station.spotifyPlaylist)
  })

  function readPrefs(): KindRadioPrefs {
    if (typeof window === 'undefined') return emptyKindRadioPrefs()
    try {
      return parseKindRadioPrefs(
        JSON.parse(window.localStorage.getItem(KIND_RADIO_KEY) ?? 'null'),
      )
    } catch {
      return emptyKindRadioPrefs()
    }
  }

  function writePrefs(): void {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(KIND_RADIO_KEY, JSON.stringify(prefs.value))
    } catch {
      // Storage can be disabled; the choice still holds for this visit.
    }
  }

  function initialize(): void {
    if (initialized.value || typeof window === 'undefined') return
    initialized.value = true
    prefs.value = readPrefs()
    if (!prefs.value.slimeTuningImported) {
      let legacy: unknown = null
      try {
        legacy = JSON.parse(
          window.localStorage.getItem(RADIO_TUNER_KEY) ?? 'null',
        )
      } catch {
        // An unreadable old dial must not erase newer preferences.
      }
      prefs.value = migrateSlimeRadioTuning(prefs.value, legacy)
      writePrefs()
    }
    tunedId.value = kindRadioDefaultStation(routeFamily.value, prefs.value)
  }

  /** Fetch the finished paintings; a render that lands later shows on reopen. */
  function loadArt(force = false): Promise<void> {
    if (force) artLoad = null
    artLoad ??= performFetch<{ art: Record<string, number> }>(
      '/api/kind-radio/art',
      {},
      1,
      15_000,
    ).then((response) => {
      if (response.success && response.data?.art) art.value = response.data.art
      else artLoad = null
    })
    return artLoad
  }

  /** The painted card for a station, or '' while it is still rendering. */
  function stationArt(stationId: string | null | undefined): string {
    return stationId ? kindRadioArtUrl(art.value[stationId]) : ''
  }

  /** The painted world banner for a family, or ''. */
  function worldArt(familyId: string | null | undefined): string {
    return familyId
      ? kindRadioArtUrl(art.value[kindRadioWorldKey(familyId)])
      : ''
  }

  /** The page changed: follow its family unless something is playing. */
  function followRoute(path: string, query: Record<string, unknown>): void {
    routeFamily.value = kindRadioFamilyForRoute(path, query)
    if (listening.value) return
    const next = kindRadioDefaultStation(routeFamily.value, prefs.value)
    if (next !== tunedId.value) {
      stopAudio()
      status.value = 'idle'
      tunedId.value = next
    }
  }

  function element(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null
    }
    if (audio) return audio
    const created = new Audio()
    created.preload = 'auto'
    created.muted = gameMuted.value
    created.addEventListener('ended', () => {
      if (created.src.startsWith('data:')) return
      failures = 0
      void playNext()
    })
    created.addEventListener('error', () => {
      if (!created.src || created.src.startsWith('data:')) return
      handleFailure()
    })
    audio = created
    return created
  }

  function handleFailure(): void {
    failures += 1
    if (failures >= 3) {
      status.value = 'error'
      nowPlaying.value = null
    } else void playNext()
  }

  function releaseUrl(): void {
    if (audioUrl) URL.revokeObjectURL(audioUrl)
    audioUrl = null
  }

  function authHeaders(): Record<string, string> {
    const user = useUserStore()
    const token = user.token || user.user?.token || ''
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  function loadEntries(): Promise<boolean> {
    entriesLoad ??= performFetch<{ entries: TunerEntry[] }>(
      '/api/kind-radio/tune',
      {},
      1,
      20_000,
    ).then((response) => {
      if (!response.success || !response.data) {
        entriesLoad = null
        return false
      }
      entries.value = Array.isArray(response.data.entries)
        ? response.data.entries
        : []
      entriesLoaded.value = true
      return true
    })
    return entriesLoad
  }

  function setMediaSession(entry: TunerEntry): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return
    }
    try {
      const station = kindRadioStation(entry.station)
      navigator.mediaSession.metadata = new MediaMetadata({
        title: entry.title,
        artist: entry.artist,
        album: station ? `${station.name} · ${station.dial}` : 'Kind Radio',
      })
      navigator.mediaSession.setActionHandler('nexttrack', () => skip())
      navigator.mediaSession.setActionHandler('pause', () => pause())
      navigator.mediaSession.setActionHandler('play', () => resume())
    } catch {
      // Media Session is a nicety; the radio plays without it.
    }
  }

  async function playNext(): Promise<void> {
    const current = ++turn
    const station = tuned.value
    if (!station || station.source !== 'generated') return
    status.value = 'loading'
    if (!(await loadEntries())) {
      if (current === turn) status.value = 'error'
      return
    }
    if (current !== turn) return
    if (!onAir.value.has(station.id)) {
      status.value = 'empty'
      nowPlaying.value = null
      return
    }
    const rotation = radioRotation(entries.value, station.id)
    if (!rotation.length) {
      status.value = 'empty'
      nowPlaying.value = null
      return
    }
    rotationIndex = nextRadioIndex(
      rotation.length,
      rotationIndex,
      Math.floor(Math.random() * rotation.length),
    )
    const entry = rotation[rotationIndex]
    if (!entry) return
    nowPlaying.value = entry
    try {
      const response = await fetch(`/api/slime-radio/${entry.id}/audio`, {
        headers: authHeaders(),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const blob = await response.blob()
      if (current !== turn) return
      const player = element()
      if (!player) return
      releaseUrl()
      audioUrl = URL.createObjectURL(blob)
      player.src = audioUrl
      player.volume = radioVolume(entry.kind) * prefs.value.volume
      setMediaSession(entry)
      await player.play().then(
        () => {
          if (current === turn) status.value = 'playing'
        },
        () => {
          if (current === turn) status.value = 'paused'
        },
      )
    } catch {
      if (current === turn) handleFailure()
    }
  }

  function stopAudio(): void {
    turn += 1
    audio?.pause()
    releaseUrl()
    if (audio) audio.removeAttribute('src')
    nowPlaying.value = null
    rotationIndex = -1
  }

  /** Inside the tap: a silent clip so iPhone Safari trusts the element. */
  function prime(): void {
    const player = element()
    if (!player || player.src) return
    player.src = SILENT_WAV
    void player.play().catch(() => undefined)
  }

  /** Tune a station and start it; this is the whole decision. */
  function tune(stationId: string): void {
    const station = kindRadioStation(stationId)
    if (!station) return
    stopAudio()
    failures = 0
    tunedId.value = station.id
    prefs.value = rememberKindRadioStation(
      prefs.value,
      routeFamily.value,
      station.id,
    )
    writePrefs()
    if (station.source === 'spotify') {
      spotifyActive.value = !gameMuted.value
      status.value = 'idle'
      return
    }
    spotifyActive.value = false
    prime()
    void playNext()
  }

  function resume(): void {
    const station = tuned.value
    if (!station) return
    if (station.source === 'spotify') {
      spotifyActive.value = !gameMuted.value
      return
    }
    if (audio && audioUrl && status.value === 'paused') {
      const current = ++turn
      void audio.play().then(
        () => {
          if (current === turn) status.value = 'playing'
        },
        () => undefined,
      )
      return
    }
    failures = 0
    prime()
    void playNext()
  }

  function pause(): void {
    turn += 1
    if (status.value === 'loading') stopAudio()
    else audio?.pause()
    if (status.value === 'playing' || status.value === 'loading') {
      status.value = 'paused'
    }
  }

  function togglePlay(): void {
    if (tuned.value?.source === 'spotify') {
      if (spotifyActive.value) stop()
      else resume()
      return
    }
    if (status.value === 'playing' || status.value === 'loading') pause()
    else resume()
  }

  function skip(): void {
    if (tuned.value?.source !== 'generated') return
    failures = 0
    void playNext()
  }

  function stop(): void {
    stopAudio()
    spotifyActive.value = false
    status.value = 'idle'
    tunedId.value = kindRadioDefaultStation(routeFamily.value, prefs.value)
  }

  function pinEverywhere(stationId: string | null): void {
    prefs.value = pinKindRadioStation(prefs.value, stationId)
    writePrefs()
  }

  function setVolume(value: number): void {
    prefs.value = {
      ...prefs.value,
      volume: Math.min(1, Math.max(0, value)),
    }
    writePrefs()
    if (audio && nowPlaying.value) {
      audio.volume = radioVolume(nowPlaying.value.kind) * prefs.value.volume
    }
  }

  /** Local game music/mute settings gate audio without changing radio volume. */
  function setGameMuted(muted: boolean): void {
    gameMuted.value = muted
    if (audio) audio.muted = muted
    // A third-party iframe cannot be reliably muted from our page.
    if (muted && spotifyActive.value) stop()
  }

  function refreshEntries(): Promise<boolean> {
    entriesLoad = null
    return loadEntries()
  }

  return {
    prefs,
    routeFamily,
    tunedId,
    status,
    entries,
    entriesLoaded,
    nowPlaying,
    panelOpen,
    spotifyActive,
    tuned,
    localFamily,
    localStation,
    pinnedId,
    onAir,
    stationReadiness,
    families,
    active,
    listening,
    gameMuted,
    spotifyCard,
    art,
    initialize,
    loadArt,
    stationArt,
    worldArt,
    followRoute,
    tune,
    resume,
    pause,
    togglePlay,
    skip,
    stop,
    pinEverywhere,
    setVolume,
    setGameMuted,
    refreshEntries,
  }
})
