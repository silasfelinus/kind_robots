// /server/utils/slimeRadio.ts
//
// Slime City Radio server helpers (slime-city/t-082): seeding the canon set,
// DTOs, song job status refresh and voicing a segment with voice cards.

import { createError, type H3Event } from 'h3'
import { getRouterParam } from 'h3'
import { prisma } from './prisma'
import {
  contentTag,
  removeContentFile,
  storeContentFile,
} from './contentFileStore'
import { safeFetch } from './safeFetch'
import {
  assertProviderApiKey,
  getRuntimeOpenAiKey,
} from './textProviderService'
import {
  normalizeDoc,
  parseStoredDoc,
  type RadioAudioStatus,
  type RadioEntryDoc,
  type RadioEntryKind,
  type RadioSegmentDoc,
  type RadioScriptLine,
  RADIO_LIMITS,
  scriptCharacters,
} from '~/utils/slimeCity/radio/doc'
import { missingRadioStudioSeeds } from '~/utils/kindRadio/seeds'
import { radioStudioStation } from '~/utils/kindRadio/studio'
import { lineInstructions, voiceCard } from '~/utils/slimeCity/radio/voices'
import {
  assembleWav,
  RADIO_LINE_GAP_SECONDS,
  sfxPcm,
  silence,
  wavDurationSeconds,
} from '~/utils/slimeCity/radio/wav'

export const RADIO_TTS_MODEL = 'gpt-4o-mini-tts-2025-12-15'
export const RADIO_TTS_RECIPE = `v1|openai|${RADIO_TTS_MODEL}|pcm24k`
const MAX_LINE_BYTES = 4 * 1024 * 1024
const MAX_SEGMENT_BYTES = 15 * 1024 * 1024
const TTS_CONCURRENCY = 4

type EntryRow = Awaited<
  ReturnType<typeof prisma.slimeRadioEntry.findFirstOrThrow>
>

export type SlimeRadioEntryDto = {
  id: number
  slug: string
  kind: RadioEntryKind
  segmentType: string | null
  station: string
  title: string
  artist: string
  pitch: string
  genre: string
  styleTags: string
  doc: RadioEntryDoc
  sortOrder: number
  isActive: boolean
  audioStatus: RadioAudioStatus
  audioJobId: number | null
  audioArtImageId: number | null
  audioError: string | null
  audioUpdatedAt: string | null
  updatedAt: string
}

export function readRadioEntryId(event: H3Event): number {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, message: 'Invalid radio entry id.' })
  }
  return id
}

export function assertRadioStudioStation(station: string): void {
  if (!radioStudioStation(station)) {
    throw createError({
      statusCode: 400,
      message: 'Unknown generated radio station.',
    })
  }
}

export function entryKind(row: { kind: string }): RadioEntryKind {
  return row.kind === 'segment' ? 'segment' : 'song'
}

export function toRadioDto(row: EntryRow): SlimeRadioEntryDto {
  const kind = entryKind(row)
  return {
    id: row.id,
    slug: row.slug,
    kind,
    segmentType: row.segmentType,
    station: row.station,
    title: row.title,
    artist: row.artist,
    pitch: row.pitch,
    genre: row.genre,
    styleTags: row.styleTags,
    doc: parseStoredDoc(kind, row.doc),
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    audioStatus: (row.audioStatus as RadioAudioStatus) || 'NONE',
    audioJobId: row.audioJobId,
    audioArtImageId: row.audioArtImageId,
    audioError: row.audioError,
    audioUpdatedAt: row.audioUpdatedAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
  }
}

/** Create any canon seed that is missing. Existing rows are never overwritten. */
export async function ensureRadioSeeds(): Promise<number> {
  const existing = await prisma.slimeRadioEntry.findMany({
    select: { slug: true },
  })
  const have = new Set(existing.map((row) => row.slug))
  const missing = missingRadioStudioSeeds(have)
  if (!missing.length) return 0
  await prisma.slimeRadioEntry.createMany({
    data: missing.map((seed) => ({
      slug: seed.slug,
      kind: seed.kind,
      segmentType:
        seed.kind === 'segment' ? (seed.segmentType ?? 'skit') : null,
      station: seed.station,
      title: seed.title,
      artist: seed.artist,
      pitch: seed.pitch,
      genre: seed.genre,
      styleTags: seed.styleTags,
      doc: JSON.stringify(
        normalizeDoc(
          seed.kind,
          seed.kind === 'song' ? seed.song : seed.segment,
        ),
      ),
      sortOrder: seed.sortOrder,
    })),
    skipDuplicates: true,
  })
  return missing.length
}

