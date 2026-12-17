// POST /api/chat-calls — start a voice call with a chat partner. The call
// rings until the running art job finishes, then connects. One call at a
// time, because calls share the home GPU with art.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  findOwnThread,
  loadChatPartner,
  requireChatFriendUser,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'
import { publicCall, startCall } from '@/server/utils/chatFriendCallService'
import { callVoiceFor } from '@/utils/chatFriendCall'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const body = (await readBody(event)) as { threadId?: unknown } | null
    const thread = await findOwnThread(auth, Number(body?.threadId))
    const ref = thread ? threadPartnerRef(thread) : null
    const partner = ref ? await loadChatPartner(auth, ref.kind, ref.id) : null
    if (!thread || !partner)
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    if (thread.origin === 'CROSSOVER')
      throw createError({
        statusCode: 409,
        message: 'A crossover is texts only, so there is no one to call.',
      })
    const call = await startCall(auth, thread)
    return {
      success: true,
      data: {
        call: publicCall(call, {
          voice: callVoiceFor(thread.partnerKey, thread.callVoice),
          protectArt: false,
        }),
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not start the call.',
      statusCode: event.node.res.statusCode,
    }
  }
})
