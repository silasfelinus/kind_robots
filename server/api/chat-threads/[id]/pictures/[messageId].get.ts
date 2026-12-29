// GET /api/chat-threads/:id/pictures/:messageId — the screenshot sent with one
// of the viewer's own texts, or the picture a companion drew for them, as base64
// JPEG. ?full=1 is the drawn picture at its own size. A mature one is hidden
// while mature content is off.
import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { readChatDrawing } from '@/server/utils/chatDrawings'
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
    const message =
      thread && Number.isSafeInteger(messageId)
        ? await prisma.chatMessage.findFirst({
            where: { id: messageId, threadId: thread.id },
            select: { id: true, sourceMessageId: true, picture: true },
          })
        : null
    const sent = message?.picture
    const picture = sent
      ? {
          jpeg: Buffer.from(sent.jpeg).toString('base64'),
          width: sent.width,
          height: sent.height,
          isMature: sent.isMature,
        }
      : message
        ? await readChatDrawing(
            auth.user.id,
            message,
            getQuery(event).full === '1',
          )
        : null
    if (!picture || (picture.isMature && !viewerShowsMature(auth.user)))
      throw createError({ statusCode: 404, message: 'Picture not found.' })
    return {
      success: true,
      data: {
        jpeg: picture.jpeg,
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
