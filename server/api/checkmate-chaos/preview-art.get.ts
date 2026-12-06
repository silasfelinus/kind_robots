import { defineEventHandler, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { galleryThumbnailUrl } from '~/server/utils/artGalleryArchiveMedia'
import {
  CHAOS_ART_RECEIPTS,
  previewArtSources,
} from '~/server/utils/checkmateChaosArtReceipts'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    const rows = await prisma.artImage.findMany({
      where: {
        id: { in: CHAOS_ART_RECEIPTS.map((receipt) => receipt.imageId) },
        isActive: true,
        isMature: false,
      },
      select: { id: true },
    })
    const now = Date.now()
    return {
      success: true,
      data: previewArtSources(
        rows.map((row) => row.id),
        (id) => galleryThumbnailUrl(id, now),
      ),
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
