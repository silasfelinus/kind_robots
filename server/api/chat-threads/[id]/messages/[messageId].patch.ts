// PATCH /api/chat-threads/:id/messages/:messageId — the viewer's reaction to a
// partner's text. Body: { reaction }, one of utils/chatReactions.ts or null to
// take it back. A reaction asks for no reply; the next one is told about it. An
// administrator's thumbs up on the newest text means nothing more is coming, so
// art stops waiting for an answer.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { endChatArtDelay } from '@/server/utils/chatArtDelay'
import {
  findOwnThread,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import { findThreadText } from '@/server/utils/chatThreadBranch'
import { parseReaction } from '@/utils/chatReactions'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const reaction = parseReaction(await readBody(event))
    if (reaction === undefined)
      throw createError({
        statusCode: 400,
        message: 'That reaction is not available.',
      })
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
    await prisma.chatMessage.update({
      where: { id: message.id },
      data: { reaction },
    })
    if (reaction === '👍' && auth.isAdmin) {
      const newer = await prisma.chatMessage.count({
        where: { threadId: message.threadId, id: { gt: message.id } },
      })
      if (!newer) await endChatArtDelay()
    }
    return {
      success: true,
      data: { id: message.id, reaction },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not save the reaction.',
      statusCode: event.node.res.statusCode,
    }
  }
})
