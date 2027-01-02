// /server/api/art/images/[id]/file.get.ts
import {
  createError,
  defineEventHandler,
  getHeader,
  getRouterParam,
  sendRedirect,
  setHeader,
  setResponseStatus,
} from 'h3'
import sharp from 'sharp'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import {
  loadArtImageData,
  matchesIfNoneMatch,
  matureHiddenFrom,
} from '~/server/utils/artImageAccess'
import { isMaturityRestricted } from '~/server/utils/contentAccess'
import { isPublishedSpaceCouchArt } from '~/server/utils/spaceCouchPublishedArt'
import { isPublishedSuperfamousArt } from '~/server/utils/superfamousPublishedArt'
import { validateApiKey } from '~/server/utils/validateKey'
import { userIsAdmin } from '../../../../utils/authUser'

const CONTENT_TYPES: Record<string, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
  m4a: 'audio/mp4',
}

// Formats worth converting. Stored webp is already small, and anything else
// is an unknown container sharp may not decode.
const TRANSCODABLE_TYPES = new Set(['png', 'jpeg', 'jpg'])

// 82 measured 8.3x smaller than the source PNG with no visible artefacts at
// card size; q90 only reached 6.3x for a much larger file.
const WEBP_QUALITY = 82

const MAX_TRANSCODE_CACHE_BYTES = 32 * 1024 * 1024
const MAX_TRANSCODE_CACHE_ENTRIES = 256
const MAX_TRANSCODE_ENTRY_BYTES = 4 * 1024 * 1024

type EncodedArtFile = {
  body: Buffer
  contentType: string
}

const transcodeCache = new Map<string, EncodedArtFile>()
const inFlightTranscodes = new Map<string, Promise<EncodedArtFile>>()
let transcodeCacheBytes = 0

function readCachedArtFile(cacheKey: string): EncodedArtFile | null {
  const hit = transcodeCache.get(cacheKey)
  if (!hit) return null
  transcodeCache.delete(cacheKey)
  transcodeCache.set(cacheKey, hit)
  return hit
}

function writeCachedArtFile(cacheKey: string, entry: EncodedArtFile): void {
  if (entry.body.length > MAX_TRANSCODE_ENTRY_BYTES) return
  const existing = transcodeCache.get(cacheKey)
  if (existing) {
    transcodeCacheBytes -= existing.body.length
    transcodeCache.delete(cacheKey)
  }
  while (
    transcodeCache.size >= MAX_TRANSCODE_CACHE_ENTRIES ||
    transcodeCacheBytes + entry.body.length > MAX_TRANSCODE_CACHE_BYTES
  ) {
    const oldestKey = transcodeCache.keys().next().value
    if (oldestKey === undefined) break
    const oldest = transcodeCache.get(oldestKey)
    transcodeCache.delete(oldestKey)
    if (oldest) transcodeCacheBytes -= oldest.body.length
  }
  transcodeCache.set(cacheKey, entry)
  transcodeCacheBytes += entry.body.length
}

async function encodeInlineArtFile(
  id: number,
  fileType: string,
): Promise<EncodedArtFile> {
  const imageData = await loadArtImageData(id)

  if (!imageData) {
    throw createError({
      statusCode: 404,
      message: 'Image bytes are unavailable.',
    })
  }

  const original = Buffer.from(imageData, 'base64')
  const canTranscode = TRANSCODABLE_TYPES.has(fileType)

  if (canTranscode) {
    try {
      const webp = await sharp(original)
        .webp({ quality: WEBP_QUALITY })
        .toBuffer()

      if (webp.length < original.length) {
        return { body: webp, contentType: 'image/webp' }
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error)
      console.error(`❌ webp transcode failed for ArtImage ${id}: ${message}`)
    }
  }

  return {
    body: original,
    contentType: CONTENT_TYPES[fileType] || 'application/octet-stream',
  }
}

async function loadEncodedInlineArtFile(
  id: number,
  fileType: string,
  cacheKey: string,
): Promise<EncodedArtFile> {
  const cached = readCachedArtFile(cacheKey)
  if (cached) return cached

  const pending = inFlightTranscodes.get(cacheKey)
  if (pending) return pending

  const work = encodeInlineArtFile(id, fileType)
    .then((entry) => {
      writeCachedArtFile(cacheKey, entry)
      return entry
    })
    .finally(() => {
      inFlightTranscodes.delete(cacheKey)
    })
  inFlightTranscodes.set(cacheKey, work)
  return work
}

