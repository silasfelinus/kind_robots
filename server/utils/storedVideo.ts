// /server/utils/storedVideo.ts
//
// Streams a finished video kept as an ArtImage. Callers decide first whether
// the viewer may see it; the ArtImage itself stays private.
import {
  createError,
  getHeader,
  sendRedirect,
  setHeader,
  setResponseStatus,
  type H3Event,
} from 'h3'
import { readArtImageBytes } from './artImageBytes'

export type StoredVideo = {
  id: number
  imagePath: string | null
  fileType: string | null
  updatedAt: Date | null
}

const VIDEO_TYPES: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
}

/*
 * A <video> asks for the same file in several Range requests, and the cut is
 * a base64 LongText row, so the last few decoded cuts are kept rather than
 * read and decoded again for every range.
 */
const recent = new Map<string, Buffer>()
const RECENT_LIMIT = 3

async function readCut(id: number, version: string): Promise<Buffer | null> {
  const key = `${id}:${version}`
  const hit = recent.get(key)
  if (hit) return hit
  const stored = await readArtImageBytes(id)
  if (!stored) return null
  const bytes = Buffer.from(stored.base64, 'base64')
  recent.set(key, bytes)
  while (recent.size > RECENT_LIMIT) {
    recent.delete(recent.keys().next().value as string)
  }
  return bytes
}

function readRange(
  header: string | undefined,
  size: number,
): { start: number; end: number } | null | 'invalid' {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header?.trim() ?? '')
  if (!match) return null
  const [, from, to] = match
  if (!from && !to) return 'invalid'
  const start = from ? Number(from) : Math.max(0, size - Number(to))
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1
  return start <= end && start < size ? { start, end } : 'invalid'
}

export async function sendStoredVideo(event: H3Event, final: StoredVideo) {
  setHeader(event, 'Cache-Control', 'private, max-age=3600')
  if (
    final.imagePath &&
    !final.imagePath.includes(`/api/art/images/${final.id}/file`)
  ) {
    return sendRedirect(event, final.imagePath, 302)
  }

  const bytes = await readCut(final.id, final.updatedAt?.toISOString() ?? '')
  if (!bytes) {
    throw createError({
      statusCode: 404,
      message: 'Video bytes are unavailable.',
    })
  }

  setHeader(
    event,
    'Content-Type',
    VIDEO_TYPES[String(final.fileType || '').toLowerCase()] || 'video/mp4',
  )
  setHeader(event, 'Accept-Ranges', 'bytes')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')

  const range = readRange(getHeader(event, 'range'), bytes.length)
  if (range === 'invalid') {
    setHeader(event, 'Content-Range', `bytes */${bytes.length}`)
    setResponseStatus(event, 416)
    return ''
  }
  if (range) {
    setResponseStatus(event, 206)
    setHeader(
      event,
      'Content-Range',
      `bytes ${range.start}-${range.end}/${bytes.length}`,
    )
    setHeader(event, 'Content-Length', range.end - range.start + 1)
    return bytes.subarray(range.start, range.end + 1)
  }
  setHeader(event, 'Content-Length', bytes.length)
  return bytes
}
