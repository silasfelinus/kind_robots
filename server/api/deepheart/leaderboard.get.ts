import { createError, defineEventHandler, getQuery } from 'h3'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import prisma from '~/server/utils/prisma'
import { listOnlineMatchFriends } from '~/server/utils/sharedOnlineMatches'
import {
  deepheartLeaderboardTally,
  rankDeepheartLeaderboard,
  type DeepheartRankMetric,
} from '~/server/utils/deepheartLeaderboard'
import type { OnlineMatch } from '~/server/utils/onlineMatchService'

export default defineEventHandler(async (event) => {
  const { user } = await requireHumanApiUser(event)
  const query = getQuery(event)
  const scope = query.scope ?? 'global'
  const metric = query.metric ?? 'wins'
  const take = Number(query.take ?? 20)
  const skip = Number(query.skip ?? 0)
  if (
    (scope !== 'global' && scope !== 'friends') ||
    (metric !== 'wins' && metric !== 'winRate' && metric !== 'bestRenown') ||
    !Number.isSafeInteger(take) ||
    take < 1 ||
    take > 50 ||
    !Number.isSafeInteger(skip) ||
    skip < 0
  )
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid leaderboard query',
    })

  const blocked = await prisma.userRelation.findMany({
    where: {
      type: 'BLOCK',
      OR: [{ userId: user.id }, { relatedUserId: user.id }],
    },
    select: { userId: true, relatedUserId: true },
  })
  const excluded = blocked.map((row) =>
    row.userId === user.id ? row.relatedUserId : row.userId,
  )
  const friends =
    scope === 'friends'
      ? [
          user.id,
          ...(await listOnlineMatchFriends(user.id)).map((entry) => entry.id),
        ]
      : undefined
  const totals: Parameters<typeof deepheartLeaderboardTally>[0] = new Map()
  let cursor: string | undefined
  // Read server-owned terminal snapshots in bounded pages. The client never
  // supplies results or saved CPU receipts, and private payloads never leave here.
  for (;;) {
    const rows = await prisma.asyncGameMatch.findMany({
      where: {
        game: 'deepheart',
        status: 'finished',
        ...(cursor ? { id: { gt: cursor } } : {}),
        ...(friends ? { Members: { some: { userId: { in: friends } } } } : {}),
      },
      orderBy: { id: 'asc' },
      take: 100,
      select: {
        id: true,
        payload: true,
        Members: { select: { userId: true } },
      },
    })
    for (const row of rows) {
      try {
        const match = JSON.parse(row.payload) as OnlineMatch
        if (match.id !== row.id) continue
        deepheartLeaderboardTally(
          totals,
          match,
          new Set(row.Members.map((member) => member.userId)),
        )
      } catch {
        // One damaged historical payload cannot prevent other results loading.
      }
    }
    if (rows.length < 100) break
    cursor = rows[rows.length - 1]!.id
  }
  const users = await prisma.user.findMany({
    where: {
      isRestricted: false,
      id: {
        in: [...totals.keys()].filter((id) => !friends || friends.includes(id)),
        notIn: excluded,
      },
    },
    select: { id: true, username: true },
  })
  const result = rankDeepheartLeaderboard(
    totals,
    new Map(users.map((entry) => [entry.id, entry.username])),
    metric as DeepheartRankMetric,
    skip,
    take,
  )
  return {
    success: true,
    data: result.data,
    meta: { total: result.total, skip, take },
  }
})
