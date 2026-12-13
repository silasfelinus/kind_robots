// /server/utils/contentBlobBackfill.ts
//
// Move Slime Radio segment WAVs and Mandarin pronunciation clips that are
// still stored as database blobs onto the media share, one batch at a time.
// Driven by POST /api/admin/art-media/offload-batch with `source: 'radio'` or
// `source: 'mandarin'` (scripts/offload-art-media.sh loops over both).
//
// New rows already land on the share when they are voiced (slimeRadio.ts,
// mandarinAudio.ts). Each old row is written, read back and hashed identical
// by storeContentFile before a conditional update clears its blob, so a row
// that fails, or that something else changed meanwhile, stays as it was.
import { contentTag, storeContentFile } from './contentFileStore'
import prisma from './prisma'

export type ContentBlobSource = 'radio' | 'mandarin'

export type ContentBlobBatch = {
  remainingRows: number
  remainingBytes: number
  processed: number
  moved: number
  freedBytes: number
  failures: Record<string, number>
  samples: string[]
  nextAfterId: number | string | null
  done: boolean
}

const MANDARIN_ID = /^[a-f0-9]{1,64}$/

function countFailure(failures: Record<string, number>, reason: string) {
  failures[reason] = (failures[reason] || 0) + 1
}

/** Read the cursor the way each table keys its rows. */
export function resolveContentCursor(
  source: ContentBlobSource,
  raw: unknown,
): number | string {
  if (source === 'mandarin') {
    const key = String(raw ?? '')
      .trim()
      .toLowerCase()
    return MANDARIN_ID.test(key) ? key : ''
  }
  const parsed = Number(raw)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 0
}

async function radioBatch(
  afterId: number,
  limit: number,
  write: boolean,
): Promise<ContentBlobBatch> {
  const where = { audioData: { not: null }, entryId: { gt: afterId } }
  const totals = await prisma.slimeRadioAudio.aggregate({
    where,
    _count: { _all: true },
    _sum: { byteLength: true },
  })
  const result: ContentBlobBatch = {
    remainingRows: totals._count._all,
    remainingBytes: Number(totals._sum.byteLength || 0),
    processed: 0,
    moved: 0,
    freedBytes: 0,
    failures: {},
    samples: [],
    nextAfterId: null,
    done: true,
  }
  if (!write) return result

  const rows = await prisma.slimeRadioAudio.findMany({
    where,
    orderBy: { entryId: 'asc' },
    take: limit,
    select: { entryId: true, audioData: true },
  })
  for (const row of rows) {
    if (!row.audioData) continue
    const bytes = new Uint8Array(row.audioData)
    const filePath = await storeContentFile(
      `audio/slime-radio/segment-${row.entryId}-${contentTag(bytes)}.wav`,
      bytes,
    )
    if (!filePath) {
      countFailure(result.failures, 'file not stored on the media share')
      continue
    }
    const updated = await prisma.slimeRadioAudio.updateMany({
      where: { entryId: row.entryId, audioData: { not: null } },
      data: { audioData: null, filePath },
    })
    if (!updated.count) {
      countFailure(result.failures, 'row changed while it was moving')
      continue
    }
    result.moved += 1
    result.freedBytes += bytes.length
    if (result.samples.length < 3) result.samples.push(filePath)
  }
  result.processed = rows.length
  result.nextAfterId = rows.length ? rows[rows.length - 1]!.entryId : null
  result.done = rows.length < limit
  return result
}

async function mandarinBatch(
  afterId: string,
  limit: number,
  write: boolean,
): Promise<ContentBlobBatch> {
  const where = {
    audioData: { not: null },
    ...(afterId ? { id: { gt: afterId } } : {}),
  }
  const totals = await prisma.mandarinAudioAsset.aggregate({
    where,
    _count: { _all: true },
    _sum: { byteLength: true },
  })
  const result: ContentBlobBatch = {
    remainingRows: totals._count._all,
    remainingBytes: Number(totals._sum.byteLength || 0),
    processed: 0,
    moved: 0,
    freedBytes: 0,
    failures: {},
    samples: [],
    nextAfterId: null,
    done: true,
  }
  if (!write) return result

  const rows = await prisma.mandarinAudioAsset.findMany({
    where,
    orderBy: { id: 'asc' },
    take: limit,
    select: { id: true, audioData: true },
  })
  for (const row of rows) {
    if (!row.audioData) continue
    const bytes = new Uint8Array(row.audioData)
    const filePath = await storeContentFile(
      `audio/mandarin/${row.id}.mp3`,
      bytes,
    )
    if (!filePath) {
      countFailure(result.failures, 'file not stored on the media share')
      continue
    }
    const updated = await prisma.mandarinAudioAsset.updateMany({
      where: { id: row.id, audioData: { not: null } },
      data: { audioData: null, filePath },
    })
    if (!updated.count) {
      countFailure(result.failures, 'row changed while it was moving')
      continue
    }
    result.moved += 1
    result.freedBytes += bytes.length
    if (result.samples.length < 3) result.samples.push(filePath)
  }
  result.processed = rows.length
  result.nextAfterId = rows.length ? rows[rows.length - 1]!.id : null
  result.done = rows.length < limit
  return result
}

export function moveContentBlobBatch(
  source: ContentBlobSource,
  afterId: number | string,
  limit: number,
  write: boolean,
): Promise<ContentBlobBatch> {
  return source === 'mandarin'
    ? mandarinBatch(String(afterId || ''), limit, write)
    : radioBatch(Number(afterId) || 0, limit, write)
}
