import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { loadArtImageData } from '@/server/utils/artImageAccess'
import { resolveArtImageThumbnail } from '@/server/utils/artImageThumbnail'
import { mouthArtJob } from '@/server/utils/serendipityMouthArt'
import { SERENDIPITY_STAGE_ART } from '@/server/utils/serendipityStageArt'
import { parseMouthSlot } from '@/utils/serendipityMouthArt'
import { errorHandler } from '@/server/utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')
  const notFound = () =>
    createError({ statusCode: 404, message: 'Mouth shape unavailable.' })
  try {
    const auth = await requireVoiceSettingUser(event)
    const slot = parseMouthSlot(getRouterParam(event, 'slot'))
    if (!slot) throw notFound()
    const mature = slot.narrator === 'sabrina'
    if (mature && !viewerShowsMature(auth.user)) throw notFound()
    const candidate = getQuery(event).candidate === '1' && auth.isAdmin
    const jobId = mouthArtJob(slot.narrator, slot.pose, candidate)
    if (!jobId) throw notFound()

    // The mouth shapes are edits of the narrator portrait, so they belong to
    // the same owner as that portrait's ArtJob.
    const portrait = SERENDIPITY_STAGE_ART[slot.narrator]
    if (!('jobId' in portrait)) throw notFound()
    const anchor = await prisma.artJob.findFirst({
      where: {
        id: portrait.jobId,
        projectSlug: 'serendipity',
        status: 'DONE',
        artImageId: portrait.imageId,
      },
      select: { userId: true },
    })
    if (!anchor) throw notFound()
    const job = await prisma.artJob.findFirst({
      where: {
        id: jobId,
        userId: anchor.userId,
        status: 'DONE',
        artImageId: { not: null },
      },
      select: { artImageId: true },
    })
    if (!job?.artImageId) throw notFound()
    const image = await prisma.artImage.findFirst({
      where: {
        id: job.artImageId,
        userId: anchor.userId,
        isActive: true,
        isPublic: false,
        isMature: mature,
      },
      select: {
        id: true,
        updatedAt: true,
        designer: true,
        imagePath: true,
        path: true,
        fileName: true,
      },
    })
    if (!image) throw notFound()
    const media = await resolveArtImageThumbnail(
      image,
      portrait.dimensions,
      () => loadArtImageData(image.id),
    )
    if (media.kind !== 'bytes') throw notFound()
    setResponseHeader(event, 'Content-Type', 'image/webp')
    return media.buffer
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      statusCode: event.node.res.statusCode,
      message: 'Mouth shape unavailable.',
    }
  }
})
