// /server/api/lora/training/[id]/failed.post.ts
//
// The render box reports a training it could not finish. A retryable failure
// (the GPU was busy, the share blinked) goes back to PENDING until its attempts
// run out; anything else stops as FAILED with the trainer's own message.
import { defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '../../../../utils/prisma'
import {
  findTrainingOr404,
  loraErrorResponse,
  parseTrainingId,
  requireLoraOperator,
} from '../../../../utils/loraTraining'

const MAX_ATTEMPTS = 3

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

    if (row.status !== 'TRAINING') {
      return {
        success: true,
        message: `Training is already ${row.status.toLowerCase()}.`,
        data: { status: row.status },
        statusCode: 200,
      }
    }

    const retry = body.retryable === true && row.attempts < MAX_ATTEMPTS
    const updated = await prisma.loraTraining.update({
      where: { id },
      data: {
        status: retry ? 'PENDING' : 'FAILED',
        error: message,
        claimedAt: null,
        claimedBy: null,
        finishedAt: retry ? null : new Date(),
        ...(typeof body.logTail === 'string'
          ? { logTail: body.logTail.slice(-12000) }
          : {}),
      },
    })

    return {
      success: true,
      message: retry ? 'Returned to the queue.' : 'Marked failed.',
      data: { status: updated.status },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to record failure.')
  }
})
