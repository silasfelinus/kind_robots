// /server/api/lora/training/[id]/samples.post.ts
//
// Queue (or re-queue) a LoRA's example renders: one ArtJob per chosen style
// and sample checkpoint, through /api/art/enqueue like any other render.
import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import {
  findTrainingOr404,
  loraErrorResponse,
  parseTrainingId,
  queueLoraSamples,
  requireLoraAdmin,
} from '../../../../utils/loraTraining'
import type { LoraSamplePlan } from '~/utils/loraTraining'

export default defineEventHandler(async (event) => {
  try {
    await requireLoraAdmin(event)
    const id = parseTrainingId(getRouterParam(event, 'id'))
    const row = await findTrainingOr404(id)
    if (row.status !== 'DONE') {
      throw createError({
        statusCode: 409,
        message: 'Samples render once the LoRA has finished training.',
      })
    }
    const body = (await readBody(event).catch(
      () => null,
    )) as Partial<LoraSamplePlan> | null

    const jobs = await queueLoraSamples(event, row, body)
    const queued = jobs.filter((job) => job.jobId).length
    const failed = jobs.length - queued

    return {
      success: queued > 0,
      message: failed
        ? `Queued ${queued} sample${queued === 1 ? '' : 's'}; ${failed} failed: ${jobs.find((job) => job.error)?.error}`
        : `Queued ${queued} sample${queued === 1 ? '' : 's'}.`,
      data: { jobs },
      statusCode: queued > 0 ? 200 : 502,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to queue samples.')
  }
})
