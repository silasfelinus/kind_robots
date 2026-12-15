// GET /api/chat-threads/unread — the light check behind the corner chat
// button's badge: whether chat is on, the viewer's unread total, whether a
// reply is still on its way, and when the newest text landed. It lands
// finished replies first, so a badge rises without opening the thread list.
import { defineEventHandler, setResponseHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  chatFriendEnabled,
  requireChatFriendUser,
  syncThreadReplies,
} from '@/server/utils/chatFriendService'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const enabled = await chatFriendEnabled()
    const waiting = await prisma.chatMessage.findMany({
      where: {
        sender: 'USER',
        status: { in: ['DELIVERED', 'READ'] },
        thread: { userId: auth.user.id },
      },
      select: { threadId: true },
      distinct: ['threadId'],
      take: 12,
    })
    for (const row of waiting) await syncThreadReplies(row.threadId)
    const [totals, stillWaiting] = await Promise.all([
      prisma.chatThread.aggregate({
        where: { userId: auth.user.id },
        _sum: { unreadCount: true },
        _max: { lastMessageAt: true },
      }),
      prisma.chatMessage.count({
        where: {
          sender: 'USER',
          status: { in: ['DELIVERED', 'READ'] },
          thread: { userId: auth.user.id },
        },
      }),
    ])
    return {
      success: true,
      data: {
        enabled,
        unreadTotal: totals._sum.unreadCount ?? 0,
        waiting: stillWaiting > 0,
        latestAt: totals._max.lastMessageAt,
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not check for new texts.',
      statusCode: event.node.res.statusCode,
    }
  }
})
