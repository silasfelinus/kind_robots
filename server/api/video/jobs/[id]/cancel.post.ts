import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '../../../../utils/prisma'
import { errorHandler } from '../../../../utils/error'
import { requireVoiceSettingUser } from '../../../../utils/characterVoiceSettings'
import { viewerShowsMature } from '../../../../utils/contentAccess'
import { summarizeVideoGeneratorJob } from '../../../../utils/videoGeneratorJobs'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id < 1)
      throw createError({ statusCode: 400, message: 'Invalid video job ID.' })

    const job = await prisma.artJob.findFirst({
      where: { id, userId: auth.user.id },
    })
    const summary = job && summarizeVideoGeneratorJob(job)
    if (!job || !summary || (summary.isMature && !viewerShowsMature(auth.user)))
      throw createError({ statusCode: 404, message: 'Video job unavailable.' })
    if (job.status === 'CANCELLED')
      return {
        success: true,
        statusCode: 200,
        message: 'Render cancelled.',
        data: { id },
      }
    if (
      job.status !== 'PENDING' ||
      job.claimedAt !== null ||
      job.claimedBy !== null ||
      job.artImageId !== null
    )
      throw createError({
        statusCode: 409,
        message: 'Only unclaimed queued renders can be cancelled here.',
      })

    const cancelled = await prisma.artJob.updateMany({
      where: {
        id,
        userId: auth.user.id,
        status: 'PENDING',
        claimedAt: null,
        claimedBy: null,
        artImageId: null,
        attempts: job.attempts,
        payload: job.payload,
      },
      data: {
        status: 'CANCELLED',
        error: 'Cancelled by requester before claim.',
      },
    })
    if (cancelled.count !== 1)
      throw createError({
        statusCode: 409,
        message: 'Render changed. Refresh its status before retrying.',
      })
    return {
      success: true,
      statusCode: 200,
      message: 'Render cancelled.',
      data: { id },
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      statusCode: event.node.res.statusCode,
      message: handled.message || 'Could not confirm cancellation.',
    }
  }
})
