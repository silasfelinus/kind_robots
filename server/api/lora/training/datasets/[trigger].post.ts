// /server/api/lora/training/datasets/[trigger].post.ts
//
// Put a prepared training set into LoRA Studio: multipart image files (field
// "files") plus a "captions" JSON object of { fileName: image tags }. The
// images land in images/lora/<folder>/ (the LoRA's folder, or its trigger),
// overwriting same-named files so a re-run is safe, and become the LoRA's
// selected images with their captions. This is how a dataset built outside the
// studio (Conductor's LORA-SETS.yaml specs, from existing ArtImages) reaches a
// site LoRA: an adopted LoRA gets the set it was trained on, so Retrain works,
// and a trigger with no LoRA yet becomes a draft (name, classWord, kind,
// identityTags, architecture and baseModel fields fill it).
//
// Admin or render-box credentials. A LoRA the render box holds, or one trained
// here, keeps the dataset it was trained on.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readMultipartFormData,
} from 'h3'
import prisma from '../../../../utils/prisma'
import {
  loraErrorResponse,
  requireLoraOperator,
  saveLoraUploads,
  serializeLoraTraining,
  trainingFieldsFromInput,
  writeLoraCaptionSidecars,
} from '../../../../utils/loraTraining'
import {
  isValidLoraFolderName,
  isValidLoraTrigger,
  LORA_TRAINING_EDITABLE_STATUSES,
  LORA_TRAINING_MAX_IMAGES,
  normalizeLoraTrainingImages,
  normalizeLoraTrigger,
  type LoraTrainingStatus,
} from '~/utils/loraTraining'

const DRAFT_FIELDS = [
  'name',
  'classWord',
  'kind',
  'identityTags',
  'architecture',
  'baseModel',
] as const

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireLoraOperator(event)
    const trigger = normalizeLoraTrigger(
      decodeURIComponent(getRouterParam(event, 'trigger') || ''),
    )
    if (!isValidLoraTrigger(trigger)) {
      throw createError({ statusCode: 400, message: 'Invalid trigger word.' })
    }

    const parts = (await readMultipartFormData(event)) ?? []
    const field = (name: string) =>
      parts
        .find((part) => part.name === name && !part.filename)
        ?.data?.toString('utf8')
        .trim()
    const uploads = parts
      .filter((part) => part.name === 'files' && part.filename && part.data)
      .map((part) => ({ filename: part.filename as string, data: part.data }))
    if (!uploads.length) {
      throw createError({
        statusCode: 400,
        message: 'No image files received.',
      })
    }
    if (uploads.length > LORA_TRAINING_MAX_IMAGES) {
      throw createError({
        statusCode: 400,
        message: `A training set holds at most ${LORA_TRAINING_MAX_IMAGES} images.`,
      })
    }
    let captions: Record<string, unknown> = {}
    try {
      captions = JSON.parse(field('captions') || '{}')
    } catch {
      throw createError({ statusCode: 400, message: 'captions is not JSON.' })
    }

    let row = await prisma.loraTraining.findFirst({
      where: { trigger },
      orderBy: { version: 'desc' },
    })
    if (!row) {
      const draft = Object.fromEntries(
        DRAFT_FIELDS.map((name) => [name, field(name)]),
      )
      const fields = trainingFieldsFromInput(draft)
      row = await prisma.loraTraining.create({
        data: {
          ...fields,
          name: fields.name || trigger,
          trigger,
          version: 1,
          classWord: fields.classWord ?? '',
          baseModel: fields.baseModel ?? '',
          images: '[]',
          status: 'DRAFT',
          source: 'TRAINED',
          userId: auth.user.id,
        },
      })
    } else {
      const editable = LORA_TRAINING_EDITABLE_STATUSES.includes(
        row.status as LoraTrainingStatus,
      )
      if (!editable && row.source !== 'ADOPTED') {
        throw createError({
          statusCode: 409,
          message: `${trigger} v${row.version} is ${row.status.toLowerCase()} and keeps the dataset it was trained on. Retrain it to change the images.`,
        })
      }
    }

    const folder = row.folder || trigger
    if (!isValidLoraFolderName(folder)) {
      throw createError({ statusCode: 400, message: 'Invalid LoRA folder.' })
    }
    const saved = await saveLoraUploads(folder, uploads, true)
    const images = normalizeLoraTrainingImages(
      saved.map((file, index) => ({
        file,
        caption: captions[uploads[index]?.filename ?? ''] ?? '',
      })),
    )
    await writeLoraCaptionSidecars(folder, images)

    const updated = await prisma.loraTraining.update({
      where: { id: row.id },
      data: { folder, images: JSON.stringify(images) },
    })

    return {
      success: true,
      message: `${trigger} v${updated.version}: ${images.length} images in images/lora/${folder}.`,
      data: { training: serializeLoraTraining(updated) },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to import the dataset.')
  }
})
