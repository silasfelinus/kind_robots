import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import { setPitchIdeaStatus } from '@/server/utils/missionPitchIdeas'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isInteger(id) || id < 1) {
      throw createError({
        statusCode: 400,
        message: 'Idea id must be a positive integer.',
      })
    }
    const body = await readBody<{ status?: unknown }>(event)
    const idea = await setPitchIdeaStatus(id, body?.status)
    return {
      success: true,
      data: { idea },
      message: 'Idea updated.',
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      data: null,
      message: handled.message,
      statusCode: event.node.res.statusCode,
    }
  }
})
