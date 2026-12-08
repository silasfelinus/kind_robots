import { defineEventHandler } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import {
  buildArtImageWhere,
  getArtImageAccessContext,
} from '~/server/utils/artImageAccess'
import { renderableArtPath } from '~/utils/artImageSrc'
import { galleryThumbnailUrl } from '~/server/utils/artGalleryArchiveMedia'
import { resolveCouchAlienArtEntries } from '~/server/utils/spaceCouchAlienArt'
import { PUBLISHED_COUCH_ART_WHERE } from '~/server/utils/spaceCouchPublishedArt'

export default defineEventHandler(async (event) => {
  try {
    const access = await getArtImageAccessContext(event)
    const entries = await resolveCouchAlienArtEntries()
    if (!entries.length) return { success: true, data: {} }
    const images = await prisma.artImage.findMany({
      where: {
        AND: [
          { id: { in: entries.map(([, id]) => id) } },
          // Curated game art is published to every player; the viewer rule
          // still decides anything else.
          { OR: [buildArtImageWhere(access), PUBLISHED_COUCH_ART_WHERE] },
        ],
      },
      select: { id: true, imagePath: true, path: true },
    })
    const byId = new Map(images.map((image) => [image.id, image]))
    const sources: Record<string, string> = {}
    for (const [key, id] of entries) {
      const image = byId.get(id)
      if (!image) continue
      sources[key] =
        renderableArtPath(image.imagePath) ||
        renderableArtPath(image.path) ||
        galleryThumbnailUrl(id)
    }
    return { success: true, data: sources }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, data: {}, message: handled.message }
  }
})
