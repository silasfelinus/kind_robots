import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireMachineUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  parseArtJobPayload,
  serializeArtJobPayload,
} from '~/server/utils/artJobPayload'
import {
  describeMeshRejection,
  isMesh3dRequest,
  isMeshRejectionReason,
  parseMeshRejectionDetail,
  meshLeaseOwnerMatches,
  sameMeshFailure,
  MESH3D_FINGERPRINT_PREFIX,
} from '~/utils/mesh3dArtJob'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin && !auth.isServerKey)
      throw createError({ statusCode: 403, message: 'Relay access required.' })

    const id = Number(getRouterParam(event, 'id'))
    const body = await readBody<{
      agentId?: unknown
      attempt?: unknown
      reason?: unknown
      detail?: unknown
    }>(event)
    const agentId = body?.agentId
    const attempt = body?.attempt
    const reason = body?.reason
    const detail = parseMeshRejectionDetail(body?.detail)
    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      typeof agentId !== 'string' ||
      typeof attempt !== 'number' ||
      !isMeshRejectionReason(reason) ||
      detail === null
    )
      throw createError({
        statusCode: 400,
        message: 'Invalid mesh failure request.',
      })

    const job = await prisma.artJob.findUnique({ where: { id } })
    const payload = parseArtJobPayload(job?.payload)
    const storedFailure = payload.meshFailure
    const storedDelivery = payload.meshDelivery
    if (
      !job ||
      !job.attemptFingerprint?.startsWith(MESH3D_FINGERPRINT_PREFIX) ||
      !isMesh3dRequest(payload) ||
      job.artImageId !== null
    )
      throw createError({ statusCode: 409, message: 'Mesh attempt not owned.' })

    const failure = {
      attempt,
      agentId,
      reason,
      ...(detail ? { detail } : {}),
    }
    // A lost response must not strand the relay: the same relay may ask
    // again and read back the outcome it already recorded.
    const repeated =
      job.status === 'FAILED' &&
      job.attempts === attempt &&
      sameMeshFailure(storedFailure, failure)
    if (!repeated) {
      if (
        storedDelivery !== undefined ||
        !meshLeaseOwnerMatches(job, agentId, attempt, Date.now())
      )
        throw createError({
          statusCode: 409,
          message: 'Mesh attempt not owned.',
        })
      // The claim is cleared so the dedicated mesh retry contract can replace
      // this job; the failed row stays as evidence.
      const failed = await prisma.artJob.updateMany({
        where: {
          id,
          status: 'RUNNING',
          claimedBy: job.claimedBy,
          claimedAt: job.claimedAt,
          attempts: job.attempts,
          payload: job.payload,
          artImageId: null,
        },
        data: {
          status: 'FAILED',
          claimedAt: null,
          claimedBy: null,
          error: describeMeshRejection(reason, detail),
          payload: serializeArtJobPayload({
            ...payload,
            meshFailure: failure,
          }),
        },
      })
      if (failed.count !== 1)
        throw createError({
          statusCode: 409,
          message: 'Mesh attempt changed; reconcile before retry.',
        })
    }
    return {
      success: true,
      data: { jobId: id, attempt, status: 'FAILED', reason },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
