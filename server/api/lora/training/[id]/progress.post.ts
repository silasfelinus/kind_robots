// /server/api/lora/training/[id]/progress.post.ts
//
// The render box's heartbeat for a running training: phase, step, epoch, loss
// and a log tail. The reply says whether to keep going, so cancelling from
// LoRA Studio stops the trainer at its next report.
import { defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '../../../../utils/prisma'
import { recordLoraTrainingProgress } from '../../../../utils/loraQueue'
import {
  findTrainingOr404,
  loraErrorResponse,
  parseTrainingId,
  requireLoraOperator,
} from '../../../../utils/loraTraining'

function num(value: unknown): number | null {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export default defineEventHandler(async (event) => {
  try {
    await requireLoraOperator(event)
    const id = parseTrainingId(getRouterParam(event, 'id'))
    const row = await findTrainingOr404(id)
    if (row.status !== 'TRAINING') {
      return {
        success: true,
        message: `Training is ${row.status.toLowerCase()}; stop.`,
        data: { cancelled: true, status: row.status },
        statusCode: 200,
      }
    }

    const body = ((await readBody(event).catch(() => null)) ?? {}) as Record<
      string,
      unknown
    >
    const progress = {
      phase: String(body.phase || 'training').slice(0, 40),
      step: num(body.step),
      totalSteps: num(body.totalSteps),
      epoch: num(body.epoch),
      totalEpochs: num(body.totalEpochs),
      loss: num(body.loss),
      secondsPerStep: num(body.secondsPerStep),
      message:
        typeof body.message === 'string' ? body.message.slice(0, 500) : null,
      at: new Date().toISOString(),
    }

    const result = await recordLoraTrainingProgress(prisma, {
      id,
      expectedClaim: {
        status: row.status,
        claimedAt: row.claimedAt,
        claimedBy: row.claimedBy,
        attempts: row.attempts,
      },
      progress: JSON.stringify(progress),
      ...(typeof body.logTail === 'string' ? { logTail: body.logTail } : {}),
    })
    if (result.cancelled) {
      return {
        success: true,
        message: `Training is ${result.status.toLowerCase()}; stop.`,
        data: { cancelled: true, status: result.status },
        statusCode: 200,
      }
    }

    return {
      success: true,
      message: 'Progress recorded.',
      data: { cancelled: false, status: result.status },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to record progress.')
  }
})
