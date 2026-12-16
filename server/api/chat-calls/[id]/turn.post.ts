// POST /api/chat-calls/:id/turn — one spoken turn from the caller, already
// turned into words in their browser. The reply is queued at once.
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
  loadChatPartner,
  requireChatFriendUser,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'
import {
  addCallTurn,
  ensureCallReplyJob,
  findOwnCall,
} from '@/server/utils/chatFriendCallService'
import { parseCallTurn } from '@/utils/chatFriendCall'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const call = await findOwnCall(auth, Number(getRouterParam(event, 'id')))
    const thread = call ? await findOwnThread(auth, call.threadId) : null
    const ref = thread ? threadPartnerRef(thread) : null
    const partner = ref ? await loadChatPartner(auth, ref.kind, ref.id) : null
    if (!call || !thread || !partner)
      throw createError({ statusCode: 404, message: 'Call not found.' })
    const turn = parseCallTurn(await readBody(event))
    if (!turn)
      throw createError({
        statusCode: 400,
        message: 'Say something short, up to 600 characters.',
      })
    const saved = await addCallTurn(call, turn)
    const queued = await ensureCallReplyJob(
      auth,
      thread,
      { ...call, status: 'CONNECTED' },
      partner.system,
    )
    return {
      success: true,
      data: { saved, queued },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not send that turn.',
      statusCode: event.node.res.statusCode,
    }
  }
})
