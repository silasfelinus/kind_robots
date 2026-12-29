// DELETE /api/chat-threads/:id — deletes one of the viewer's own threads for
// good: its texts, pictures and calls, and what the partner learned in it.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import { deleteThread } from '@/server/utils/chatDeletion'
import {
  findOwnThread,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'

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
    await deleteThread(thread)
    return { success: true, data: { id: thread.id }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not delete the chat.',
      statusCode: event.node.res.statusCode,
    }
  }
})
