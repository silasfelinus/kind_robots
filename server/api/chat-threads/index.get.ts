// GET /api/chat-threads — the viewer's text threads, newest first, with the
// partner card, last text, unread count and what the partner is doing.
import { defineEventHandler, setResponseHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  chatFriendEnabled,
  encounterCard,
  ensureReplyJob,
  findOwnThread,
  loadChatPartner,
  partnerCards,
  publicChatMessage,
  requireChatFriendUser,
  syncThreadReplies,
  threadActivity,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'
import { partnerKey } from '@/utils/chatFriend'
import { originLabel, parseScene, sceneLine } from '@/utils/chatFriendEncounter'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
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
    const enabled = await chatFriendEnabled()
    for (const row of waiting) {
      await syncThreadReplies(row.threadId)
      if (!enabled) continue
      const thread = await findOwnThread(auth, row.threadId)
      const ref = thread ? threadPartnerRef(thread) : null
      const partner = ref ? await loadChatPartner(auth, ref.kind, ref.id) : null
      if (thread && partner) await ensureReplyJob(auth, thread, partner.system)
    }
    const threads = await prisma.chatThread.findMany({
      where: { userId: auth.user.id, passedAt: null },
      orderBy: [{ lastMessageAt: 'desc' }, { id: 'desc' }],
      take: 100,
    })
    const cards = await partnerCards(auth, threads)
    const items = []
    for (const thread of threads) {
      const host = cards.get(
        thread.origin === 'CROSSOVER' && thread.characterId
          ? partnerKey('CHARACTER', thread.characterId)
          : thread.partnerKey,
      )
      if (!host) continue
      const partner = encounterCard(host, thread)
      const scene = parseScene(thread.scene)
      const last = await prisma.chatMessage.findFirst({
        where: { threadId: thread.id },
        orderBy: { id: 'desc' },
      })
      const { activity } = await threadActivity(thread.id, partner.name)
      items.push({
        id: thread.id,
        partner,
        origin: thread.origin,
        originLabel: originLabel(thread.origin),
        sceneLine: scene ? sceneLine(scene) : null,
        isFavorite: thread.isFavorite,
        favoriteOrder: thread.favoriteOrder,
        unreadCount: thread.unreadCount,
        lastMessageAt: thread.lastMessageAt,
        lastMessage: last ? publicChatMessage(last) : null,
        activity,
      })
    }
    return {
      success: true,
      data: { enabled, threads: items },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not load chats.',
      statusCode: event.node.res.statusCode,
    }
  }
})
