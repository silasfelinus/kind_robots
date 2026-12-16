// GET /api/chat-calls/hold — whether a voice call has art paused and whether
// art is protected from calls, for the art queue page.
import { defineEventHandler, setResponseHeader } from 'h3'
import { errorHandler } from '@/server/utils/error'
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import { artHoldSummary } from '@/server/utils/chatFriendCallService'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const hold = await artHoldSummary()
    return {
      success: true,
      data: { ...hold, canProtect: auth.isAdmin },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not read the voice call hold.',
      statusCode: event.node.res.statusCode,
    }
  }
})
