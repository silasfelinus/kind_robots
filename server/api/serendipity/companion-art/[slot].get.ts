import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { artRequestKeyFingerprint } from '@/server/utils/artRequestKey'
import { loadArtImageData } from '@/server/utils/artImageAccess'
import { resolveArtImageThumbnail } from '@/server/utils/artImageThumbnail'
import { commissionedStageArt } from '@/server/utils/serendipityStageArt'
import { errorHandler } from '@/server/utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')
  const notFound = () =>
    createError({ statusCode: 404, message: 'Companion art unavailable.' })
  try {
    const auth = await requireVoiceSettingUser(event)
    const asset = commissionedStageArt(getRouterParam(event, 'slot'))
    if (!asset || (asset.mature && !viewerShowsMature(auth.user)))
      throw notFound()

    const anchor = await prisma.artJob.findFirst({
      where: {
        id: 83775,
        projectSlug: 'serendipity',
        status: 'DONE',
        artImageId: 290048,
      },
      select: { userId: true },
    })
    if (!anchor) throw notFound()
    const job = await prisma.artJob.findFirst({
      where: {
        userId: anchor.userId,
        projectSlug: 'serendipity',
        status: 'DONE',
        ...('jobId' in asset
          ? { id: asset.jobId, artImageId: asset.imageId }
          : {
              attemptFingerprint: artRequestKeyFingerprint(asset.requestKey),
              artImageId: { not: null },
            }),
      },
      orderBy: { id: 'desc' },
      select: { artImageId: true },
    })
    if (!job?.artImageId) throw notFound()
    const image = await prisma.artImage.findFirst({
      where: {
        id: job.artImageId,
        userId: anchor.userId,
        isActive: true,
        isPublic: false,
        isMature: asset.mature,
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
    const media = await resolveArtImageThumbnail(image, asset.dimensions, () =>
      loadArtImageData(image.id),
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
      message: 'Companion art unavailable.',
    }
  }
})
