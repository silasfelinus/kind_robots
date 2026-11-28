// /server/api/lora/training/index.post.ts
//
// Create a LoRA training draft (or submit it straight to the render box with
// `submit: true`). A new trigger starts at version 1; retraining an existing
// LoRA goes through [id]/retrain.post.ts so versions stay ordered.
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '../../../utils/prisma'
import {
  assertTrainingReady,
  ensureLoraFolder,
  loraErrorResponse,
  requireLoraAdmin,
  serializeLoraTraining,
  trainingFieldsFromInput,
  writeLoraCaptionSidecars,
  type LoraTrainingInput,
} from '../../../utils/loraTraining'
import {
  isValidLoraTrigger,
  normalizeLoraTrainingImages,
  normalizeLoraTrigger,
} from '~/utils/loraTraining'

type CreateBody = LoraTrainingInput & { submit?: boolean }

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireLoraAdmin(event)
    const body = ((await readBody(event).catch(() => null)) ?? {}) as CreateBody

    const trigger = normalizeLoraTrigger(body.trigger)
    if (!isValidLoraTrigger(trigger)) {
      throw createError({
        statusCode: 400,
        message:
          'The trigger word must be 3-48 lowercase letters, digits or underscores, starting with a letter. Pick something the base model has never seen, like "zkkate".',
      })
    }
    const existing = await prisma.loraTraining.findFirst({
      where: { trigger },
      select: { id: true },
    })
    if (existing) {
      throw createError({
        statusCode: 409,
        message: `"${trigger}" is already a site LoRA (#${existing.id}). Retrain that one to make a new version.`,
      })
    }

    const fields = trainingFieldsFromInput(body)
    if (fields.folder) await ensureLoraFolder(fields.folder)

    const row = await prisma.loraTraining.create({
      data: {
        ...fields,
        name: fields.name || trigger,
        trigger,
        version: 1,
        classWord: fields.classWord ?? '',
        baseModel: fields.baseModel ?? '',
        images: fields.images ?? '[]',
        status: 'DRAFT',
        source: 'TRAINED',
        userId: auth.user.id,
      },
    })

    if (fields.folder && body.images !== undefined) {
      await writeLoraCaptionSidecars(
        fields.folder,
        normalizeLoraTrainingImages(body.images),
      )
    }

    let saved = row
    let notReady = ''
    if (body.submit === true) {
      try {
        await assertTrainingReady(row)
        saved = await prisma.loraTraining.update({
          where: { id: row.id },
          data: { status: 'PENDING' },
        })
      } catch (error) {
        notReady = error instanceof Error ? error.message : String(error)
      }
    }

    return {
      success: true,
      message:
        saved.status === 'PENDING'
          ? `Queued ${trigger} for training.`
          : notReady
            ? `Saved ${trigger} as a draft, not queued yet: ${notReady}`
            : `Saved ${trigger} as a draft.`,
      data: { training: serializeLoraTraining(saved) },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to create LoRA training.')
  }
})
