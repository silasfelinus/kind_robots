// GET /api/chat-threads/:id — one thread with its texts, the partner's
// expression art and current activity. Opening it marks the replies read.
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
  expressionArt,
  findOwnThread,
  loadChatPartner,
  publicChatMessage,
  requireChatFriendUser,
  syncThreadReplies,
  threadActivity,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    const ref = thread ? threadPartnerRef(thread) : null
    const partner = ref ? await loadChatPartner(auth, ref.kind, ref.id) : null
    if (!thread || !ref || !partner)
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    await syncThreadReplies(thread.id)
    const enabled = await chatFriendEnabled()
    if (enabled) await ensureReplyJob(auth, thread, partner.system)
    const now = new Date()
    await prisma.chatMessage.updateMany({
      where: { threadId: thread.id, sender: 'PARTNER', readByUserAt: null },
      data: { readByUserAt: now },
    })
    if (thread.unreadCount)
      await prisma.chatThread.update({
        where: { id: thread.id },
        data: { unreadCount: 0 },
      })
    const messages = await prisma.chatMessage.findMany({
      where: { threadId: thread.id },
      orderBy: { id: 'desc' },
      take: 120,
    })
    const { activity, awayLine } = await threadActivity(
      thread.id,
      partner.card.name,
      partner.awayLines,
    )
    return {
      success: true,
      data: {
        enabled,
        thread: {
          id: thread.id,
          isFavorite: thread.isFavorite,
          favoriteOrder: thread.favoriteOrder,
        },
        partner: partner.card,
        expressionArt: await expressionArt(ref.kind, ref.id),
        messages: messages.reverse().map(publicChatMessage),
        activity,
        awayLine,
        canEditAwayLines: auth.isAdmin,
        awayLines: auth.isAdmin ? partner.awayLines : [],
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not load the chat.',
      statusCode: event.node.res.statusCode,
    }
  }
})
