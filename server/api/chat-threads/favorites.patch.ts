// PATCH /api/chat-threads/favorites — reorder the viewer's pinned chats.
// Body: { order: number[] }, every favorite thread id once, first to last.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import { parseFavoriteOrder } from '@/utils/chatFriendDock'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const order = parseFavoriteOrder(await readBody(event))
    if (!order)
      throw createError({
        statusCode: 400,
        message: 'order must list each pinned chat once.',
      })
    const pinned = await prisma.chatThread.findMany({
      where: { userId: auth.user.id, isFavorite: true },
      select: { id: true },
    })
    const known = new Set(pinned.map((row) => row.id))
    if (order.length !== known.size || order.some((id) => !known.has(id)))
      throw createError({
        statusCode: 409,
        message: 'Your pinned chats changed. Refresh and try again.',
      })
    await prisma.$transaction(
      order.map((id, index) =>
        prisma.chatThread.update({
          where: { id },
          data: { favoriteOrder: index + 1 },
        }),
      ),
    )
    return {
      success: true,
      data: { order },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not reorder pinned chats.',
      statusCode: event.node.res.statusCode,
    }
  }
})
