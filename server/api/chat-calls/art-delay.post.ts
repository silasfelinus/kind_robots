// POST /api/chat-calls/art-delay { minutes } — how long art waits after a
// companion sends a text before it takes the GPU back (admin). 0 turns the
// wait off.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import { setChatArtDelay } from '@/server/utils/chatArtDelay'
import { artHoldSummary } from '@/server/utils/chatFriendCallService'
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import {
  CHAT_ART_DELAY_CHOICES,
  isChatArtDelayMinutes,
} from '@/utils/chatArtDelay'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    if (!auth.isAdmin)
      throw createError({ statusCode: 403, message: 'Admin access required.' })
    const body = (await readBody(event).catch(() => null)) as {
      minutes?: unknown
    } | null
    if (!isChatArtDelayMinutes(body?.minutes))
      throw createError({
        statusCode: 400,
        message: `minutes must be one of ${CHAT_ART_DELAY_CHOICES.join(', ')}.`,
      })
    await setChatArtDelay(
      body.minutes,
      auth.user.username || String(auth.user.id),
    )
    return {
      success: true,
      data: { ...(await artHoldSummary()), canProtect: true },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not change the art delay.',
      statusCode: event.node.res.statusCode,
    }
  }
})
