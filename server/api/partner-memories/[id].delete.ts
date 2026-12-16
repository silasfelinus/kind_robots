// DELETE /api/partner-memories/:id — forget one memory for good.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import { findOwnMemory } from '@/server/utils/chatFriendMemoryService'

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
    await prisma.partnerMemory.delete({ where: { id: memory.id } })
    return { success: true, data: { id: memory.id }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not forget the memory.',
      statusCode: event.node.res.statusCode,
    }
  }
})
