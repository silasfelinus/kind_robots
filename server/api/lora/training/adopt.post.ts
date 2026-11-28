// /server/api/lora/training/adopt.post.ts
//
// Bring an existing LoRA Resource (the Zuzu cast trained by hand on the render
// box, say) into LoRA Studio as a site LoRA, so it gets samples, notes and a
// retrain path. The Resource itself is not changed.
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '../../../utils/prisma'
import {
  isValidLoraFolderName,
  isValidLoraTrigger,
  normalizeLoraFolderName,
  normalizeLoraSamplePlan,
  normalizeLoraTrainingArchitecture,
  normalizeLoraTrainingKind,
  normalizeLoraTrainingSettings,
  normalizeLoraTrigger,
} from '~/utils/loraTraining'
import {
  loraErrorResponse,
  requireLoraAdmin,
  serializeLoraTraining,
} from '../../../utils/loraTraining'

type AdoptBody = {
  resourceId?: unknown
  trigger?: unknown
  name?: unknown
  kind?: unknown
  classWord?: unknown
  baseModel?: unknown
  folder?: unknown
}

function firstTrigger(value: string | null | undefined): string {
  return normalizeLoraTrigger(String(value ?? '').split(/[,\n]/)[0])
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireLoraAdmin(event)
    const body = ((await readBody(event).catch(() => null)) ?? {}) as AdoptBody
    const resourceId = Number(body.resourceId)
    if (!Number.isSafeInteger(resourceId) || resourceId <= 0) {
      throw createError({ statusCode: 400, message: 'Pick a LoRA Resource.' })
    }

    const resource = await prisma.resource.findUnique({
      where: { id: resourceId },
      select: {
        id: true,
        name: true,
        customLabel: true,
        resourceType: true,
        localPath: true,
        defaultTrigger: true,
        triggerWords: true,
        generation: true,
        supportedServer: true,
        loraCategory: true,
        isMature: true,
      },
    })
    if (!resource || !['LORA', 'LYCORIS'].includes(resource.resourceType)) {
      throw createError({
        statusCode: 404,
        message: 'LoRA Resource not found.',
      })
    }

    const linked = await prisma.loraTraining.findFirst({
      where: { resourceId },
      select: { id: true },
    })
    if (linked) {
      throw createError({
        statusCode: 409,
        message: `Resource #${resourceId} is already site LoRA #${linked.id}.`,
      })
    }

    const trigger =
      normalizeLoraTrigger(body.trigger) ||
      firstTrigger(resource.defaultTrigger) ||
      firstTrigger(resource.triggerWords) ||
      normalizeLoraTrigger(
        (resource.localPath || resource.name)
          .split(/[\\/]/)
          .pop()
          ?.replace(/\.[^.]+$/, ''),
      )
    if (!isValidLoraTrigger(trigger)) {
      throw createError({
        statusCode: 400,
        message:
          'Give the adopted LoRA a trigger word (3-48 lowercase letters, digits or underscores).',
      })
    }

    const version = Number(
      /_v(\d+)$/.exec(resource.localPath?.replace(/\.[^.]+$/, '') || '')?.[1] ||
        1,
    )
    const clash = await prisma.loraTraining.findFirst({
      where: { trigger, version },
      select: { id: true },
    })
    if (clash) {
      throw createError({
        statusCode: 409,
        message: `${trigger} v${version} is already site LoRA #${clash.id}.`,
      })
    }

    const generation = String(
      resource.generation || resource.supportedServer || '',
    )
    const architecture = normalizeLoraTrainingArchitecture(
      /flux/i.test(generation)
        ? 'FLUX'
        : /1\.5|sd15/i.test(generation)
          ? 'SD15'
          : 'SDXL',
    )
    const kind = normalizeLoraTrainingKind(body.kind ?? resource.loraCategory)
    const folderInput = normalizeLoraFolderName(body.folder)
    const folder = isValidLoraFolderName(folderInput) ? folderInput : null

    const row = await prisma.loraTraining.create({
      data: {
        status: 'DONE',
        source: 'ADOPTED',
        name:
          String(body.name ?? '')
            .trim()
            .slice(0, 255) ||
          resource.customLabel ||
          resource.name,
        trigger,
        version,
        classWord: String(body.classWord ?? '')
          .trim()
          .slice(0, 128),
        kind,
        folder,
        architecture,
        baseModel: String(body.baseModel ?? '')
          .trim()
          .slice(0, 512),
        settings: JSON.stringify(
          normalizeLoraTrainingSettings({}, architecture, kind),
        ),
        images: '[]',
        samplePlan: JSON.stringify(normalizeLoraSamplePlan({})),
        isMature: resource.isMature,
        outputFile: resource.localPath,
        resourceId: resource.id,
        finishedAt: new Date(),
        userId: auth.user.id,
      },
    })

    return {
      success: true,
      message: `Adopted ${resource.customLabel || resource.name} as ${trigger}.`,
      data: { training: serializeLoraTraining(row) },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to adopt LoRA.')
  }
})
