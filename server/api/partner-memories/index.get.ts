// GET /api/partner-memories?threadId= — what a partner remembers about the
// viewer: the bond (closeness, summary, nickname, counts) and every active
// memory, pinned first. Memories are per user and partner, never shared.
import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  findOwnThread,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import {
  ensureBond,
  publicBond,
  publicMemory,
} from '@/server/utils/chatFriendMemoryService'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const thread = await findOwnThread(auth, Number(getQuery(event).threadId))
    if (!thread)
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    const bond = await ensureBond(thread)
    const memories = await prisma.partnerMemory.findMany({
      where: {
        userId: auth.user.id,
        partnerKey: thread.partnerKey,
        isActive: true,
      },
      orderBy: [{ pinned: 'desc' }, { importance: 'desc' }, { id: 'desc' }],
      take: 200,
    })
    return {
      success: true,
      data: {
        threadId: thread.id,
        bond: publicBond(bond, thread.muteFirstTexts),
        memories: memories.map(publicMemory),
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not load the memories.',
      statusCode: event.node.res.statusCode,
    }
  }
})
