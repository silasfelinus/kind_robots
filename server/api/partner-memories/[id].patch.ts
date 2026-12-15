// PATCH /api/partner-memories/:id — edit, pin or re-rank one memory.
// Body: any of { content, kind, importance, pinned }.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import {
  findOwnMemory,
  publicMemory,
} from '@/server/utils/chatFriendMemoryService'
import { parseMemoryPatch } from '@/utils/chatFriendMemory'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const memory = await findOwnMemory(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    if (!memory)
      throw createError({ statusCode: 404, message: 'Memory not found.' })
    const patch = parseMemoryPatch(await readBody(event))
    if (!patch)
      throw createError({
        statusCode: 400,
        message: 'Nothing to change, or the new words were not allowed.',
      })
    const updated = await prisma.partnerMemory.update({
      where: { id: memory.id },
      data: patch,
    })
    return {
      success: true,
      data: { memory: publicMemory(updated) },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not change the memory.',
      statusCode: event.node.res.statusCode,
    }
  }
})
