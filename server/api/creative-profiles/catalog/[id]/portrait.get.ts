import { defineEventHandler, setResponseHeaders } from 'h3'
import sharp from 'sharp'
import { readArtImageBytes } from '@/server/utils/artImageBytes'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { errorHandler } from '@/server/utils/error'
import { characterPortraitArtId } from '@/server/utils/characterCatalogPortrait'
import { refuse, routeId } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import prisma from '@/server/utils/prisma'

const RASTER_TYPES = new Set(['png', 'jpeg', 'webp', 'gif', 'avif'])

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, {
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, noimageindex',
  })
  try {
    const { user } = await requireOwnSignIn(event)
    const id = routeId(event)
    if (id > 2_147_483_647) refuse(404, 'That portrait was not found.')
    const includeMature = viewerShowsMature(user)
    const character = await prisma.character.findFirst({
      where: {
        id,
        userId: user.id,
        isActive: true,
        ...(includeMature ? {} : { isMature: false }),
      },
      select: { artImageId: true, imagePath: true },
    })
    if (!character) refuse(404, 'That portrait was not found.')

    const artId =
      character.artImageId ?? characterPortraitArtId(character.imagePath)
    const image = await readArtImageBytes(artId, {
      ownerId: user.id,
      includeMature,
      maxBytes: 12 * 1024 * 1024,
    })
    if (!image || !RASTER_TYPES.has(image.fileType))
      refuse(404, 'That portrait was not found.')

    const preview = await sharp(Buffer.from(image.base64, 'base64'), {
      limitInputPixels: 24_000_000,
    })
      .rotate()
      .resize(480, 480, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer()
      .catch(() => null)
    if (!preview) refuse(404, 'That portrait was not found.')
    setResponseHeaders(event, { 'Content-Type': 'image/webp' })
    return preview
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: handled.message }
  }
})
