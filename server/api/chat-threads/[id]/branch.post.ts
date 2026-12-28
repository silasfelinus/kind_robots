// POST /api/chat-threads/:id/branch — start a new thread that carries on from
// a partner's reply. Body: { messageId, requestId }; a repeated requestId
// returns the same thread.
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
import { branchThread, findThreadText } from '@/server/utils/chatThreadBranch'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    const ref = thread ? threadPartnerRef(thread) : null
    if (!thread || !ref || !(await loadChatPartner(auth, ref.kind, ref.id)))
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    const body = (await readBody(event)) as {
      messageId?: unknown
      requestId?: unknown
    } | null
    const nonce = body?.requestId
    if (typeof nonce !== 'string' || !/^[a-f0-9]{24}$/.test(nonce))
      throw createError({ statusCode: 400, message: 'Try that again.' })
    const reply = await findThreadText(thread.id, Number(body?.messageId))
    if (reply?.sender !== 'PARTNER')
      throw createError({
        statusCode: 404,
        message: 'Pick a reply to start from.',
      })
    const branch = await branchThread(auth, thread, ref, reply, nonce)
    event.node.res.statusCode = branch.created ? 201 : 200
    return {
      success: true,
      data: branch,
      statusCode: event.node.res.statusCode,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not start a thread from there.',
      statusCode: event.node.res.statusCode,
    }
  }
})
