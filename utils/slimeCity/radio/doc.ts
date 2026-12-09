// /utils/slimeCity/radio/doc.ts
//
// Slime City Radio entries: songs (ACE-Step renders) and segments (skits,
// commercials, news, PSAs and talk, voiced line by line with voice cards).
// Pure and DB-free so the admin API, the store and the tests share one
// validator.

import { sectionTag } from '../../musicVideoLyrics'
import type { MusicVideoSectionKind } from '../../musicVideoDoc'

export const RADIO_ENTRY_KINDS = ['song', 'segment'] as const
export type RadioEntryKind = (typeof RADIO_ENTRY_KINDS)[number]

export const RADIO_SEGMENT_TYPES = [
  'commercial',
  'news',
  'psa',
  'skit',
  'talk',
  'dj',
  'weather',
  'station-id',
] as const
export type RadioSegmentType = (typeof RADIO_SEGMENT_TYPES)[number]

export const RADIO_SECTION_KINDS = [
  'intro',
  'verse',
  'pre-chorus',
  'chorus',
  'bridge',
  'outro',
] as const satisfies readonly MusicVideoSectionKind[]
export type RadioSectionKind = (typeof RADIO_SECTION_KINDS)[number]

export const RADIO_SFX = [
  'static',
  'sting',
  'bleep',
  'chime',
  'siren',
  'register',
  'pause',
  'wind',
  'long-wind',
  'coin-drop',
  'laser',
  'crowd',
  'gavel',
  'organ-sting',
] as const
export type RadioSfx = (typeof RADIO_SFX)[number]

export const RADIO_AUDIO_STATUSES = [
  'NONE',
  'PENDING',
  'RUNNING',
  'DONE',
  'FAILED',
] as const
export type RadioAudioStatus = (typeof RADIO_AUDIO_STATUSES)[number]

export type RadioLyricSection = { kind: RadioSectionKind; lines: string[] }

export type RadioScriptLine =
  { speaker: string; text: string; direction?: string } | { sfx: RadioSfx }

export type RadioSongDoc = {
  instrumental?: boolean
  lyrics: RadioLyricSection[]
  bpm: number | null
  durationSec: number
  keyscale: string | null
}

export type RadioSegmentDoc = {
  script: RadioScriptLine[]
}

export type RadioEntryDoc = RadioSongDoc | RadioSegmentDoc

export type RadioEntrySeed = {
  slug: string
  kind: RadioEntryKind
  segmentType?: RadioSegmentType | null
  station: string
  title: string
  artist: string
  pitch: string
  genre: string
  styleTags: string
  sortOrder: number
  song?: RadioSongDoc
  segment?: RadioSegmentDoc
}

export const RADIO_LIMITS = {
  title: 255,
  artist: 255,
  genre: 255,
  styleTags: 1000,
  pitch: 4000,
  sectionLines: 40,
  sections: 24,
  lineLength: 400,
  scriptLines: 80,
  directionLength: 400,
  minSongSeconds: 30,
  maxSongSeconds: 300,
  maxSegmentChars: 6000,
} as const

export const RADIO_SONG_PROJECT_SLUG = 'slime-city'
export const RADIO_SONG_DESIGNER_PREFIX = 'slime-radio:'
export const RADIO_SONG_PRIORITY = 900

function text(value: unknown, max: number): string {
  return typeof value === 'string'
    ? value.replace(/\s+/g, ' ').trim().slice(0, max)
    : ''
}

