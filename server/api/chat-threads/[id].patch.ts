// PATCH /api/chat-threads/:id — pin or unpin a thread as a favorite
// ({ isFavorite }), or mute the partner's first texts ({ muteFirstTexts }).
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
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
    const body = (await readBody(event)) as {
      isFavorite?: unknown
      muteFirstTexts?: unknown
    } | null
    if (typeof body?.muteFirstTexts === 'boolean') {
      const muted = await prisma.chatThread.update({
        where: { id: thread.id },
        data: { muteFirstTexts: body.muteFirstTexts },
      })
      return {
        success: true,
        data: {
          id: muted.id,
          isFavorite: muted.isFavorite,
          favoriteOrder: muted.favoriteOrder,
          muteFirstTexts: muted.muteFirstTexts,
        },
        statusCode: 200,
      }
    }
    if (typeof body?.isFavorite !== 'boolean')
      throw createError({
        statusCode: 400,
        message: 'isFavorite must be true or false.',
      })
    const top = body.isFavorite
      ? await prisma.chatThread.aggregate({
          where: { userId: auth.user.id, isFavorite: true },
          _max: { favoriteOrder: true },
        })
      : null
    const updated = await prisma.chatThread.update({
      where: { id: thread.id },
      data: {
        isFavorite: body.isFavorite,
        favoriteOrder: body.isFavorite
          ? thread.isFavorite
            ? thread.favoriteOrder
            : (top?._max.favoriteOrder ?? 0) + 1
          : null,
      },
    })
    return {
      success: true,
      data: {
        id: updated.id,
        isFavorite: updated.isFavorite,
        favoriteOrder: updated.favoriteOrder,
        muteFirstTexts: updated.muteFirstTexts,
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not update the chat.',
      statusCode: event.node.res.statusCode,
    }
  }
})
