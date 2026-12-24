// GET /api/chat-threads/responders — the local text models an administrator may
// pick to answer a chat thread. A downloaded model the home computer cannot run
// yet is listed with ready false.
import { createError, defineEventHandler, setResponseHeader } from 'h3'
import { errorHandler } from '@/server/utils/error'
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { chatResponders } from '@/server/utils/serendipityChatModels'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    if (!auth.isAdmin)
      throw createError({
        statusCode: 403,
        message: 'Administrator access is required.',
      })
    return {
      success: true,
      data: { responders: await chatResponders(viewerShowsMature(auth.user)) },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not list the responders.',
      statusCode: event.node.res.statusCode,
    }
  }
})
