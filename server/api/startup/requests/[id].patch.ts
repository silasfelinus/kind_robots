// /server/api/startup/requests/[id].patch.ts
import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { startupFailure } from '@/server/utils/startupManager'

const REQUEST_STATUSES = new Set(['OPEN', 'DONE', 'DECLINED'])

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const id = Number(getRouterParam(event, 'id'))
    const body = ((await readBody(event)) ?? {}) as { status?: unknown }
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid request id.' })
    }
    if (typeof body.status !== 'string' || !REQUEST_STATUSES.has(body.status)) {
      throw createError({ statusCode: 400, message: 'Unknown request status.' })
    }
    const request = await prisma.startupLoopRequest.update({
      where: { id },
      data: { status: body.status },
    })
    return {
      success: true,
      data: {
        id: request.id,
        gameKey: request.gameKey,
        note: request.note,
        status: request.status,
        createdAt: request.createdAt.toISOString(),
      },
    }
  } catch (error) {
    return startupFailure(event, error, 'Failed to update the request.')
  }
})
