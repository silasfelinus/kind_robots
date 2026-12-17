import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireMachineUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  parseArtJobPayload,
  serializeArtJobPayload,
} from '~/server/utils/artJobPayload'
import {
  isMesh3dRequest,
  meshLeaseOwnerMatches,
  MESH3D_FINGERPRINT_PREFIX,
} from '~/utils/mesh3dArtJob'
import {
  meshDigest,
  verifyMeshDelivery,
} from '~/server/utils/meshDeliveryReceipt'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin && !auth.isServerKey)
      throw createError({ statusCode: 403, message: 'Relay access required.' })

    const root = process.env.KR_MESH_PRIVATE_DELIVERY_ROOT
    if (!root || process.env.KR_MESH3D_COMPLETION_ENABLED !== 'true')
      throw createError({
        statusCode: 503,
        message: 'Mesh completion disabled.',
      })

    const id = Number(getRouterParam(event, 'id'))
    const body = await readBody<{
      agentId?: unknown
      attempt?: unknown
      deliveryReceiptSha256?: unknown
    }>(event)
    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !meshDigest(body?.deliveryReceiptSha256)
    )
      throw createError({
        statusCode: 400,
        message: 'Invalid mesh receipt request.',
      })

    const job = await prisma.artJob.findUnique({ where: { id } })
    const payload = parseArtJobPayload(job?.payload)
    const storedDelivery = payload.meshDelivery
    if (
      !job ||
      !job.attemptFingerprint?.startsWith(MESH3D_FINGERPRINT_PREFIX) ||
      !isMesh3dRequest(payload) ||
      job.artImageId !== null ||
      !['RUNNING', 'DONE'].includes(job.status) ||
      !meshLeaseOwnerMatches(
        { ...job, status: 'RUNNING' },
        body.agentId,
        body.attempt,
        Date.now(),
      )
    )
      throw createError({ statusCode: 409, message: 'Mesh attempt not owned.' })

    let delivery
    try {
      delivery = await verifyMeshDelivery(
        root,
        {
          jobId: id,
          attempt: job.attempts,
          referenceArtImageId: payload.mesh3d.referenceArtImageId,
        },
        body.deliveryReceiptSha256,
      )
    } catch {
      throw createError({
        statusCode: 409,
        message: 'Private mesh delivery could not be verified.',
      })
    }

    if (job.status === 'DONE') {
      if (JSON.stringify(storedDelivery) !== JSON.stringify(delivery))
        throw createError({
          statusCode: 409,
          message: 'Completed mesh receipt differs.',
        })
    } else {
      if (storedDelivery !== undefined)
        throw createError({
          statusCode: 409,
          message: 'Unexpected existing mesh receipt.',
        })
      const completed = await prisma.artJob.updateMany({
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
          status: 'DONE',
          error: null,
          payload: serializeArtJobPayload({
            ...payload,
            meshDelivery: delivery,
          }),
        },
      })
      if (completed.count !== 1)
        throw createError({
          statusCode: 409,
          message: 'Mesh attempt changed; reconcile before retry.',
        })
    }
    return {
      success: true,
      data: {
        jobId: id,
        attempt: job.attempts,
        status: 'DONE',
        deliveryReceiptSha256: delivery.deliveryReceiptSha256,
        catalogApproved: false,
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
