import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
} from 'h3'
import prisma from '~/server/utils/prisma'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { viewerShowsMature } from '~/server/utils/contentAccess'
import { readArtSetDeliveryReceipt } from '~/server/utils/dreamArtSetDelivery'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const setId = Number(getRouterParam(event, 'id'))
    const body = await readBody<Record<string, unknown>>(event)
    if (
      !Number.isSafeInteger(setId) ||
      setId < 1 ||
      setId > 2147483647 ||
      !body ||
      Object.keys(body).some((k) => !['ordinal', 'jobId'].includes(k)) ||
      typeof body.ordinal !== 'number' ||
      typeof body.jobId !== 'number' ||
      !Number.isSafeInteger(body.jobId) ||
      body.jobId < 1
    )
      throw createError({ statusCode: 400, message: 'Invalid cancel receipt.' })
    const { row, job, key, fingerprint } = await readArtSetDeliveryReceipt(
      setId,
      body.ordinal,
      { id: auth.user.id, showMature: viewerShowsMature(auth.user) },
    )
    let payload
    try {
      payload = JSON.parse(job.payload)
    } catch {
      payload = null
    }
    if (
      job.id !== body.jobId ||
      payload?.dreamArtSet?.id !== setId ||
      payload?.dreamArtSet?.ordinal !== body.ordinal ||
      payload?.requestKey !== key ||
      payload?.save?.isPublic !== row.isPublic ||
      payload?.save?.isMature !== row.isMature
    )
      throw createError({
        statusCode: 409,
        message: 'Art Set receipt changed.',
      })
    if (job.status === 'CANCELLED')
      return { success: true, data: { jobId: job.id }, statusCode: 200 }
    // A running render is never interrupted by this owner action. CAS
    // prevents cancelling after the relay claims or completes this job.
    const result = await prisma.artJob.updateMany({
      where: {
        id: job.id,
        userId: auth.user.id,
        projectSlug: 'daily-dream-studio',
        attemptFingerprint: fingerprint,
        status: 'PENDING',
        payload: job.payload,
      },
      data: {
        status: 'CANCELLED',
        error: 'Cancelled by owner.',
        claimedBy: null,
        claimedAt: null,
      },
    })
    if (result.count !== 1)
      throw createError({
        statusCode: 409,
        message: 'Only waiting jobs can be cancelled.',
      })
    return { success: true, data: { jobId: job.id }, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
