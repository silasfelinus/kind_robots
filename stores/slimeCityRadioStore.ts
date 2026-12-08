import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '~/stores/utils'
import { useUserStore } from './userStore'
import type {
  RadioEntryDoc,
  RadioEntryKind,
  RadioLyricSection,
  RadioScriptLine,
  RadioSegmentType,
} from '~/utils/slimeCity/radio/doc'
import {
  KIND_RADIO_FAMILIES,
  type KindRadioStation,
} from '~/utils/kindRadio/stations'
import {
  radioStudioDefaultStation,
  radioStudioStation,
  radioStudioStations,
} from '~/utils/kindRadio/studio'
import type { RadioVoiceCard } from '~/utils/slimeCity/radio/voices'
import { radioReadinessByStation } from '~/utils/kindRadio/readiness'

export type RadioEntry = {
  id: number
  slug: string
  kind: RadioEntryKind
  segmentType: RadioSegmentType | null
  station: string
  title: string
  artist: string
  pitch: string
  genre: string
  styleTags: string
  doc: RadioEntryDoc
  sortOrder: number
  isActive: boolean
  audioStatus: 'NONE' | 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED'
  audioJobId: number | null
  audioArtImageId: number | null
  audioError: string | null
  audioUpdatedAt: string | null
  updatedAt: string
}

type ListData = {
  entries: RadioEntry[]
  segmentDurations: Record<string, number>
  stations: KindRadioStation[]
  voices: RadioVoiceCard[]
}

export type RadioEntryDraft = Pick<
  RadioEntry,
  | 'title'
  | 'artist'
  | 'station'
  | 'pitch'
  | 'genre'
  | 'styleTags'
  | 'segmentType'
> & { doc: RadioEntryDoc }

