// POST /api/chat-calls/protect-art — turn Protect art on or off (admin).
// While it is on, nobody can start a call that pauses art, and turning it on
// ends a call that is live now.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import { setChatArtHold } from '@/server/utils/chatArtHold'
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import {
  artHoldSummary,
  setProtectArt,
} from '@/server/utils/chatFriendCallService'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    if (!auth.isAdmin)
      throw createError({ statusCode: 403, message: 'Admin access required.' })
    const body = (await readBody(event)) as { protected?: unknown } | null
    if (typeof body?.protected !== 'boolean')
      throw createError({
        statusCode: 400,
        message: 'protected must be true or false.',
      })
    await setProtectArt(
      body.protected,
      auth.user.username || String(auth.user.id),
    )
    if (body.protected) await setChatArtHold(false, '')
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
      message: handled.message || 'Could not change Protect art.',
      statusCode: event.node.res.statusCode,
    }
  }
})
