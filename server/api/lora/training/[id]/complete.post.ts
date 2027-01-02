// /server/api/lora/training/[id]/complete.post.ts
//
// The render box finished a training and registered the file through the LoRA
// import path (scan_loras + import_catalog), which created the Resource. Here
// the Resource gets the LoRA Studio identity (label, trigger, category,
// private), the training is marked DONE, and the example renders are queued.
import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '../../../../utils/prisma'
import { completeLoraTraining } from '../../../../utils/loraQueue'
import {
  findTrainingOr404,
  loraErrorResponse,
  parseTrainingId,
  queueLoraSamples,
  requireLoraOperator,
  serializeLoraTraining,
} from '../../../../utils/loraTraining'
import type { LoraSampleJob } from '~/utils/loraTraining'

export default defineEventHandler(async (event) => {
  try {
    await requireLoraOperator(event)
    const id = parseTrainingId(getRouterParam(event, 'id'))
    const row = await findTrainingOr404(id)
    const body = ((await readBody(event).catch(() => null)) ?? {}) as {
      resourceId?: unknown
      outputFile?: unknown
      logTail?: unknown
    }

    const resourceId = Number(body.resourceId)
    if (!Number.isSafeInteger(resourceId) || resourceId <= 0) {
      throw createError({ statusCode: 400, message: 'resourceId is required.' })
    }

    const training = serializeLoraTraining(row)
    const done = await completeLoraTraining(prisma, {
      id,
      expectedClaim: {
        status: row.status,
        claimedAt: row.claimedAt,
        claimedBy: row.claimedBy,
        attempts: row.attempts,
        outputFile: row.outputFile,
      },
      resourceId,
      resourceUpdate: {
        customLabel: `${training.name} v${training.version}`,
        defaultTrigger: training.trigger,
        triggerWords: [training.trigger, training.classWord]
          .filter(Boolean)
          .join(', '),
        description:
          `Site LoRA trained in LoRA Studio (#${training.id}) on ${training.baseModel || training.architecture}: ` +
          `${training.images.length} images, ${training.settings.epochs} epochs, dim ${training.settings.networkDim}.` +
          (training.notes ? `\n\n${training.notes}` : ''),
        loraCategory: training.kind,
        loraCategorySource: 'HUMAN',
        loraTarget:
          training.settings.textEncoderLearningRate > 0 ? 'BOTH' : 'MODEL',
        isMature: training.isMature,
        isPublic: false,
        isActive: true,
      },
      ...(typeof body.outputFile === 'string'
        ? { outputFile: body.outputFile }
        : {}),
      ...(typeof body.logTail === 'string' ? { logTail: body.logTail } : {}),
    })

    let samples: LoraSampleJob[] = []
    let sampleMessage = ''
    try {
      samples = await queueLoraSamples(event, done)
      sampleMessage = ` Queued ${samples.filter((job) => job.jobId).length} sample renders.`
    } catch (error) {
      sampleMessage = ` Samples were not queued: ${error instanceof Error ? error.message : String(error)}`
    }

    return {
      success: true,
      message: `${training.trigger} v${training.version} is Resource #${resourceId}.${sampleMessage}`,
      data: { resourceId, samples },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to complete LoRA training.')
  }
})
