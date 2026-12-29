// DELETE /api/chat-threads/:id/messages/:messageId — deletes one text in the
// viewer's own thread for good, with its picture. The model no longer sees it.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import { deleteThreadText } from '@/server/utils/chatDeletion'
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
    const messageId = Number(getRouterParam(event, 'messageId'))
    if (!thread || !(await deleteThreadText(thread, messageId)))
      throw createError({ statusCode: 404, message: 'Text not found.' })
    return { success: true, data: { id: messageId }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not delete the text.',
      statusCode: event.node.res.statusCode,
    }
  }
})