export const useSlimeCityRadioStore = defineStore('slimeCityRadio', () => {
  const entries = ref<RadioEntry[]>([])
  const stations = ref<KindRadioStation[]>([])
  const voices = ref<RadioVoiceCard[]>([])
  const segmentDurations = ref<Record<string, number>>({})
  const loading = ref(false)
  const saving = ref(false)
  const rendering = ref<Record<number, boolean>>({})
  const error = ref('')
  const notice = ref('')
  const familyFilter = ref('slime-city')
  const stationFilter = ref('all')
  const kindFilter = ref<'all' | RadioEntryKind>('all')
  const selectedId = ref<number | null>(null)
  const audioUrls = ref<Record<number, string>>({})
  const audioStamps = ref<Record<number, string>>({})
  const nowPlayingId = ref<number | null>(null)
  const stationMode = ref(false)
  let pollTimer: ReturnType<typeof setTimeout> | null = null

  const families = KIND_RADIO_FAMILIES
  const familyStations = computed(() => radioStudioStations(familyFilter.value))
  const familyStationIds = computed(
    () => new Set(familyStations.value.map((station) => station.id)),
  )
  const filtered = computed(() =>
    entries.value.filter(
      (entry) =>
        familyStationIds.value.has(entry.station) &&
        (stationFilter.value === 'all' ||
          entry.station === stationFilter.value) &&
        (kindFilter.value === 'all' || entry.kind === kindFilter.value),
    ),
  )
  const selected = computed(
    () => entries.value.find((entry) => entry.id === selectedId.value) ?? null,
  )
  const stationReadiness = computed(() =>
    radioReadinessByStation(
      entries.value.filter(
        (entry) => entry.audioStatus === 'DONE' && entry.isActive,
      ),
    ),
  )
  const counts = computed(() => {
    const songs = entries.value.filter((entry) => entry.kind === 'song')
    const segments = entries.value.filter((entry) => entry.kind === 'segment')
    return {
      songs: songs.length,
      segments: segments.length,
      songsReady: songs.filter((entry) => entry.audioStatus === 'DONE').length,
      segmentsReady: segments.filter((entry) => entry.audioStatus === 'DONE')
        .length,
      rendering: entries.value.filter((entry) =>
        ['PENDING', 'RUNNING'].includes(entry.audioStatus),
      ).length,
    }
  })
  const playlist = computed(() =>
    entries.value
      .filter(
        (entry) =>
          entry.audioStatus === 'DONE' &&
          familyStationIds.value.has(entry.station) &&
          (stationFilter.value === 'all' ||
            entry.station === stationFilter.value),
      )
      .sort(
        (a, b) =>
          a.station.localeCompare(b.station) || a.sortOrder - b.sortOrder,
      ),
  )

  function selectVisibleEntry() {
    if (!filtered.value.some((entry) => entry.id === selectedId.value)) {
      selectedId.value = filtered.value[0]?.id ?? null
    }
  }

  function setFamily(family: string) {
    familyFilter.value = family
    stationFilter.value = 'all'
    selectVisibleEntry()
  }

  function setStation(station: string) {
    stationFilter.value = station
    selectVisibleEntry()
  }

  function stationName(id: string): string {
    const station = stations.value.find((item) => item.id === id)
    return station ? `${station.name} · ${station.dial}` : id
  }

  function voiceName(id: string): string {
    return voices.value.find((card) => card.id === id)?.name ?? id
  }

  function upsert(entry: RadioEntry) {
    const index = entries.value.findIndex((item) => item.id === entry.id)
    if (index === -1) entries.value.push(entry)
    else entries.value.splice(index, 1, entry)
  }

  function schedulePoll() {
    if (pollTimer) clearTimeout(pollTimer)
    if (!import.meta.client || !counts.value.rendering) return
    pollTimer = setTimeout(() => load(true), 15_000)
  }

  async function load(quiet = false) {
    if (!quiet) loading.value = true
    error.value = ''
    const response = await performFetch<ListData>(
      '/api/slime-radio',
      {},
      1,
      30_000,
    )
    loading.value = false
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not load the radio.'
      return
    }
    entries.value = response.data.entries
    stations.value = response.data.stations
    voices.value = response.data.voices
    segmentDurations.value = response.data.segmentDurations
    selectVisibleEntry()
    schedulePoll()
  }

  async function save(id: number, draft: RadioEntryDraft) {
    saving.value = true
    error.value = ''
    const response = await performFetch<{ entry: RadioEntry }>(
      `/api/slime-radio/${id}`,
      { method: 'PATCH', body: JSON.stringify(draft) },
      0,
      20_000,
    )
    saving.value = false
    if (!response.success || !response.data?.entry) {
      error.value = response.message || 'Could not save.'
      return false
    }
    upsert(response.data.entry)
    notice.value = 'Saved.'
    return true
  }

  async function create(kind: RadioEntryKind) {
    saving.value = true
    error.value = ''
    const station = radioStudioDefaultStation(
      familyFilter.value,
      stationFilter.value,
    )
    if (!station) {
      saving.value = false
      error.value = 'Choose a generated station first.'
      return
    }
    const stationInfo = radioStudioStation(station)
    const stationName = stationInfo?.name ?? station
    const host = voices.value.find((card) => card.name === stationInfo?.host)
    const speaker = host?.id ?? (station === 'kslm' ? 'mother-static' : '')
    const doc: RadioEntryDoc =
      kind === 'song'
        ? {
            lyrics: [
              { kind: 'verse', lines: ['First line of the new song'] },
              { kind: 'chorus', lines: ['The hook goes here'] },
            ],
            bpm: 140,
            durationSec: 150,
            keyscale: 'E minor',
          }
        : {
            script: speaker
              ? [{ speaker, text: `You are listening to ${stationName}.` }]
              : [],
          }
    const response = await performFetch<{ entry: RadioEntry }>(
      '/api/slime-radio',
      {
        method: 'POST',
        body: JSON.stringify({
          kind,
          station,
          title: kind === 'song' ? 'New song' : 'New segment',
          segmentType: kind === 'segment' ? 'skit' : null,
          genre: kind === 'song' ? '' : 'Skit',
          styleTags: '',
          pitch: 'Why this one is awesome.',
          doc,
        }),
      },
      0,
      20_000,
    )
    saving.value = false
    if (!response.success || !response.data?.entry) {
      error.value = response.message || 'Could not create the entry.'
      return
    }
    upsert(response.data.entry)
    selectedId.value = response.data.entry.id
  }

  async function remove(id: number) {
    const response = await performFetch<{ entry: RadioEntry }>(
      `/api/slime-radio/${id}`,
      { method: 'PATCH', body: JSON.stringify({ isActive: false }) },
      0,
      20_000,
    )
    if (!response.success) {
      error.value = response.message || 'Could not remove the entry.'
      return
    }
    entries.value = entries.value.filter((entry) => entry.id !== id)
    selectVisibleEntry()
  }

  async function render(id: number, force = false) {
    rendering.value = { ...rendering.value, [id]: true }
    error.value = ''
    const response = await performFetch<{ entry: RadioEntry }>(
      `/api/slime-radio/${id}/render`,
      { method: 'POST', body: JSON.stringify({ force }) },
      0,
      280_000,
    )
    rendering.value = { ...rendering.value, [id]: false }
    if (!response.success || !response.data?.entry) {
      error.value = response.message || 'Render failed.'
      await load(true)
      return
    }
    upsert(response.data.entry)
    notice.value = response.message || 'Render started.'
    releaseAudio(id)
    schedulePoll()
  }

  function releaseAudio(id: number) {
    const url = audioUrls.value[id]
    if (url && import.meta.client) URL.revokeObjectURL(url)
    audioUrls.value = Object.fromEntries(
      Object.entries(audioUrls.value).filter(([key]) => Number(key) !== id),
    )
  }

  async function audioUrl(id: number): Promise<string | null> {
    const entry = entries.value.find((item) => item.id === id)
    if (!entry || entry.audioStatus !== 'DONE' || !import.meta.client) {
      return null
    }
    const stamp = entry.audioUpdatedAt ?? ''
    if (audioUrls.value[id] && audioStamps.value[id] === stamp) {
      return audioUrls.value[id] ?? null
    }
    releaseAudio(id)
    const userStore = useUserStore()
    const token = userStore.token || userStore.user?.token || ''
    try {
      const file = await fetch(`/api/slime-radio/${id}/audio`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (!file.ok) return null
      const url = URL.createObjectURL(await file.blob())
      audioUrls.value = { ...audioUrls.value, [id]: url }
      audioStamps.value = { ...audioStamps.value, [id]: stamp }
      return url
    } catch {
      return null
    }
  }

  function nextInPlaylist(id: number | null): RadioEntry | null {
    const list = playlist.value
    if (!list.length) return null
    const index = list.findIndex((entry) => entry.id === id)
    return list[(index + 1) % list.length] ?? null
  }

  function stopPolling() {
    if (pollTimer) clearTimeout(pollTimer)
    pollTimer = null
  }

  return {
    entries,
    stations,
    voices,
    segmentDurations,
    loading,
    saving,
    rendering,
    error,
    notice,
    families,
    familyFilter,
    familyStations,
    setFamily,
    setStation,
    stationFilter,
    kindFilter,
    selectedId,
    nowPlayingId,
    stationMode,
    filtered,
    selected,
    counts,
    stationReadiness,
    playlist,
    stationName,
    voiceName,
    load,
    save,
    create,
    remove,
    render,
    audioUrl,
    nextInPlaylist,
    stopPolling,
  }
})

export function emptyLyricSection(): RadioLyricSection {
  return { kind: 'verse', lines: [''] }
}

export function emptyScriptLine(speaker: string): RadioScriptLine {
  return { speaker, text: '' }
}
