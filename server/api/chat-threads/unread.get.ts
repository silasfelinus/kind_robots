// GET /api/chat-threads/unread — the light check behind the header
// icon's badge: whether chat is on, the viewer's unread total, whether a
// reply is still on its way, and when the newest text landed. It lands
// finished replies first, so a badge rises without opening the thread list,
// and now and then sweeps partner memory and first texts in the background.
import { defineEventHandler, setResponseHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { landChatDrawings } from '@/server/utils/chatDrawings'
import {
  chatFriendEnabled,
  ensureReplyJob,
  findOwnThread,
  loadChatPartner,
  requireChatFriendUser,
  syncThreadReplies,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'
import { sweepChatMemories } from '@/server/utils/chatFriendMemoryService'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    await landChatDrawings(auth.user.id)
    const enabled = await chatFriendEnabled()
    const waiting = await prisma.chatMessage.findMany({
      where: {
        sender: 'USER',
        status: { in: ['DELIVERED', 'READ'] },
        thread: { userId: auth.user.id },
      },
      select: { threadId: true },
      distinct: ['threadId'],
      take: 12,
    })
    const sorted: number[] = []
    for (const row of waiting)
      if (await syncThreadReplies(row.threadId)) sorted.push(row.threadId)
    const partners = new Map<
      number,
      Promise<Awaited<ReturnType<typeof loadChatPartner>>>
    >()
    const partnerFor = (thread: {
      id: number
      partnerKind: string
      botId: number | null
      characterId: number | null
      forumBotId?: number | null
    }) => {
      const ref = threadPartnerRef(thread)
      if (!ref) return Promise.resolve(null)
      if (!partners.has(thread.id))
        partners.set(thread.id, loadChatPartner(auth, ref.kind, ref.id))
      return partners.get(thread.id)!
    }
    for (const id of enabled ? sorted : []) {
      const thread = await findOwnThread(auth, id)
      const partner = thread ? await partnerFor(thread) : null
      if (thread && partner) await ensureReplyJob(auth, thread, partner.system)
    }
    await sweepChatMemories(
      auth,
      enabled,
      async (thread) => (await partnerFor(thread))?.card.name ?? null,
      async (thread) => (await partnerFor(thread))?.system ?? null,
    )
    const [totals, stillWaiting] = await Promise.all([
      prisma.chatThread.aggregate({
        where: { userId: auth.user.id, passedAt: null },
        _sum: { unreadCount: true },
        _max: { lastMessageAt: true },
      }),
      prisma.chatMessage.count({
        where: {
          sender: 'USER',
          status: { in: ['DELIVERED', 'READ'] },
          thread: { userId: auth.user.id },
        },
      }),
    ])
    return {
      success: true,
      data: {
        enabled,
        unreadTotal: totals._sum.unreadCount ?? 0,
        waiting: stillWaiting > 0,
        latestAt: totals._max.lastMessageAt,
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not check for new texts.',
      statusCode: event.node.res.statusCode,
    }
  }
})
