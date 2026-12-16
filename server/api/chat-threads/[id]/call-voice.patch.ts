// PATCH /api/chat-threads/:id/call-voice — pick the voice a partner speaks
// with on calls. The voice runs in the caller's browser.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  findOwnThread,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import { setCallVoice } from '@/server/utils/chatFriendCallService'
import { isCallVoice } from '@/utils/chatFriendCall'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    if (!thread)
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    const body = (await readBody(event)) as { voice?: unknown } | null
    if (!isCallVoice(body?.voice))
      throw createError({ statusCode: 400, message: 'Pick one of the voices.' })
    const voice = await setCallVoice(thread, body.voice)
    return { success: true, data: { voice }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not save the voice.',
      statusCode: event.node.res.statusCode,
    }
  }
})
