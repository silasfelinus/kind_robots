import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setHeader,
} from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { loadArtImageData } from '~/server/utils/artImageAccess'
import { resolveArtImageThumbnail } from '~/server/utils/artImageThumbnail'
import {
  verifyChaosWorkspaceMedia,
  workspaceReceipt,
} from '~/server/utils/checkmateChaosWorkspaceMedia'
import { CHAOS_WORKSPACE_DIMENSIONS } from '~/utils/checkmateChaos/workspaceArt'

export default defineEventHandler(async (event) => {
  try {
    const variant = getRouterParam(event, 'variant')
    if (variant !== 'icon' && variant !== 'card' && variant !== 'hero')
      throw createError({ statusCode: 404, message: 'Unknown artwork' })
    const query = getQuery(event)
    const receipt = workspaceReceipt(variant)
    if (!receipt || !verifyChaosWorkspaceMedia(variant, query.exp, query.sig))
      throw createError({ statusCode: 404, message: 'Artwork unavailable' })
    const row = await prisma.artImage.findFirst({
      where: { id: receipt.imageId, isActive: true, isMature: false },
      select: {
        id: true,
        updatedAt: true,
        designer: true,
        imagePath: true,
        path: true,
        fileName: true,
      },
    })
    if (!row || row.designer === 'art-archive')
      throw createError({ statusCode: 404, message: 'Artwork unavailable' })
    const image = await resolveArtImageThumbnail(
      row,
      CHAOS_WORKSPACE_DIMENSIONS[variant],
      () => loadArtImageData(row.id),
    )
    if (image.kind !== 'bytes')
      throw createError({ statusCode: 404, message: 'Artwork unavailable' })
    setHeader(event, 'Cache-Control', 'private, max-age=3600')
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    setHeader(event, 'Content-Type', 'image/webp')
    return image.buffer
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
