// /server/api/lora/training/lora-resources.get.ts
//
// Search the LoRA catalog for a Resource to adopt as a site LoRA. Rows already
// linked to a LoRA Studio entry are marked so the picker can grey them out.
import { defineEventHandler, getQuery, setResponseHeader } from 'h3'
import prisma from '../../../utils/prisma'
import { loraErrorResponse } from '../../../utils/loraTraining'
import { requireAdminApiUser } from '../../../utils/authGuard'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const search = String(getQuery(event).search ?? '')
      .trim()
      .slice(0, 80)

    const rows = await prisma.resource.findMany({
      where: {
        resourceType: { in: ['LORA', 'LYCORIS'] },
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { customLabel: { contains: search } },
                { localPath: { contains: search } },
                { triggerWords: { contains: search } },
                { defaultTrigger: { contains: search } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        customLabel: true,
        localPath: true,
        defaultTrigger: true,
        imagePath: true,
        previewImageUrl: true,
        generation: true,
        isMature: true,
        isPublic: true,
        loraCategory: true,
      },
      orderBy: { id: 'desc' },
      take: 40,
    })

    const linked = rows.length
      ? await prisma.loraTraining.findMany({
          where: { resourceId: { in: rows.map((row) => row.id) } },
          select: { id: true, resourceId: true },
        })
      : []

    return {
      success: true,
      message: `${rows.length} LoRAs.`,
      data: {
        resources: rows.map((row) => ({
          ...row,
          trainingId:
            linked.find((link) => link.resourceId === row.id)?.id ?? null,
        })),
      },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to search LoRAs.')
  }
})
