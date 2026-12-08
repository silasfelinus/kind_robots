import { KIND_RADIO_STATIONS, type KindRadioStation } from './stations'

export const RADIO_SONG_TARGET = 8
export const RADIO_SEGMENT_TARGET = 4
export const RADIO_FORMAT_TARGET = 3

export type RadioReadinessEntry = {
  station: string
  kind: 'song' | 'segment'
  segmentType?: string | null
}

export type RadioStationReadiness = {
  songs: number
  segments: number
  formats: number
  state: 'empty' | 'partial' | 'ready' | 'embed'
  playable: boolean
}

export function radioStationReadiness(
  station: KindRadioStation,
  finished: readonly RadioReadinessEntry[],
): RadioStationReadiness {
  const entries = finished.filter((entry) => entry.station === station.id)
  const songs = entries.filter((entry) => entry.kind === 'song').length
  const segments = entries.length - songs
  const formats = new Set(
    entries.flatMap((entry) =>
      entry.kind === 'segment' && entry.segmentType ? [entry.segmentType] : [],
    ),
  ).size
  const state =
    station.source === 'spotify'
      ? 'embed'
      : songs >= RADIO_SONG_TARGET &&
          segments >= RADIO_SEGMENT_TARGET &&
          formats >= RADIO_FORMAT_TARGET
        ? 'ready'
        : entries.length
          ? 'partial'
          : 'empty'
  return {
    songs,
    segments,
    formats,
    state,
    playable:
      state === 'embed' ||
      state === 'ready' ||
      (station.family === 'slime-city' && entries.length > 0),
  }
}

export function radioReadinessByStation(
  finished: readonly RadioReadinessEntry[],
): Record<string, RadioStationReadiness> {
  return Object.fromEntries(
    KIND_RADIO_STATIONS.map((station) => [
      station.id,
      radioStationReadiness(station, finished),
    ]),
  )
}

export function radioReadinessLabel(value?: RadioStationReadiness): string {
  if (!value) return 'Checking programming'
  if (value.state === 'embed') return 'Spotify embed'
  if (value.state === 'ready') return 'Full rotation ready'
  if (value.state === 'empty') return 'In the studio · coming soon'
  return value.playable ? 'Preview rotation' : 'In production · coming soon'
}
