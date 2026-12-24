// /server/api/relations/index.get.ts
// GET /api/relations — every relation touching the current user (both sides).

import prisma from '../../utils/prisma'
import {
  friendProfileCandidates,
  publicUserVisibility,
} from '../../utils/publicUserVisibility'
import { getCurrentUserId } from './../../utils/auth'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const userId = await getCurrentUserId(event)
  if (!userId) {
    setResponseStatus(event, 401)
    return { success: false, message: 'Not authenticated.', data: [] }
  }

  const data = await prisma.userRelation.findMany({
    where: { OR: [{ userId }, { relatedUserId: userId }] },
    orderBy: { createdAt: 'desc' },
  })

  if (getQuery(event).includePublicProfiles !== '1') {
    return { success: true, message: 'Relations retrieved.', data }
  }

  const accepted = friendProfileCandidates(userId, data)
  const publicFriends = accepted.length
    ? await prisma.user.findMany({
        where: { ...publicUserVisibility, id: { in: accepted } },
        select: { id: true },
      })
    : []

  return {
    success: true,
    message: 'Relations retrieved.',
    data,
    meta: { publicFriendIds: publicFriends.map(({ id }) => id) },
  }
})
