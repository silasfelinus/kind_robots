import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setHeader,
} from 'h3'
import sharp from 'sharp'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from '~/server/utils/prisma'
import { requireChatMeshAdmin } from '~/server/utils/chatMeshAvailability'
import { readArtImageBytes } from '~/server/utils/artImageBytes'
import { errorHandler } from '~/server/utils/error'
import {
  FORGE_GALLERY_IMAGE_MAX_BYTES,
  forgeGalleryId,
  forgeGalleryVisibility,
  isForgeGalleryKind,
} from '~/utils/figureForgeGallery'
import { meshReferenceMime } from '~/utils/mesh3dArtJob'

const PAGE_SIZE = 12
const IMAGE_MAX_PIXELS = 40_000_000

const unavailable = () =>
  createError({ statusCode: 404, message: 'Gallery reference unavailable.' })

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  try {
    const { user } = await requireChatMeshAdmin(event)
    const type = getRouterParam(event, 'entityType')
    const id = forgeGalleryId(getRouterParam(event, 'id'))
    const query = getQuery(event)
    const imageId = forgeGalleryId(query.imageId)
    const before = forgeGalleryId(query.before)
    if (
      !isForgeGalleryKind(type) ||
      !id ||
      (query.imageId !== undefined && !imageId) ||
      (query.before !== undefined && !before) ||
      (imageId && before) ||
      (query.preview !== undefined && (query.preview !== '1' || !imageId))
    ) {
      throw createError({
        statusCode: 400,
        message: 'Invalid gallery request.',
      })
    }

    const visibility = forgeGalleryVisibility(user.id)
    const getSubject = async () => {
      const request = {
        where: {
          id,
          isActive: visibility.isActive,
          isMature: visibility.isMature,
          OR: [...visibility.OR],
        },
        select: { artImageId: true },
      }
      const subject =
        type === 'character'
          ? await prisma.character.findFirst(request)
          : await prisma.bot.findFirst(request)
      if (!subject) throw unavailable()
      return subject
    }

    const imageWhere = (
      subject: Awaited<ReturnType<typeof getSubject>>,
    ): Prisma.ArtImageWhereInput => ({
      isActive: visibility.isActive,
      isMature: visibility.isMature,
      fileType: { in: ['png', 'jpg', 'jpeg', 'webp'] },
      AND: [
        { OR: [...visibility.OR] },
        {
          OR: [
            ...(subject.artImageId ? [{ id: subject.artImageId }] : []),
            { EntityArtLinks: { some: { entityType: type, entityId: id } } },
            {
              ExpressionMedia: {
                is: {
                  isActive: true,
                  ...(type === 'character'
                    ? { characterId: id }
                    : { botId: id }),
                },
              },
            },
          ],
        },
      ],
    })

    if (!imageId) {
      const subject = await getSubject()
      const rows = await prisma.artImage.findMany({
        where: {
          ...imageWhere(subject),
          ...(before ? { id: { lt: before } } : {}),
        },
        orderBy: { id: 'desc' },
        take: PAGE_SIZE + 1,
        select: { id: true },
      })
      const page = rows.slice(0, PAGE_SIZE)
      return {
        success: true,
        data: {
          images: page.map(({ id: imageId }) => ({
            id: imageId,
            label:
              imageId === subject.artImageId ? 'Portrait' : 'Image #' + imageId,
          })),
          nextBefore:
            rows.length > PAGE_SIZE ? (page.at(-1)?.id ?? null) : null,
        },
      }
    }

    const getImage = async () => {
      const authorized = await prisma.artImage.findFirst({
        where: { ...imageWhere(await getSubject()), id: imageId },
        select: { updatedAt: true },
      })
      if (!authorized) throw unavailable()
      return authorized
    }
    const authorized = await getImage()
    const stored = await readArtImageBytes(imageId, {
      approvedStill: true,
      maxBytes: FORGE_GALLERY_IMAGE_MAX_BYTES,
    })
    if (!stored) throw unavailable()
    const raw = Buffer.from(stored.base64, 'base64')
    const mime = meshReferenceMime(raw)
    if (!mime || raw.length > FORGE_GALLERY_IMAGE_MAX_BYTES) throw unavailable()

    const preview = query.preview === '1'
    const decoder = sharp(raw, { limitInputPixels: IMAGE_MAX_PIXELS })
    let bytes: Buffer = raw
    try {
      const { width, height } = await decoder.metadata()
      if (!width || !height || width * height > IMAGE_MAX_PIXELS)
        throw unavailable()
      if (preview)
        bytes = await decoder
          .rotate()
          .resize(192, 192, { fit: 'inside' })
          .webp({ quality: 78 })
          .toBuffer()
    } catch {
      throw unavailable()
    }

    const fresh = await getImage()
    if (fresh.updatedAt?.getTime() !== authorized.updatedAt?.getTime())
      throw unavailable()
    setHeader(event, 'Content-Type', preview ? 'image/webp' : mime)
    setHeader(event, 'Content-Length', bytes.length)
    return bytes
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
