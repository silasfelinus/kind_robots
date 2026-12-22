// GET /api/serendipity/mouth-art?narrator=serendipity — where each of the
// eight mouth drawings is in the art queue, for the admin review panel.
import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { SERENDIPITY_MOUTH_ART } from '@/server/utils/serendipityMouthArt'
import { errorHandler } from '@/server/utils/error'
import { mouthDrawingState, MOUTH_NARRATORS } from '@/utils/serendipityMouthArt'
import { VISEMES } from '@/utils/serendipityViseme'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireAdminApiUser(event)
    const narrator = MOUTH_NARRATORS.find(
      (name) => name === getQuery(event).narrator,
    )
    if (
      !narrator ||
      (narrator === 'sabrina' && !(auth.user && viewerShowsMature(auth.user)))
    )
      throw createError({ statusCode: 404, message: 'Mouth art unavailable.' })
    const { jobs } = SERENDIPITY_MOUTH_ART[narrator]
    const rows = await prisma.artJob.findMany({
      where: { id: { in: Object.values(jobs) } },
      select: { id: true, status: true, artImageId: true },
    })
    return {
      success: true,
      data: {
        shapes: VISEMES.map((pose) => ({
          pose,
          state: mouthDrawingState(rows.find((row) => row.id === jobs[pose])),
        })),
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Mouth art unavailable.',
      statusCode: event.node.res.statusCode,
    }
  }
})
