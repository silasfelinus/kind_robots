// /server/api/lora/training/claim.post.ts
//
// kr-lora-train claims the next PENDING training on its poll loop (pull model:
// the server never dials the render box). Highest priority first, then oldest,
// like the ArtJob relay. One training runs at a time: the GPU is the limit, so
// a live TRAINING row blocks the next claim. A training whose progress reports
// stopped for STALE_MINUTES is handed back (or failed after MAX_ATTEMPTS), and
// an abandoned TRAINING row still held by the polling agent is released before
// claiming new work.
import { defineEventHandler, readBody } from 'h3'
import prisma from '../../../utils/prisma'
import { claimLoraTraining } from '../../../utils/loraQueue'
import {
  loraErrorResponse,
  machineDataset,
  requireLoraOperator,
} from '../../../utils/loraTraining'

export default defineEventHandler(async (event) => {
  try {
    await requireLoraOperator(event)
    const body = (await readBody(event).catch(() => null)) as {
      agentId?: string | null
    } | null
    const claimedBy = body?.agentId?.trim().slice(0, 255) || 'kr-lora-train'

    const outcome = await claimLoraTraining(prisma, claimedBy)
    if (outcome.status === 'busy') {
      return {
        success: true,
        message: `Training #${outcome.running.id} is already running on ${outcome.running.claimedBy || 'another agent'}.`,
        data: { training: null },
        statusCode: 200,
      }
    }
    if (outcome.status === 'empty') {
      return {
        success: true,
        message: 'No pending LoRA trainings.',
        data: { training: null },
        statusCode: 200,
      }
    }
    if (outcome.status === 'claimed') {
      return {
        success: true,
        message: `Claimed ${outcome.training.trigger} v${outcome.training.version}.`,
        data: { training: machineDataset(outcome.training) },
        statusCode: 200,
      }
    }

    return {
      success: true,
      message: 'Queue contended; retry shortly.',
      data: { training: null },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to claim LoRA training.')
  }
})
