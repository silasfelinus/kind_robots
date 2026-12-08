// /utils/slimeCity/radio/tuner.ts
//
// The in-game radio dial: which station is tuned, what plays next and how
// loud. Pure so the sound test can check the rotation without a browser.
// Players hear only finished entries; drafts and unrendered rows stay in the
// admin studio.

export type TunerStation = {
  id: string
  dial: string
  name: string
  tagline: string
}

export type TunerEntry = {
  id: number
  kind: 'song' | 'segment'
  segmentType?: string | null
  station: string
  title: string
  artist: string
  sortOrder: number
}

export const RADIO_TUNER_KEY = 'kr-slime-city-radio-v1'

/** Songs are mastered louder than voiced scenes; this evens them out. */
export const RADIO_SONG_VOLUME = 0.5
export const RADIO_SEGMENT_VOLUME = 1

export function radioVolume(kind: TunerEntry['kind']): number {
  return kind === 'song' ? RADIO_SONG_VOLUME : RADIO_SEGMENT_VOLUME
}

/** One station's rotation, in the order the studio arranged it. */
export function radioRotation(
  entries: readonly TunerEntry[],
  station: string | null,
): TunerEntry[] {
  if (!station) return []
  return entries
    .filter((entry) => entry.station === station)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
}

/** The next index in a rotation; -1 starts at `start` (a random drop-in). */
export function nextRadioIndex(
  length: number,
  current: number,
  start = 0,
): number {
  if (length <= 0) return -1
  if (current < 0) return ((start % length) + length) % length
  return (current + 1) % length
}

/** A saved dial position; anything unreadable means the radio is off. */
export function parseRadioTuning(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const station = (raw as Record<string, unknown>).station
  return typeof station === 'string' && /^[a-z0-9-]{1,64}$/.test(station)
    ? station
    : null
}

/**
 * With no station tuned, the dial rests on the chiptune loops or on silence.
 * Silas, 2026-12-08 PT: "make sure that chiptunes is not the 'off' option,
 * they are two different things".
 */
export type RadioIdle = 'chiptunes' | 'off'

export type RadioAnnouncement = {
  /** Increments on every announcement so the same track can show again. */
  seq: number
  /** 'track' when a station or skip starts something, else the idle choice. */
  kind: 'track' | RadioIdle
  station: string
  channel: string
  label: 'Song' | 'On air'
  title: string
  artist: string
}

/** What the now-playing card says for a station and the entry it just started. */
export function radioAnnouncement(
  seq: number,
  station: TunerStation | null,
  entry: TunerEntry | null,
  idle: RadioIdle = 'off',
): RadioAnnouncement {
  if ((!station || !entry) && idle === 'chiptunes')
    return {
      seq,
      kind: 'chiptunes',
      station: 'Slime City Radio',
      channel: 'Chiptunes',
      label: 'On air',
      title: 'The Slime City chiptune loops',
      artist: '',
    }
  if (!station || !entry)
    return {
      seq,
      kind: 'off',
      station: 'Slime City Radio',
      channel: 'Off',
      label: 'On air',
      title: 'Radio and music are off',
      artist: '',
    }
  return {
    seq,
    kind: 'track',
    station: 'Slime City Radio',
    channel: `${station.name} · ${station.dial}`,
    label: entry.kind === 'song' ? 'Song' : 'On air',
    title: entry.title,
    artist: entry.artist,
  }
}
