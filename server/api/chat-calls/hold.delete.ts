// DELETE /api/chat-calls/hold — Unpause art: ends whichever voice call holds
// the GPU, sends that caller back to texting, lifts a chat hold and ends the
// art delay running now (admin).
import { createError, defineEventHandler, setResponseHeader } from 'h3'
import { errorHandler } from '@/server/utils/error'
import { endChatArtDelay } from '@/server/utils/chatArtDelay'
import { setChatArtHold } from '@/server/utils/chatArtHold'
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import {
  artHoldSummary,
  endLiveCallForArt,
} from '@/server/utils/chatFriendCallService'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    if (!auth.isAdmin)
      throw createError({ statusCode: 403, message: 'Admin access required.' })
    const ended = await endLiveCallForArt(
      auth.user.username || String(auth.user.id),
    )
    await setChatArtHold(false, '')
    await endChatArtDelay()
    return {
      success: true,
      data: { ended, ...(await artHoldSummary()), canProtect: true },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not end the voice call.',
      statusCode: event.node.res.statusCode,
    }
  }
})
