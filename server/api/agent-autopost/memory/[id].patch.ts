// PATCH /api/agent-autopost/memory/:id — correct or pin one memory.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '../../../utils/prisma'
import { errorHandler } from '../../../utils/error'
import { requireAdminApiUser } from '../../../utils/authGuard'
import { requireAgentAutoPostConfig } from '../../../utils/agentAutoPostCast'
import { cleanAgentAutoPostMemory } from '~/utils/agentAutoPostCast'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const body = await readBody<Record<string, unknown> | null>(event)
    const id = Number(getRouterParam(event, 'id'))
    const config = await requireAgentAutoPostConfig(auth.user.id)
    const content =
      body?.content === undefined
        ? undefined
        : cleanAgentAutoPostMemory(body.content)
    const pinned = typeof body?.pinned === 'boolean' ? body.pinned : undefined
    if (content === null || (content === undefined && pinned === undefined)) {
      throw createError({
        statusCode: 400,
        message: 'A memory needs some words. Forget it to remove it.',
      })
    }
    const changed = Number.isSafeInteger(id)
      ? await prisma.agentAutoPostMemory.updateMany({
          where: { id, autoPostId: config.id },
          data: { content, pinned },
        })
      : { count: 0 }
    if (!changed.count) {
      throw createError({ statusCode: 404, message: 'Memory not found.' })
    }
    return { success: true, data: { id }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to save the memory.',
      statusCode,
    }
  }
})
