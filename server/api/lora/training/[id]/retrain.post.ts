// /server/api/lora/training/[id]/retrain.post.ts
//
// Start the next version of a site LoRA: a new draft with the same trigger,
// folder, images and settings, version + 1. The trained file is named
// <trigger>_v<version>, so earlier versions stay loadable side by side.
import { defineEventHandler, getRouterParam } from 'h3'
import prisma from '../../../../utils/prisma'
import {
  findTrainingOr404,
  loraErrorResponse,
  parseTrainingId,
  requireLoraAdmin,
  serializeLoraTraining,
} from '../../../../utils/loraTraining'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireLoraAdmin(event)
    const id = parseTrainingId(getRouterParam(event, 'id'))
    const source = await findTrainingOr404(id)

    const latest = await prisma.loraTraining.aggregate({
      where: { trigger: source.trigger },
      _max: { version: true },
    })

    const draft = await prisma.loraTraining.create({
      data: {
        status: 'DRAFT',
        source: 'TRAINED',
        name: source.name,
        trigger: source.trigger,
        version: (latest._max.version ?? source.version) + 1,
        classWord: source.classWord,
        kind: source.kind,
        identityTags: source.identityTags,
        folder: source.folder,
        architecture: source.architecture,
        baseModel: source.baseModel,
        settings: source.settings,
        images: source.images,
        samplePlan: source.samplePlan,
        notes: source.notes,
        isMature: source.isMature,
        priority: source.priority,
        sourceTrainingId: source.id,
        userId: auth.user.id,
      },
    })

    return {
      success: true,
      message: `Drafted ${draft.trigger} v${draft.version}.`,
      data: { training: serializeLoraTraining(draft) },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to start a retrain.')
  }
})