/** Pull finished or failed song renders from their ArtJobs. */
export async function refreshSongJobs(rows: EntryRow[]): Promise<EntryRow[]> {
  const waiting = rows.filter(
    (row) =>
      row.kind === 'song' &&
      row.audioJobId &&
      ['PENDING', 'RUNNING'].includes(row.audioStatus),
  )
  if (!waiting.length) return rows
  const jobs = await prisma.artJob.findMany({
    where: { id: { in: waiting.map((row) => row.audioJobId as number) } },
    select: { id: true, status: true, artImageId: true, error: true },
  })
  const byId = new Map(jobs.map((job) => [job.id, job]))
  const updated = new Map<number, EntryRow>()
  for (const row of waiting) {
    const job = byId.get(row.audioJobId as number)
    if (!job) continue
    const status = String(job.status)
    let next: {
      audioStatus: string
      audioArtImageId?: number | null
      audioError?: string | null
    } | null = null
    if (status === 'DONE' && job.artImageId) {
      next = {
        audioStatus: 'DONE',
        audioArtImageId: job.artImageId,
        audioError: null,
      }
    } else if (status === 'FAILED' || status === 'CANCELLED') {
      next = {
        audioStatus: 'FAILED',
        audioError: String(
          job.error || `Render ${status.toLowerCase()}.`,
        ).slice(0, 2000),
      }
    } else if (status === 'RUNNING' && row.audioStatus !== 'RUNNING') {
      next = { audioStatus: 'RUNNING' }
    }
    if (!next) continue
    updated.set(
      row.id,
      await prisma.slimeRadioEntry.update({
        where: { id: row.id },
        data: { ...next, audioUpdatedAt: new Date() },
      }),
    )
  }
  return rows.map((row) => updated.get(row.id) ?? row)
}

async function speakLine(
  apiKey: string,
  line: Extract<RadioScriptLine, { speaker: string }>,
): Promise<Uint8Array> {
  const card = voiceCard(line.speaker)
  if (!card) {
    throw createError({
      statusCode: 400,
      message: `Unknown voice card "${line.speaker}".`,
    })
  }
  const response = await safeFetch(
    'https://api.openai.com/v1/audio/speech',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: RADIO_TTS_MODEL,
        voice: card.voice,
        input: line.text,
        response_format: 'pcm',
        instructions: lineInstructions(card, line.direction),
      }),
    },
    { connectTimeoutMs: 30_000 },
  )
  if (!response.ok) {
    throw createError({
      statusCode: 502,
      message: `Voice synthesis failed for ${card.name} with status ${response.status}.`,
    })
  }
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (!bytes.length || bytes.length > MAX_LINE_BYTES) {
    throw createError({
      statusCode: 502,
      message: `Voice synthesis returned an unusable clip for ${card.name}.`,
    })
  }
  return bytes
}

async function mapLimited<T, R>(
  items: T[],
  limit: number,
  run: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (next < items.length) {
        const index = next++
        results[index] = await run(items[index] as T)
      }
    },
  )
  await Promise.all(workers)
  return results
}

export function assertSegmentVoiceable(doc: RadioSegmentDoc): void {
  const spoken = doc.script.filter((line) => 'speaker' in line)
  if (!doc.script.length) {
    throw createError({
      statusCode: 400,
      message: 'Add at least one spoken line or sound effect first.',
    })
  }
  const unknown = spoken.find(
    (line) => 'speaker' in line && !voiceCard(line.speaker),
  )
  if (unknown && 'speaker' in unknown) {
    throw createError({
      statusCode: 400,
      message: `Unknown voice card "${unknown.speaker}".`,
    })
  }
  if (scriptCharacters(doc.script) > RADIO_LIMITS.maxSegmentChars) {
    throw createError({
      statusCode: 400,
      message: 'This script is too long to voice in one pass.',
    })
  }
}

/** Voice every line, stitch the clips and effects into one WAV, store it. */
export async function voiceSegment(
  entryId: number,
  doc: RadioSegmentDoc,
): Promise<number> {
  assertSegmentVoiceable(doc)
  const hasSpeech = doc.script.some((line) => 'speaker' in line)
  const apiKey = hasSpeech ? getRuntimeOpenAiKey(useRuntimeConfig()) : ''
  if (hasSpeech) {
    assertProviderApiKey({
      apiKey,
      providerLabel: 'OpenAI',
      expectedPrefix: 'sk-',
    })
  }

  const clips = await mapLimited(doc.script, TTS_CONCURRENCY, (line) =>
    'speaker' in line
      ? speakLine(apiKey, line)
      : Promise.resolve(sfxPcm(line.sfx)),
  )
  const parts: Uint8Array[] = [silence(0.2)]
  clips.forEach((clip, index) => {
    parts.push(clip)
    if (index < clips.length - 1) parts.push(silence(RADIO_LINE_GAP_SECONDS))
  })
  parts.push(silence(0.4))
  const wav = assembleWav(parts)
  if (wav.length > MAX_SEGMENT_BYTES) {
    throw createError({
      statusCode: 400,
      message: 'The voiced segment is too long to store.',
    })
  }
  const durationSec = wavDurationSeconds(wav.length)
  // The WAV goes to the media share (Silas, 2026-12-12: audio and other
  // Content live beside the images, moved automatically). When this install
  // has no share or the write does not verify, the bytes stay in the row as
  // before.
  const previous = await prisma.slimeRadioAudio.findUnique({
    where: { entryId },
    select: { filePath: true },
  })
  const filePath = await storeContentFile(
    `audio/slime-radio/segment-${entryId}-${contentTag(wav)}.wav`,
    wav,
  )
  const audioData = filePath ? null : Buffer.from(wav)
  const fields = {
    contentType: 'audio/wav',
    byteLength: wav.length,
    durationSec,
    recipe: RADIO_TTS_RECIPE,
    audioData,
    filePath,
  }
  await prisma.slimeRadioAudio.upsert({
    where: { entryId },
    create: { entryId, ...fields },
    update: fields,
  })
  if (previous?.filePath && previous.filePath !== filePath) {
    await removeContentFile(previous.filePath)
  }
  return durationSec
}
