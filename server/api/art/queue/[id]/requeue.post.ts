// /server/api/art/queue/[id]/requeue.post.ts
//
// Admin action: return a stuck job to the queue. Resets it to PENDING, clears
// the claim, and (by default) resets the attempt counter so a job that
// exhausted its retries ΓÇö or a "zombie" stuck RUNNING on a dead relay ΓÇö can be
// picked up again. Used by the ArtJob dashboard's requeue button.
//
// Admin/server credentials only (same trust level as claim/complete).
import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '../../../../utils/prisma'
import {
  isMesh3dArtJobPayload,
  isVideoRestyleArtJobPayload,
} from '@/utils/artJobMedia'
import { retryFailedRestyleArtJob } from '@/server/utils/videoRestyleArtJob'
import { errorHandler } from '../../../../utils/error'
import { requireMachineUser } from '../../../../utils/authGuard'
import {
  parseArtJobPayload,
  serializeArtJobPayload,
} from '../../../../utils/artJobPayload'
import { isDreamCreationArtKey } from '../../../../utils/dailyDreamCreationArtPayload'
import { isFigureExpressionReceipt } from '~/utils/figureExpressionSheet'
import { isDreamDerivativeArtPayload } from '../../../../utils/dailyDreamDerivativeClaimContract'
import {
  refreshArtJobCheckpointResource,
  refreshArtJobLoraResources,
} from '../../../../utils/artJobResourceRefresh'

type RequeueBody = {
  resetAttempts?: boolean
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)

    if (!auth.isAdmin && !auth.isServerKey) {
      throw createError({
        statusCode: 403,
        message: 'Admin access required to requeue jobs.',
      })
    }

    const id = Number(getRouterParam(event, 'id'))

    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid job id.' })
    }

    const body = (await readBody(event).catch(() => null)) as RequeueBody | null
    const resetAttempts = body?.resetAttempts !== false

    const job = await prisma.artJob.findUnique({ where: { id } })

    if (!job) {
      throw createError({ statusCode: 404, message: `Job ${id} not found.` })
    }

    const original = parseArtJobPayload(job.payload)
    if (isFigureExpressionReceipt(original))
      throw createError({
        statusCode: 409,
        message: 'Retry expression sheets from Animator Studio.',
      })
    if (
      isDreamCreationArtKey(original.requestKey) ||
      original.dreamStudioCreation != null ||
      isDreamDerivativeArtPayload(original)
    )
      throw createError({
        statusCode: 409,
        message: 'Retry Dream Studio creation artwork from its request.',
      })
    if (isMesh3dArtJobPayload(job.payload))
      throw createError({
        statusCode: 409,
        message: 'Mesh jobs require the dedicated mesh retry contract.',
      })

    if (job.status === 'DONE') {
      throw createError({
        statusCode: 409,
        message: `Job ${id} is already DONE ΓÇö nothing to requeue.`,
      })
    }

    if (isVideoRestyleArtJobPayload(job.payload)) {
      await retryFailedRestyleArtJob(id)
      const updated = await prisma.artJob.findUnique({ where: { id } })
      return {
        success: true,
        message: `Coat Dance pilot ArtJob #${id} requeued in place for KR Relay.`,
        data: { job: updated, resourcePathsChanged: false },
        statusCode: 200,
      }
    }

    const checkpointRefresh = await refreshArtJobCheckpointResource(job.payload)
    const loraRefresh = await refreshArtJobLoraResources(checkpointRefresh.payload)
    const resourcePathsChanged = checkpointRefresh.changed || loraRefresh.changed
    const payload = loraRefresh.payload
    payload.queueRepair = {
      repairedAt: new Date().toISOString(),
      resourcePathsChanged,
      checkpointResourceId: checkpointRefresh.checkpointResourceId,
      checkpointName: checkpointRefresh.checkpointName,
      loraResourceIds: loraRefresh.loraResourceIds,
      loraNames: loraRefresh.loraNames,
    }

    const updated = await prisma.artJob.update({
      where: { id },
      data: {
        payload: serializeArtJobPayload(payload),
        status: 'PENDING',
        claimedAt: null,
        claimedBy: null,
        error: null,
        ...(resetAttempts ? { attempts: 0 } : {}),
      },
    })

    return {
      success: true,
      message: resourcePathsChanged
        ? `Job ${id} repaired from its current Resources and requeued (attempts ${updated.attempts}).`
        : `Job ${id} requeued (attempts ${updated.attempts}).`,
      data: {
        job: updated,
        resourcePathsChanged,
        checkpointResourceId: checkpointRefresh.checkpointResourceId,
        checkpointName: checkpointRefresh.checkpointName,
        loraResourceIds: loraRefresh.loraResourceIds,
        loraNames: loraRefresh.loraNames,
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500

    event.node.res.statusCode = statusCode

    return {
      success: false,
      message: handled.message || 'Failed to requeue art job.',
      statusCode,
    }
  }
})
