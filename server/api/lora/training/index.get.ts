// /server/api/lora/training/index.get.ts
//
// Admin > LoRA Studio list: every site LoRA (trained here or adopted), with its
// registered Resource, plus the images/lora/ folders waiting to become one.
import { defineEventHandler, setResponseHeader } from 'h3'
import prisma from '../../../utils/prisma'
import {
  listLoraFolders,
  loraErrorResponse,
  serializeLoraTraining,
} from '../../../utils/loraTraining'
import { requireAdminApiUser } from '../../../utils/authGuard'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')

    const [rows, folders, control] = await Promise.all([
      prisma.loraTraining.findMany({ orderBy: { id: 'desc' }, take: 500 }),
      listLoraFolders(),
      prisma.queueControl.findUnique({ where: { id: 1 } }).catch(() => null),
    ])

    const resourceIds = rows
      .map((row) => row.resourceId)
      .filter((id): id is number => Number.isInteger(id))
    const resources = resourceIds.length
      ? await prisma.resource.findMany({
          where: { id: { in: resourceIds } },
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
          },
        })
      : []

    return {
      success: true,
      message: `${rows.length} LoRA${rows.length === 1 ? '' : 's'}.`,
      data: {
        trainings: rows.map((row) => ({
          ...serializeLoraTraining(row),
          logTail: null,
          resource:
            resources.find((resource) => resource.id === row.resourceId) ??
            null,
        })),
        folders,
        queue: {
          paused: control?.paused === true,
          pausedBy: control?.pausedBy ?? null,
          note: control?.note ?? null,
        },
      },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to load LoRA Studio.')
  }
})
