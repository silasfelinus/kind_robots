import {
  createError,
  defineEventHandler,
  getRouterParam,
  sendRedirect,
  setHeader,
} from 'h3'
import prisma from '~/server/utils/prisma'
import {
  canReadArtImage,
  getMediaViewerAccessContext,
} from '~/server/utils/artImageAccess'
import {
  isMemoryCombatArtId,
  memoryCombatMediaPath,
} from '~/utils/memoryDungeon/combatArt'

const IMAGE_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
}

function missing() {
  return createError({ statusCode: 404, statusMessage: 'Art not found' })
}

export default defineEventHandler(async (event) => {
  // A normal img uses the existing first-party media session cookie. Never
  // grant access just because an ID appears in the game's render ledger.
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Vary', 'Cookie, Authorization')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  const id = Number(getRouterParam(event, 'id'))
  if (!isMemoryCombatArtId(id)) throw missing()
  const access = await getMediaViewerAccessContext(event)
  const image = await prisma.artImage.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
      isPublic: true,
      isMature: true,
      isActive: true,
      imagePath: true,
      fileType: true,
    },
  })
  if (
    !image ||
    image.isActive !== true ||
    image.isMature !== false ||
    !canReadArtImage(image, access)
  )
    throw missing()

  const path = memoryCombatMediaPath(image.imagePath)
  if (path) return sendRedirect(event, path, 302)

  const type = IMAGE_TYPES[String(image.fileType || '').toLowerCase()]
  if (!type) throw missing()
  // Repeat the exact approved metadata constraints to fail closed if the
  // record changes between the small metadata and binary queries.
  const binary = await prisma.artImage.findFirst({
    where: {
      id,
      userId: image.userId,
      isPublic: image.isPublic,
      isMature: false,
      isActive: true,
      fileType: image.fileType,
    },
    select: { imageData: true },
  })
  if (!binary?.imageData) throw missing()
  setHeader(event, 'Content-Type', type)
  return Buffer.from(binary.imageData.replace(/^data:[^,]*,/, ''), 'base64')
})
