// GET /api/chat-threads/control — is Chat Friend switched on?
import { defineEventHandler, setResponseHeader } from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  chatFriendEnabled,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    return {
      success: true,
      data: { enabled: await chatFriendEnabled(), canSwitch: auth.isAdmin },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Chat Friend unavailable.',
      statusCode: event.node.res.statusCode,
    }
  }
})
