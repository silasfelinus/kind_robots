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
  isMeshProgressStage,
  meshLeaseOwnerMatches,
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
      stage?: unknown
    }>(event)
    if (body?.stage !== undefined && !isMeshProgressStage(body.stage))
      throw createError({ statusCode: 400, message: 'Invalid mesh stage.' })
    if (!Number.isSafeInteger(id) || id <= 0)
      throw createError({ statusCode: 400, message: 'Invalid job ID.' })

    const job = await prisma.artJob.findUnique({ where: { id } })
    const now = new Date()
    const payload = parseArtJobPayload(job?.payload)
    if (
      !job ||
      !job.attemptFingerprint?.startsWith(MESH3D_FINGERPRINT_PREFIX) ||
      !isMesh3dRequest(payload) ||
      !meshLeaseOwnerMatches(job, body?.agentId, body?.attempt, now.getTime())
    )
      throw createError({ statusCode: 409, message: 'Mesh lease not owned.' })

    // Expiry does not permit another GPU attempt. The same owner can renew
    // while reconciling the original prompt. Never increment attempts here.
    const renewed = await prisma.artJob.updateMany({
      where: {
        id,
        status: 'RUNNING',
        claimedBy: job.claimedBy,
        claimedAt: job.claimedAt,
        attempts: job.attempts,
        payload: job.payload,
      },
      data: {
        claimedAt: now,
        ...(isMeshProgressStage(body.stage)
          ? {
              payload: serializeArtJobPayload({
                ...payload,
                meshProgress: {
                  attempt: job.attempts,
                  stage: body.stage,
                  reportedAt: now.toISOString(),
                },
              }),
            }
          : {}),
      },
    })
    if (renewed.count !== 1)
      throw createError({ statusCode: 409, message: 'Mesh lease changed.' })
    return {
      success: true,
      data: { jobId: id, attempt: job.attempts, claimedAt: now.toISOString() },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
