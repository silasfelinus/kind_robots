import {
  createError,
  defineEventHandler,
  getCookie,
  getRouterParam,
  setHeader,
} from 'h3'
import sharp from 'sharp'
import { readDreamCardBytes } from '~/server/utils/dreamStudioCardBytes'
import { getImageStorageRoot } from '~/server/utils/imageStorageRoot'
import prisma from '~/server/utils/prisma'
import {
  validateApiKey,
  validateApiKeyString,
} from '~/server/utils/validateKey'
import { userHasRole, userIsAdmin } from '~/server/utils/authUser'
import { errorHandler } from '~/server/utils/error'
import {
  dreamStudioCardArt,
  dreamStudioCardReceiptMatches,
} from '~/utils/dreamStudioCardArt'

function unavailable(): never {
  throw createError({
    statusCode: 404,
    message: 'Composer illustration unavailable.',
  })
}

/** Family-only, exact commissioned resource-type art. No general private
 * image lookup, no redirect to a private filesystem path, no gallery or
 * public visibility changes. A missing source falls back in the composer. */
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Vary', 'Cookie, Authorization')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  try {
    let auth = await validateApiKey(event)
    if (!auth.isValid) {
      const cookie = getCookie(event, 'kind-session')?.trim()
      if (cookie) auth = await validateApiKeyString(cookie)
    }
    if (
      !auth.isValid ||
      !auth.user ||
      auth.kind === 'beta-admin-token' ||
      auth.kind === 'server' ||
      (!userHasRole(auth.user, 'FAMILY') && !userIsAdmin(auth.user))
    )
      unavailable()
    const card = dreamStudioCardArt(getRouterParam(event, 'kind'))
    if (!card) unavailable()
    const job = await prisma.artJob.findUnique({
      where: { id: card.jobId },
      select: { id: true, status: true, artImageId: true, projectSlug: true },
    })
    const image = await prisma.artImage.findUnique({
      where: {
        id: card.imageId,
        isPublic: false,
        isMature: false,
        isActive: true,
      },
      select: {
        id: true,
        isPublic: true,
        isMature: true,
        isActive: true,
        imageData: true,
        imagePath: true,
        updatedAt: true,
        fileType: true,
      },
    })
    if (
      !image ||
      !dreamStudioCardReceiptMatches(card, job, image) ||
      !['png', 'jpeg', 'jpg', 'webp'].includes(image.fileType.toLowerCase())
    )
      unavailable()
    // Decode and transcode rather than returning arbitrary MIME types.
    // Never follow an imagePath to another origin with worker credentials.
    const source = await readDreamCardBytes(image, getImageStorageRoot())
    if (!source) unavailable()
    const bytes = await sharp(source, {
      limitInputPixels: 16000000,
    })
      .resize({ width: 1024, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer()
    // Refuse delivery if the authorized source changed while reading/decoding.
    const stillAuthorized = await prisma.artImage.count({
      where: {
        id: card.imageId,
        isPublic: false,
        isMature: false,
        isActive: true,
        updatedAt: image.updatedAt,
      },
    })
    if (stillAuthorized !== 1) unavailable()
    setHeader(event, 'Content-Type', 'image/webp')
    return bytes
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      statusCode: handled.statusCode || 500,
      message: 'Composer illustration unavailable.',
    }
  }
})
