import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  loadChatPartner,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import {
  CHAT_PARTNER_HISTORY_PAGE,
  historyWindow,
  parsePartnerHistoryQuery,
  partnerHistoryWhere,
} from '@/utils/chatPartnerThreadHistory'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const query = parsePartnerHistoryQuery(getQuery(event))
    if (!query)
      throw createError({
        statusCode: 400,
        message: 'Choose a valid conversationalist.',
      })
    if (!(await loadChatPartner(auth, query.partner.kind, query.partner.id)))
      throw createError({
        statusCode: 404,
        message: 'Conversationalist not available.',
      })
    const rows = await prisma.chatThread.findMany({
      where: partnerHistoryWhere(auth.user.id, query),
      orderBy: { id: 'desc' },
      take: CHAT_PARTNER_HISTORY_PAGE + 1,
      select: {
        id: true,
        title: true,
        createdAt: true,
        lastMessageAt: true,
        unreadCount: true,
      },
    })
    return { success: true, data: historyWindow(rows), statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not load saved threads.',
      statusCode: event.node.res.statusCode,
    }
  }
})
