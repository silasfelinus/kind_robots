// PATCH /api/chat-threads/:id/responder — pick the local text model that answers
// this thread, or null for the automatic choice. Body: { responder }.
// Administrators only.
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
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { chatResponders } from '@/server/utils/serendipityChatModels'
import { pickedResponder } from '@/utils/chatResponder'
import { parseChatReplyControls } from '@/utils/chatReplyControls'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    if (!auth.isAdmin)
      throw createError({
        statusCode: 403,
        message: 'Administrator access is required.',
      })
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    if (!thread)
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    const patch = parseChatReplyControls(await readBody(event))
    if (!patch)
      throw createError({
        statusCode: 400,
        message:
          'Choose a model or enter a reply limit from 32 to 2048 tokens.',
      })
    if (
      patch.responder &&
      !pickedResponder(
        patch.responder,
        await chatResponders(viewerShowsMature(auth.user)),
      )
    )
      throw createError({
        statusCode: 400,
        message: 'That local model cannot answer right now.',
      })
    const saved = await prisma.chatThread.update({
      where: { id: thread.id, userId: auth.user.id },
      data: patch,
      select: { id: true, responder: true, replyTokens: true },
    })
    return { success: true, data: saved, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not change the responder.',
      statusCode: event.node.res.statusCode,
    }
  }
})
