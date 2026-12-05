import { defineEventHandler, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { getMediaViewerAccessContext } from '~/server/utils/artImageAccess'
import { attachGalleryArchiveMediaPaths } from '~/server/utils/artGalleryArchiveMedia'
import { TAROT_COSMIC_JOBS } from '~/utils/tarot/cosmicArt'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const access = await getMediaViewerAccessContext(event)
  const completed = await prisma.artJob.findMany({
    where: {
      id: { in: Object.values(TAROT_COSMIC_JOBS) },
      projectSlug: 'tarot-studio',
      status: 'DONE',
      artImageId: { not: null },
    },
    select: { id: true, artImageId: true },
  })
  const imagesByJob = new Map(completed.map((job) => [job.id, job.artImageId]))
  const ids = completed.flatMap((job) =>
    job.artImageId ? [job.artImageId] : [],
  )
  const rows = await prisma.artImage.findMany({
    where: {
      id: { in: ids },
      isActive: true,
      isMature: false,
      ...(access.isAdmin ? {} : { isPublic: true }),
    },
    select: { id: true, imagePath: true, designer: true },
  })
  attachGalleryArchiveMediaPaths(rows)
  const paths = new Map(rows.map((row) => [row.id, row.imagePath]))
  const data: Record<string, string> = {}
  for (const [key, id] of Object.entries(TAROT_COSMIC_JOBS)) {
    const imageId = imagesByJob.get(id)
    const path = imageId ? paths.get(imageId) : undefined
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
