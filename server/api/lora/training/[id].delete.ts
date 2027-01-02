// /server/api/lora/training/[id].delete.ts
//
// Cancel a queued or running training (the render box stops at its next
// progress report), or remove a draft / failed / cancelled / adopted row. The
// images folder and any registered Resource are never deleted here.
import { createError, defineEventHandler, getRouterParam } from 'h3'
import prisma from '../../../utils/prisma'
import {
  findTrainingOr404,
  loraErrorResponse,
  parseTrainingId,
  requireLoraAdmin,
} from '../../../utils/loraTraining'

export default defineEventHandler(async (event) => {
  try {
    await requireLoraAdmin(event)
    const id = parseTrainingId(getRouterParam(event, 'id'))
    const row = await findTrainingOr404(id)

    if (row.status === 'PENDING' || row.status === 'TRAINING') {
      const cancelled = await prisma.loraTraining.updateMany({
        where: { id, status: row.status },
        data: {
          status: 'CANCELLED',
          claimedAt: null,
          claimedBy: null,
          finishedAt: new Date(),
          error: 'Cancelled from LoRA Studio.',
        },
      })
      if (cancelled.count !== 1) {
        throw createError({
          statusCode: 409,
          message: 'Training status changed; refresh before cancelling.',
        })
      }
      return {
        success: true,
        message:
          row.status === 'TRAINING'
            ? 'Cancelling: the render box stops at its next progress report.'
            : 'Cancelled.',
        data: { id, status: 'CANCELLED' },
        statusCode: 200,
      }
    }

    if (row.status === 'DONE' && row.source === 'TRAINED') {
      throw createError({
        statusCode: 409,
        message:
          'A trained LoRA keeps its record. Deactivate its Resource in the library to retire it.',
      })
    }

    await prisma.loraTraining.delete({ where: { id } })
    return {
      success: true,
      message: 'Removed.',
      data: { id, status: 'DELETED' },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to cancel LoRA training.')
  }
})
