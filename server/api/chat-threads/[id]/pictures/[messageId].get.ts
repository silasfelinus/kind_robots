// GET /api/chat-threads/:id/pictures/:messageId — the screenshot sent with one
// of the viewer's own texts, as base64 JPEG. Hidden while mature content is off
// when it was taken with mature content on.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  findOwnThread,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import { viewerShowsMature } from '@/server/utils/contentAccess'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    const messageId = Number(getRouterParam(event, 'messageId'))
    const picture =
      thread && Number.isSafeInteger(messageId)
        ? await prisma.chatMessagePicture.findFirst({
            where: { messageId, message: { threadId: thread.id } },
          })
        : null
    if (!picture || (picture.isMature && !viewerShowsMature(auth.user)))
      throw createError({ statusCode: 404, message: 'Picture not found.' })
    return {
      success: true,
      data: {
        jpeg: Buffer.from(picture.jpeg).toString('base64'),
        width: picture.width,
        height: picture.height,
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not load the picture.',
      statusCode: event.node.res.statusCode,
    }
  }
})
