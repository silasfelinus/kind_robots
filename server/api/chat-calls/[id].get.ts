// GET /api/chat-calls/:id?after= — the caller's poll during a call. Keeps the
// call alive, connects it once art finishes its picture, lands finished
// replies, queues the next reply and returns the call turns after `after`.
import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  chatFriendEnabled,
  findOwnThread,
  loadChatPartner,
  publicChatMessage,
  requireChatFriendUser,
  syncThreadReplies,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'
import {
  callMessages,
  callProblem,
  callThinking,
  endCall,
  ensureCallReplyJob,
  findOwnCall,
  protectArtState,
  publicCall,
  touchCall,
  threadCallVoice,
} from '@/server/utils/chatFriendCallService'
import { isLiveCallStatus } from '@/utils/chatFriendCall'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    let call = await findOwnCall(auth, Number(getRouterParam(event, 'id')))
    const thread = call ? await findOwnThread(auth, call.threadId) : null
    const ref = thread ? threadPartnerRef(thread) : null
    const partner = ref ? await loadChatPartner(auth, ref.kind, ref.id) : null
    if (!call || !thread || !partner)
      throw createError({ statusCode: 404, message: 'Call not found.' })
    if (isLiveCallStatus(call.status) && !(await chatFriendEnabled())) {
      await endCall(call, 'CHAT_OFF')
      call = (await prisma.chatCall.findUnique({ where: { id: call.id } }))!
    }
    call = await touchCall(call, partner.card.name)
    await syncThreadReplies(thread.id)
    if (call.status === 'CONNECTED')
      await ensureCallReplyJob(auth, thread, call, partner.system)
    const after = Number(getQuery(event).after)
    const messages = await callMessages(
      call,
      Number.isSafeInteger(after) && after > 0 ? after : 0,
    )
    const protect = await protectArtState()
    return {
      success: true,
      data: {
        call: publicCall(call, {
          voice: await threadCallVoice(thread),
          protectArt: protect.protected,
        }),
        messages: messages.map((row) => publicChatMessage(row)),
        thinking: call.status === 'CONNECTED' && (await callThinking(call)),
        problem: call.status === 'CONNECTED' ? await callProblem(call) : null,
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not reach the call.',
      statusCode: event.node.res.statusCode,
    }
  }
})