function block(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export function isRadioKind(value: unknown): value is RadioEntryKind {
  return RADIO_ENTRY_KINDS.includes(value as RadioEntryKind)
}

export function isRadioSegmentType(value: unknown): value is RadioSegmentType {
  return RADIO_SEGMENT_TYPES.includes(value as RadioSegmentType)
}

export function isRadioSfx(value: unknown): value is RadioSfx {
  return RADIO_SFX.includes(value as RadioSfx)
}

export function normalizeLyrics(raw: unknown): RadioLyricSection[] {
  if (!Array.isArray(raw)) return []
  return raw
    .slice(0, RADIO_LIMITS.sections)
    .map((section) => {
      const value = section as { kind?: unknown; lines?: unknown }
      const kind = RADIO_SECTION_KINDS.includes(value?.kind as RadioSectionKind)
        ? (value.kind as RadioSectionKind)
        : 'verse'
      const lines = Array.isArray(value?.lines)
        ? value.lines
            .map((line) => text(line, RADIO_LIMITS.lineLength))
            .filter(Boolean)
            .slice(0, RADIO_LIMITS.sectionLines)
        : []
      return { kind, lines }
    })
    .filter((section) => section.lines.length)
}

export function normalizeScript(raw: unknown): RadioScriptLine[] {
  if (!Array.isArray(raw)) return []
  const lines: RadioScriptLine[] = []
  for (const item of raw.slice(0, RADIO_LIMITS.scriptLines)) {
    const value = item as {
      speaker?: unknown
      text?: unknown
      direction?: unknown
      sfx?: unknown
    }
    if (isRadioSfx(value?.sfx)) {
      lines.push({ sfx: value.sfx })
      continue
    }
    const speaker = text(value?.speaker, 64)
    const line = text(value?.text, RADIO_LIMITS.lineLength)
    if (!speaker || !line) continue
    const direction = text(value?.direction, RADIO_LIMITS.directionLength)
    lines.push(
      direction ? { speaker, text: line, direction } : { speaker, text: line },
    )
  }
  return lines
}

function clampInt(value: unknown, min: number, max: number): number | null {
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  return Math.min(max, Math.max(min, Math.round(n)))
}

export function normalizeSongDoc(raw: unknown): RadioSongDoc {
  const value = (raw ?? {}) as Partial<Record<keyof RadioSongDoc, unknown>>
  const keyscale = text(value.keyscale, 16)
  return {
    ...(value.instrumental === true ? { instrumental: true } : {}),
    lyrics: normalizeLyrics(value.lyrics),
    bpm: clampInt(value.bpm, 40, 220),
    durationSec:
      clampInt(
        value.durationSec,
        RADIO_LIMITS.minSongSeconds,
        RADIO_LIMITS.maxSongSeconds,
      ) ?? 150,
    keyscale: /^[A-G](?:#|b)? (?:major|minor)$/.test(keyscale)
      ? keyscale
      : null,
  }
}

export function normalizeSegmentDoc(raw: unknown): RadioSegmentDoc {
  const value = (raw ?? {}) as { script?: unknown }
  return { script: normalizeScript(value.script) }
}

export function normalizeDoc(
  kind: RadioEntryKind,
  raw: unknown,
): RadioEntryDoc {
  return kind === 'song' ? normalizeSongDoc(raw) : normalizeSegmentDoc(raw)
}

export function parseStoredDoc(
  kind: RadioEntryKind,
  stored: string,
): RadioEntryDoc {
  try {
    return normalizeDoc(kind, JSON.parse(stored))
  } catch {
    return normalizeDoc(kind, null)
  }
}

export type RadioEntryFields = {
  kind: RadioEntryKind
  segmentType: RadioSegmentType | null
  station: string
  title: string
  artist: string
  pitch: string
  genre: string
  styleTags: string
}

export function normalizeEntryFields(
  raw: Record<string, unknown>,
  fallback?: Partial<RadioEntryFields>,
): RadioEntryFields {
  const kind = isRadioKind(raw.kind) ? raw.kind : (fallback?.kind ?? 'song')
  const segmentType =
    kind === 'segment'
      ? isRadioSegmentType(raw.segmentType)
        ? raw.segmentType
        : (fallback?.segmentType ?? 'skit')
      : null
  const pick = (key: keyof RadioEntryFields, max: number, multiline = false) =>
    raw[key] === undefined
      ? String(fallback?.[key] ?? '')
      : multiline
        ? block(raw[key], max)
        : text(raw[key], max)
  return {
    kind,
    segmentType,
    station: pick('station', 64) || 'kslm',
    title: pick('title', RADIO_LIMITS.title) || 'Untitled',
    artist: pick('artist', RADIO_LIMITS.artist),
    pitch: pick('pitch', RADIO_LIMITS.pitch, true),
    genre: pick('genre', RADIO_LIMITS.genre),
    styleTags: pick('styleTags', RADIO_LIMITS.styleTags),
  }
}

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 96) || 'entry'
  )
}

export function toAceLyrics(sections: RadioLyricSection[]): string {
  const counts: Partial<Record<RadioSectionKind, number>> = {}
  return sections
    .filter((section) => section.lines.length)
    .map((section) => {
      const n = (counts[section.kind] ?? 0) + 1
      counts[section.kind] = n
      return [sectionTag(section.kind, n), ...section.lines].join('\n')
    })
    .join('\n\n')
}

export function songStyleTags(
  fields: Pick<RadioEntryFields, 'genre' | 'styleTags'>,
): string {
  const tags = text(fields.styleTags, RADIO_LIMITS.styleTags)
  if (tags) return tags
  return (
    text(fields.genre, RADIO_LIMITS.styleTags) ||
    'punk rock, distorted guitars, shouted vocals'
  )
}

/** Stable 31-bit seed per slug so a re-render reproduces the take. */
export function radioSeed(key: string): number {
  let hash = 2166136261
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) % 2_147_483_647
}

export type RadioSongEnqueueRequest = {
  engine: 'acestep'
  promptString: string
  lyrics: string
  durationSeconds: number
  bpm: number | null
  keyscale: string | null
  seed: number
  language: 'en'
  isPublic: true
  designer: string
  projectSlug: string
  priority: number
}

export function buildRadioSongRequest(
  slug: string,
  fields: Pick<RadioEntryFields, 'genre' | 'styleTags'>,
  doc: RadioSongDoc,
  seed?: number | null,
): RadioSongEnqueueRequest {
  return {
    engine: 'acestep',
    promptString: songStyleTags(fields),
    lyrics: doc.instrumental === true ? '' : toAceLyrics(doc.lyrics),
    durationSeconds: doc.durationSec,
    bpm: doc.bpm,
    keyscale: doc.keyscale,
    seed:
      typeof seed === 'number' && Number.isInteger(seed) && seed >= 0
        ? seed
        : radioSeed(RADIO_SONG_DESIGNER_PREFIX + slug),
    language: 'en',
    isPublic: true,
    designer: RADIO_SONG_DESIGNER_PREFIX + slug,
    projectSlug: RADIO_SONG_PROJECT_SLUG,
    priority: RADIO_SONG_PRIORITY,
  }
}

export function scriptSpeakers(script: RadioScriptLine[]): string[] {
  const seen = new Set<string>()
  for (const line of script) if ('speaker' in line) seen.add(line.speaker)
  return [...seen]
}

export function scriptCharacters(script: RadioScriptLine[]): number {
  return script.reduce(
    (sum, line) => sum + ('text' in line ? line.text.length : 0),
    0,
  )
}
