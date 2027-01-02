// /server/api/lora/training/[id]/failed.post.ts
//
// The render box reports a training it could not finish. A retryable failure
// (the GPU was busy, the share blinked) goes back to PENDING until its attempts
// run out; anything else stops as FAILED with the trainer's own message.
import { defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '../../../../utils/prisma'
import { failLoraTraining } from '../../../../utils/loraQueue'
import {
  findTrainingOr404,
  loraErrorResponse,
  parseTrainingId,
  requireLoraOperator,
} from '../../../../utils/loraTraining'

export default defineEventHandler(async (event) => {
  try {
    await requireLoraOperator(event)
    const id = parseTrainingId(getRouterParam(event, 'id'))
    const row = await findTrainingOr404(id)
    const body = ((await readBody(event).catch(() => null)) ?? {}) as {
      error?: unknown
      logTail?: unknown
      retryable?: unknown
    }
    const message = String(
      body.error || 'Training failed on the render box.',
    ).slice(0, 4000)

    const result = await failLoraTraining(prisma, {
      id,
      expectedClaim: {
        status: row.status,
        claimedAt: row.claimedAt,
        claimedBy: row.claimedBy,
        attempts: row.attempts,
      },
      errorMessage: message,
      retryable: body.retryable === true,
      ...(typeof body.logTail === 'string' ? { logTail: body.logTail } : {}),
    })

    return {
      success: true,
      message: result.retry ? 'Returned to the queue.' : 'Marked failed.',
      data: { status: result.status },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to record failure.')
  }
})
