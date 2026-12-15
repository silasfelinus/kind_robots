// POST /api/chat-threads/:id/retry — ask again for a reply to the newest
// text whose reply did not finish.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  chatFriendEnabled,
  ensureReplyJob,
  findOwnThread,
  loadChatPartner,
  requireChatFriendUser,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    if (!(await chatFriendEnabled()))
      throw createError({
        statusCode: 409,
        message: 'Chat is resting right now.',
      })
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    const ref = thread ? threadPartnerRef(thread) : null
    const partner = ref ? await loadChatPartner(auth, ref.kind, ref.id) : null
    if (!thread || !partner)
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    const failed = await prisma.chatMessage.findFirst({
      where: { threadId: thread.id, sender: 'USER', status: 'FAILED' },
      orderBy: { id: 'desc' },
    })
    const answeredAfter = failed
      ? await prisma.chatMessage.count({
          where: {
            threadId: thread.id,
            sender: 'PARTNER',
            id: { gt: failed.id },
          },
        })
      : 0
    if (!failed || answeredAfter)
      throw createError({ statusCode: 404, message: 'Nothing to retry.' })
    await prisma.chatMessage.update({
      where: { id: failed.id },
      data: { status: 'DELIVERED', textJobId: null, error: null },
    })
    const queued = await ensureReplyJob(auth, thread, partner.system)
    return {
      success: true,
      data: {
        messageId: failed.id,
        queued: queued.queued,
        issue: queued.issue,
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not retry the reply.',
      statusCode: event.node.res.statusCode,
    }
  }
})
