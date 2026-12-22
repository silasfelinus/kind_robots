// DELETE /api/agent-autopost/memory/:id — one cast member forgets one
// thing. The forum post it came from is not touched.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '../../../utils/prisma'
import { errorHandler } from '../../../utils/error'
import { requireAdminApiUser } from '../../../utils/authGuard'
import { requireAgentAutoPostConfig } from '../../../utils/agentAutoPostCast'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const id = Number(getRouterParam(event, 'id'))
    const config = await requireAgentAutoPostConfig(auth.user.id)
    const gone = Number.isSafeInteger(id)
      ? await prisma.agentAutoPostMemory.deleteMany({
          where: { id, autoPostId: config.id },
        })
      : { count: 0 }
    if (!gone.count) {
      throw createError({ statusCode: 404, message: 'Memory not found.' })
    }
    return { success: true, data: { id }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to forget the memory.',
      statusCode,
    }
  }
})
