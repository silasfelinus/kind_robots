// /server/api/lora/training/[id]/submit.post.ts
//
// Send a draft (or a failed / cancelled run) to the render box. kr-lora-train
// claims PENDING rows by priority, then id, the same order the ArtJob relay
// uses.
import { createError, defineEventHandler, getRouterParam } from 'h3'
import prisma from '../../../../utils/prisma'
import {
  assertTrainingReady,
  findTrainingOr404,
  loraErrorResponse,
  parseTrainingId,
  requireLoraAdmin,
  serializeLoraTraining,
} from '../../../../utils/loraTraining'
import {
  LORA_TRAINING_EDITABLE_STATUSES,
  type LoraTrainingStatus,
} from '~/utils/loraTraining'

export default defineEventHandler(async (event) => {
  try {
    await requireLoraAdmin(event)
    const id = parseTrainingId(getRouterParam(event, 'id'))
    const row = await findTrainingOr404(id)
    if (
      !LORA_TRAINING_EDITABLE_STATUSES.includes(
        row.status as LoraTrainingStatus,
      )
    ) {
      throw createError({
        statusCode: 409,
        message: `This LoRA is ${row.status.toLowerCase()}; only drafts and stopped runs can be submitted.`,
      })
    }
    await assertTrainingReady(row)

    const updated = await prisma.loraTraining.update({
      where: { id },
      data: {
        status: 'PENDING',
        attempts: 0,
        error: null,
        progress: null,
        logTail: null,
        claimedAt: null,
        claimedBy: null,
        startedAt: null,
        finishedAt: null,
      },
    })

    return {
      success: true,
      message: `Queued ${updated.trigger} v${updated.version} for training.`,
      data: { training: serializeLoraTraining(updated) },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to submit LoRA training.')
  }
})