export default defineEventHandler(async (event) => {
  try {
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid ArtImage ID.' })
    }

    const image = await prisma.artImage.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        imagePath: true,
        fileType: true,
        isPublic: true,
        isMature: true,
        isActive: true,
        updatedAt: true,
      },
    })

    if (!image || image.isActive === false) {
      throw createError({ statusCode: 404, message: 'Art image not found.' })
    }

    const publishedGameArt =
      isPublishedSuperfamousArt(image) ||
      (await isPublishedSpaceCouchArt(image))
    let mayView =
      publishedGameArt || (image.isPublic === true && image.isMature !== true)
    if (!mayView && getHeader(event, 'authorization')?.startsWith('Bearer ')) {
      try {
        const auth = await validateApiKey(event)
        const barred = matureHiddenFrom(
          isMaturityRestricted(auth.isValid ? auth.user : null),
          image,
        )
        mayView = Boolean(
          !barred &&
          auth.isValid &&
          auth.user &&
          (userIsAdmin(auth.user) || auth.user.id === image.userId),
        )
      } catch {
        mayView = false
      }
    }

    if (!mayView) {
      if (image.isMature === true) {
        throw createError({ statusCode: 404, message: 'Art image not found.' })
      }
      throw createError({
        statusCode: 403,
        message: 'You cannot view this image.',
      })
    }

    if (
      image.imagePath &&
      !image.imagePath.includes(`/api/art/images/${id}/file`)
    ) {
      return sendRedirect(event, versionedImagePath(image), 302)
    }

    const fileType = String(image.fileType || '').toLowerCase()
    const versionStamp = image.updatedAt
      ? new Date(image.updatedAt).getTime()
      : 0
    const etag = `"art-file-${image.id}-${versionStamp}-${fileType}"`
    const cacheControl = image.isPublic
      ? 'public, max-age=31536000, immutable'
      : 'private, max-age=3600'

    if (matchesIfNoneMatch(getHeader(event, 'if-none-match'), etag)) {
      setHeader(event, 'Cache-Control', cacheControl)
      setHeader(event, 'ETag', etag)
      setHeader(event, 'X-Content-Type-Options', 'nosniff')
      setResponseStatus(event, 304)
      return ''
    }

    /*
     * Entity art is stored as base64 PNG in the ArtImage row and served from
     * here verbatim, so a card is ~575KB on the wire (measured: 512x768 PNG,
     * 588,351 bytes; 496KB mean over nine live cards). A 213-card character
     * gallery therefore ships ~103MB. The same file at webp q82 is 69KB --
     * 8.3x smaller -- and the dimensions are already card-sized, so this is
     * purely a container-format cost with no resizing involved.
     *
     * Transcoding HERE rather than in the render queue means no migration, no
     * backfill, no re-render and no client change, and every gallery benefits
     * at once. The Cache-Control above is immutable for public art, so an
     * image converts once and is then served from CDN cache.
     */
    /*
     * NO `Vary: Accept`, AND NO ACCEPT NEGOTIATION — deliberately, and this is
     * the load-bearing part of this handler.
     *
     * Negotiating on Accept was correct HTTP, but it made the response depend
     * on a request header, which forces `Vary: Accept`, which keys the CDN
     * cache on that header's raw value. Browsers send wildly different strings
     * for it — Chrome, Firefox and Safari each send a different list, and it
     * changes between versions — so a single image fragmented into many cache
     * entries, and every one of them had to be populated by invoking this
     * function, hitting Prisma, and opening a ProxySQL session to read a
     * LongText blob.
     *
     * That matters here more than almost anywhere else in the app: this route
     * was 1591 requests in a two-hour window on 2026-08-05 — 34% of all
     * function invocations and 3x the next busiest route — because gallery
     * pages mount 140+ images at once. Fragmenting its cache multiplies
     * database sessions by exactly the factor you least want during a
     * connection-capacity incident.
     *
     * Always transcoding makes the response a pure function of the image id,
     * so one cache entry serves every client forever under the immutable
     * Cache-Control above. WebP has been universally supported since Safari 14
     * (2020), and the two fallbacks below still cover every real failure —
     * a client that somehow cannot read WebP is a far smaller risk than the
     * cache behaviour this replaces.
     */
    const cacheKey = `${image.id}:${versionStamp}:${fileType}`
    const encoded = await loadEncodedInlineArtFile(id, fileType, cacheKey)

    setHeader(event, 'Cache-Control', cacheControl)
    setHeader(event, 'ETag', etag)
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    setHeader(event, 'Content-Type', encoded.contentType)
    return encoded.body
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      statusCode: handled.statusCode || 500,
      message: handled.message || 'Failed to load art image.',
    }
  }
})

/*
 * A forced re-render writes new bytes to the SAME media path, and that path is
 * served with an hour of browser caching. Redirecting to the bare path made the
 * ArtJob card for a fresh render show the browser's cached copy of the image it
 * replaced (Silas, 2026-10-10: two tutorial-audit renders looked like the old
 * text-heavy art although the new files were correct). Each render is its own
 * ArtImage row, so its updatedAt gives the redirect a URL of its own. Only
 * site-local paths are versioned; an absolute URL may be signed.
 */
function versionedImagePath(image: {
  imagePath: string | null
  updatedAt: Date | null
}): string {
  const path = image.imagePath ?? ''
  const stamp = image.updatedAt ? new Date(image.updatedAt).getTime() : NaN
  if (
    !path.startsWith('/') ||
    path.startsWith('//') ||
    !Number.isFinite(stamp)
  ) {
    return path
  }
  return `${path}${path.includes('?') ? '&' : '?'}v=${stamp}`
}
