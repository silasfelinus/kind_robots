// GET /api/chat-threads/:id/messages/:messageId — how one partner text in the
// viewer's own thread was written. Only administrators see the model's name.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  findOwnThread,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import { findThreadText, replyDetails } from '@/server/utils/chatThreadBranch'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    const message = thread
      ? await findThreadText(
          thread.id,
          Number(getRouterParam(event, 'messageId')),
        )
      : null
    if (message?.sender !== 'PARTNER')
      throw createError({ statusCode: 404, message: 'Text not found.' })
    return {
      success: true,
      data: await replyDetails(auth, message),
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not load the details.',
      statusCode: event.node.res.statusCode,
    }
  }
})
