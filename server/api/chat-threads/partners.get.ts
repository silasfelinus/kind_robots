// GET /api/chat-threads/partners?q= — preset bots and Characters to text.
import { defineEventHandler, getQuery, setResponseHeader } from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  listChatPartners,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const q = getQuery(event).q
    const data = await listChatPartners(auth, typeof q === 'string' ? q : '')
    return { success: true, data, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not load chat partners.',
      statusCode: event.node.res.statusCode,
    }
  }
})
