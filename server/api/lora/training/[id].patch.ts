// /server/api/lora/training/[id].patch.ts
//
// Edit a site LoRA. Training inputs (images, settings, base model, trigger
// class) are locked while the render box holds the row or after it trained;
// the name, notes, maturity and sample plan stay editable at every status.
import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '../../../utils/prisma'
import {
  ensureLoraFolder,
  findTrainingOr404,
  loraErrorResponse,
  parseTrainingId,
  requireLoraAdmin,
  serializeLoraTraining,
  trainingFieldsFromInput,
  writeLoraCaptionSidecars,
  type LoraTrainingInput,
} from '../../../utils/loraTraining'
import {
  LORA_TRAINING_EDITABLE_STATUSES,
  normalizeLoraTrainingImages,
  type LoraTrainingStatus,
} from '~/utils/loraTraining'

const ALWAYS_EDITABLE = new Set([
  'name',
  'notes',
  'isMature',
  'samplePlan',
  'priority',
])

export default defineEventHandler(async (event) => {
  try {
    await requireLoraAdmin(event)
    const id = parseTrainingId(getRouterParam(event, 'id'))
    const current = await findTrainingOr404(id)
    const body = ((await readBody(event).catch(() => null)) ??
      {}) as LoraTrainingInput

    const editable = LORA_TRAINING_EDITABLE_STATUSES.includes(
      current.status as LoraTrainingStatus,
    )
    const lockedFields = Object.keys(body).filter(
      (key) =>
        !ALWAYS_EDITABLE.has(key) &&
        body[key as keyof LoraTrainingInput] !== undefined,
    )
    if (!editable && lockedFields.length) {
      throw createError({
        statusCode: 409,
        message: `A ${current.status.toLowerCase()} LoRA's training inputs are locked (${lockedFields.join(', ')}). Retrain it to change them.`,
      })
    }

    const fields = trainingFieldsFromInput(body, current)
    if (!editable) {
      fields.settings = current.settings
    }
    if (fields.folder) await ensureLoraFolder(fields.folder)

    const updated = await prisma.loraTraining.update({
      where: { id },
      data: fields,
    })

    const folder = updated.folder
    if (folder && body.images !== undefined) {
      await writeLoraCaptionSidecars(
        folder,
        normalizeLoraTrainingImages(body.images),
      )
    }

    return {
      success: true,
      message: 'Saved.',
      data: { training: serializeLoraTraining(updated) },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to save LoRA training.')
  }
})
