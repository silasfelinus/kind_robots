// DELETE /api/chat-threads/:id/memories — the partner forgets everything
// about the viewer: every memory, the summary and the nickname. Texts already
// sent are marked as read into memory so they are not learned again.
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
import { ensureBond, publicBond } from '@/server/utils/chatFriendMemoryService'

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
    const bond = await ensureBond(thread)
    const newest = await prisma.chatMessage.aggregate({
      where: { threadId: thread.id },
      _max: { id: true },
    })
    const [removed, updated] = await prisma.$transaction([
      prisma.partnerMemory.deleteMany({
        where: { userId: auth.user.id, partnerKey: thread.partnerKey },
      }),
      prisma.partnerBond.update({
        where: { id: bond.id },
        data: {
          nickname: null,
          rollingSummary: null,
          memoryJobId: null,
          memoryJobThrough: null,
          memoryThroughId: Math.max(bond.memoryThroughId, newest._max.id ?? 0),
          lastDigestAt: new Date(),
        },
      }),
    ])
    return {
      success: true,
      data: {
        removed: removed.count,
        bond: publicBond(updated, thread.muteFirstTexts),
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not clear the memories.',
      statusCode: event.node.res.statusCode,
    }
  }
})
