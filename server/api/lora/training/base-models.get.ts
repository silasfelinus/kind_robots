// /server/api/lora/training/base-models.get.ts
//
// The checkpoints a LoRA can be trained on. SDXL-family and SD 1.5 trainings
// take a catalog checkpoint's localPath (the same string CheckpointLoaderSimple
// and /api/art/enqueue take); FLUX trainings take a FLUX.1 diffusion model.
import { defineEventHandler, setResponseHeader } from 'h3'
import prisma from '../../../utils/prisma'
import { loraErrorResponse } from '../../../utils/loraTraining'
import { requireAdminApiUser } from '../../../utils/authGuard'

function familyOf(localPath: string, resourceType: string) {
  if (resourceType === 'DIFFUSION_MODEL') return 'FLUX'
  const top = localPath.split(/[\\/]/)[0]?.toUpperCase() ?? ''
  if (top === 'SD15' || top === 'SD1.5') return 'SD15'
  return 'SDXL'
}

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')

    const rows = await prisma.resource.findMany({
      where: {
        isActive: true,
        localPath: { not: null },
        OR: [
          { resourceType: 'CHECKPOINT' },
          {
            resourceType: 'DIFFUSION_MODEL',
            localPath: { contains: 'flux' },
          },
        ],
      },
      select: {
        id: true,
        name: true,
        customLabel: true,
        localPath: true,
        resourceType: true,
        isMature: true,
      },
      orderBy: { localPath: 'asc' },
      take: 1000,
    })

    return {
      success: true,
      message: `${rows.length} base models.`,
      data: {
        models: rows
          .filter((row) => row.localPath)
          .map((row) => ({
            id: row.id,
            label: row.customLabel || row.name,
            localPath: row.localPath as string,
            architecture: familyOf(row.localPath as string, row.resourceType),
            isMature: row.isMature,
          })),
      },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to load base models.')
  }
})
