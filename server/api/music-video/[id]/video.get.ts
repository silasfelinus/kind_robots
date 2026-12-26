import { createError, defineEventHandler } from 'h3'
import prisma from '@/server/utils/prisma'
import { getMediaViewerAccessContext } from '@/server/utils/artImageAccess'
import { errorHandler } from '@/server/utils/error'
import { sendStoredVideo } from '@/server/utils/storedVideo'
import { readMusicVideoId } from '@/server/utils/musicVideo'
import { canPlayMusicVideoFinal } from '@/utils/musicVideoAccess'

// Silas, 2026-10-07: the Play gallery plays a public video's final cut for
// anyone allowed to see the video. The cut is a private ArtImage made by the
// export step, so it streams from here behind the video's own visibility
// rather than becoming public art.
export default defineEventHandler(async (event) => {
  try {
    const viewer = await getMediaViewerAccessContext(event)
    const record = await prisma.musicVideo.findUnique({
      where: { id: readMusicVideoId(event) },
      select: { userId: true, isPublic: true, finalArtImageId: true },
    })
    const final = record?.finalArtImageId
      ? await prisma.artImage.findUnique({
          where: { id: record.finalArtImageId },
          select: {
            id: true,
            userId: true,
            isActive: true,
            isMature: true,
            imagePath: true,
            fileType: true,
            updatedAt: true,
          },
        })
      : null
    if (!record || !final || !canPlayMusicVideoFinal(record, final, viewer)) {
      throw createError({ statusCode: 404, message: 'Video not found.' })
    }

    return await sendStoredVideo(event, final)
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
