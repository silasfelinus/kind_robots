import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { galleryThumbnailUrl } from '~/server/utils/artGalleryArchiveMedia'
import { authorizedMatchCardReceipts } from '~/server/utils/checkmateChaosArtReceipts'
import { sharedOnlineMatches } from '~/server/utils/sharedOnlineMatches'
import { parseMatchQuery } from '~/server/utils/onlineMatchRequest'
import { translateOnlineMatchError } from '~/server/utils/onlineMatchHttp'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireHumanApiUser(event)
    const query = parseMatchQuery(getQuery(event))
    if (!query)
      throw createError({ statusCode: 400, message: 'Invalid match query' })
    const receipts = await authorizedMatchCardReceipts(
      auth.user.id,
      query.id,
      sharedOnlineMatches.get,
    )
    const rows = await prisma.artImage.findMany({
      where: {
        id: { in: receipts.map((receipt) => receipt.imageId) },
        isActive: true,
        isMature: false,
      },
      select: { id: true },
    })
    const ids = new Set(rows.map((row) => row.id))
    const now = Date.now()
    return {
      success: true,
      data: Object.fromEntries(
        receipts
          .filter((receipt) => ids.has(receipt.imageId))
          .map((receipt) => [
            receipt.path,
            galleryThumbnailUrl(receipt.imageId, now),
          ]),
      ),
    }
  } catch (error) {
    const failure = errorHandler(translateOnlineMatchError(error))
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
