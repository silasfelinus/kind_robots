// /server/api/admin/art-media/offload-batch.post.ts
//
// Move stored ArtImage bytes that are still in the database onto the media
// share, one batch per request, driven by scripts/offload-art-media.sh.
//
// New renders already move themselves at completion (artImageOffload.ts). This
// is for the rows written before that covered audio: 645 ACE-Step songs from
// 2026-12-10..12 held 1.76 GB of ArtImage.imageData (Silas, 2026-12-12: audio
// and anything else produced as Content lives on the share beside the images).
//
// WHY AN ENDPOINT. utils/scripts/offloadArtImageData.ts does the same job but
// needs a full checkout with a DATABASE_URL and IMAGES_PATH. The runtime image
// ships neither utils/ nor that config to the host, while the running app has
// both, which is the same reason backfill-seeds.post.ts is an endpoint.
//
// `source` picks the table: 'art' (default, ArtImage rows; `media` narrows it
// to audio or widens it to every type), 'radio' (Slime Radio segment WAVs) or
// 'mandarin' (pronunciation clips). The last two go through
// contentBlobBackfill.ts and page by their own keys.
//
// Dry run unless `write: true`. Each row goes through offloadArtImageBytes, so
// imageData is nulled only after the file is written, read back and hashed
// identical, and a row that fails is left exactly as it was. The cursor moves
// past failures, so a row that cannot move never stalls the run.
import { defineEventHandler, readBody } from 'h3'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import { AUDIO_TYPES } from '@/server/utils/artImageEncoding'
import {
  mediaShareRootIsMounted,
  offloadArtImageBytes,
} from '@/server/utils/artImageOffload'
import {
  moveContentBlobBatch,
  resolveContentCursor,
} from '@/server/utils/contentBlobBackfill'
import prisma from '@/server/utils/prisma'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 200
const MIN_BYTES = 512

type Body = {
  source?: unknown
  media?: unknown
  write?: unknown
  limit?: unknown
  afterId?: unknown
}

type Candidate = { id: number; bytes: number | bigint }

function resolveLimit(raw: unknown): number {
  const parsed = Number(raw)
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_LIMIT
  return Math.min(Math.floor(parsed), MAX_LIMIT)
}

function resolveAfterId(raw: unknown): number {
  const parsed = Number(raw)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 0
}

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const body = ((await readBody(event).catch(() => null)) || {}) as Body
    const source =
      body.source === 'radio' || body.source === 'mandarin'
        ? body.source
        : 'art'
    const media = body.media === 'all' ? 'all' : 'audio'
    const write = body.write === true
    const limit = resolveLimit(body.limit)

    const root = process.env.IMAGES_PATH?.trim()
    if (!root || !(await mediaShareRootIsMounted(root))) {
      event.node.res.statusCode = 409
      return {
        success: false,
        statusCode: 409,
        message: root
          ? 'IMAGES_PATH is set but is not a directory in this container, so nothing can move.'
          : 'IMAGES_PATH is not set in this container, so nothing can move.',
      }
    }

    if (source !== 'art') {
      const cursor = resolveContentCursor(source, body.afterId)
      const batch = await moveContentBlobBatch(source, cursor, limit, write)
      const label = source === 'radio' ? 'radio segment' : 'Mandarin clip'
      return {
        success: true,
        statusCode: 200,
        message: write
          ? `Moved ${batch.moved} of ${batch.processed} ${label} row(s).`
          : `Dry run: ${batch.remainingRows} ${label} row(s) still hold bytes in the database.`,
        data: {
          source,
          write,
          ...(write
            ? batch
            : {
                remainingRows: batch.remainingRows,
                remainingBytes: batch.remainingBytes,
              }),
          remainingRowsBeforeBatch: batch.remainingRows,
        },
      }
    }

    const afterId = resolveAfterId(body.afterId)
    const audioList = [...AUDIO_TYPES].map((type) => `'${type}'`).join(', ')
    const audioOnly =
      media === 'audio' ? `AND LOWER(fileType) IN (${audioList})` : ''
    const stillInDatabase = `
      imageData IS NOT NULL
      AND LENGTH(imageData) >= ${MIN_BYTES}
      AND (imagePath IS NULL OR imagePath = ''
        OR imagePath LIKE CONCAT('%/api/art/images/', id, '/file%'))
      ${audioOnly}`

    const totals = await prisma.$queryRawUnsafe<
      { rowCount: number | bigint; bytes: number | bigint }[]
    >(
      `SELECT COUNT(*) AS rowCount, COALESCE(SUM(LENGTH(imageData)), 0) AS bytes
       FROM ArtImage WHERE ${stillInDatabase} AND id > ?`,
      afterId,
    )
    const remainingRows = Number(totals[0]?.rowCount || 0)
    const remainingBytes = Number(totals[0]?.bytes || 0)

    if (!write) {
      return {
        success: true,
        statusCode: 200,
        message: `Dry run: ${remainingRows} ${media === 'audio' ? 'audio ' : ''}row(s) still hold bytes in the database.`,
        data: { source, media, write, remainingRows, remainingBytes },
      }
    }

    const batch = await prisma.$queryRawUnsafe<Candidate[]>(
      `SELECT id, LENGTH(imageData) AS bytes FROM ArtImage
       WHERE ${stillInDatabase} AND id > ?
       ORDER BY id ASC LIMIT ${limit}`,
      afterId,
    )

    let moved = 0
    let freedBytes = 0
    const failures: Record<string, number> = {}
    const samples: string[] = []
    for (const row of batch) {
      const result = await offloadArtImageBytes(Number(row.id))
      if (result.offloaded) {
        moved += 1
        freedBytes += Number(result.bytesFreed || 0)
        if (samples.length < 3 && result.imagePath) {
          samples.push(result.imagePath)
        }
      } else {
        const reason = (result.reason || 'unknown').slice(0, 120)
        failures[reason] = (failures[reason] || 0) + 1
      }
    }

    const lastId = batch.length ? Number(batch[batch.length - 1]!.id) : null
    return {
      success: true,
      statusCode: 200,
      message: `Moved ${moved} of ${batch.length} row(s).`,
      data: {
        source,
        media,
        write,
        processed: batch.length,
        moved,
        freedBytes,
        failures,
        samples,
        nextAfterId: lastId,
        done: batch.length < limit,
        remainingRowsBeforeBatch: remainingRows,
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
