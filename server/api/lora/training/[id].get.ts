// /server/api/lora/training/[id].get.ts
//
// One site LoRA in full: its settings, its folder's images (selected or not),
// its training log tail and its sample renders with their current job status.
import { defineEventHandler, getRouterParam, setResponseHeader } from 'h3'
import prisma from '../../../utils/prisma'
import {
  findTrainingOr404,
  listLoraFolderImages,
  loraErrorResponse,
  parseTrainingId,
  sampleGallery,
  serializeLoraTraining,
} from '../../../utils/loraTraining'
import { requireAdminApiUser } from '../../../utils/authGuard'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const row = await findTrainingOr404(
      parseTrainingId(getRouterParam(event, 'id')),
    )
    const training = serializeLoraTraining(row)

    const [folderImages, samples, resource, versions] = await Promise.all([
      training.folder ? listLoraFolderImages(training.folder) : [],
      sampleGallery(training.sampleJobs),
      row.resourceId
        ? prisma.resource.findUnique({
            where: { id: row.resourceId },
            select: {
              id: true,
              name: true,
              customLabel: true,
              localPath: true,
              imagePath: true,
              previewImageUrl: true,
              isActive: true,
              isMature: true,
              isPublic: true,
              generation: true,
              defaultTrigger: true,
              triggerWords: true,
            },
          })
        : null,
      prisma.loraTraining.findMany({
        where: { trigger: row.trigger },
        select: { id: true, version: true, status: true, resourceId: true },
        orderBy: { version: 'asc' },
      }),
    ])

    return {
      success: true,
      message: `${training.name} v${training.version}`,
      data: { training, folderImages, samples, resource, versions },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to load LoRA training.')
  }
})
