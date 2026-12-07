import { createError, defineEventHandler, setResponseHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import {
  buildArtImageWhere,
  getArtImageAccessContext,
} from '~/server/utils/artImageAccess'
import {
  galleryArchiveMediaUrl,
  galleryThumbnailUrl,
} from '~/server/utils/artGalleryArchiveMedia'
import { renderableArtPath } from '~/utils/artImageSrc'
import {
  EXPEDITION_CANDIDATE_JOBS,
  expeditionCandidateInventory,
} from '~/utils/gameOfCaptains/multiplayer/expeditionArtCandidates'

export default defineEventHandler(async (event) => {
  const auth = await requireHumanApiUser(event)
  if (!auth.isAdmin || auth.user.isGuest)
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin access required.',
    })
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const jobs = await prisma.artJob.findMany({
    where: {
      id: { in: Object.values(EXPEDITION_CANDIDATE_JOBS) },
      projectSlug: 'game-of-captains',
    },
    select: { id: true, projectSlug: true, status: true, artImageId: true },
  })
  const ids = jobs.flatMap((job) =>
    job.status === 'DONE' && job.artImageId ? [job.artImageId] : [],
  )
  const access = await getArtImageAccessContext(event)
  if (!access.isAdmin)
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin access required.',
    })
  const images = await prisma.artImage.findMany({
    where: {
      AND: [
        { id: { in: ids }, isActive: true, isMature: false },
        buildArtImageWhere(access),
      ],
    },
    select: { id: true, designer: true, imagePath: true, path: true },
  })
  const byId = new Map(images.map((image) => [image.id, image]))
  return {
    success: true,
    data: expeditionCandidateInventory(jobs, (id) => {
      const image = byId.get(id)
      if (!image) return null
      return image.designer === 'art-archive'
        ? galleryArchiveMediaUrl(id, 'full')
        : renderableArtPath(image.imagePath) ||
            renderableArtPath(image.path) ||
            galleryThumbnailUrl(id)
    }),
  }
})
