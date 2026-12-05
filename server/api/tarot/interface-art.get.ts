import { defineEventHandler, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { getMediaViewerAccessContext } from '~/server/utils/artImageAccess'
import { attachGalleryArchiveMediaPaths } from '~/server/utils/artGalleryArchiveMedia'
import { TAROT_COSMIC_IDS } from '~/utils/tarot/cosmicArt'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const access = await getMediaViewerAccessContext(event)
  const rows = await prisma.artImage.findMany({
    where: {
      id: { in: Object.values(TAROT_COSMIC_IDS) },
      isActive: true,
      isMature: false,
      ...(access.isAdmin ? {} : { isPublic: true }),
    },
    select: { id: true, imagePath: true, designer: true },
  })
  attachGalleryArchiveMediaPaths(rows)
  const paths = new Map(rows.map((row) => [row.id, row.imagePath]))
  const data: Record<string, string> = {}
  for (const [key, id] of Object.entries(TAROT_COSMIC_IDS)) {
    const path = paths.get(id)
    if (
      path &&
      (path.startsWith('/images/') ||
        path.startsWith('/api/art/image/archive/'))
    ) {
      data[key] = path
    }
  }
  return { success: true, data }
})
