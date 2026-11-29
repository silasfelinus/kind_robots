import { defineEventHandler, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { SHARE_SELECT, shareCards } from '~/server/utils/bespokeAbodeShares'
import {
  PODIUM_MIN_MATCHES,
  briefFor,
  contestEndsAt,
  contestKey,
  previousContestKey,
  ABODE_MEDALS,
  type AbodeMedal,
} from '~/utils/bespokeAbode/community'

async function podium(key: string, viewerId: number) {
  const rows = await prisma.abodeShare.findMany({
    where: { contestKey: key, hiddenAt: null },
    orderBy: [{ rating: 'desc' }, { likes: 'desc' }, { id: 'asc' }],
    take: 30,
    select: SHARE_SELECT,
  })
  const ranked = rows.filter((row) => row.matches >= PODIUM_MIN_MATCHES)
  const top = (ranked.length >= 3 ? ranked : rows).slice(0, 3)
  return shareCards(top, viewerId)
}

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    const key = contestKey()
    const lastKey = previousContestKey()
    const [entries, mine, votes, lastPodium, wins] = await Promise.all([
      prisma.abodeShare.count({ where: { contestKey: key, hiddenAt: null } }),
      prisma.abodeShare.findFirst({
        where: { contestKey: key, userId: user.id, hiddenAt: null },
        select: SHARE_SELECT,
      }),
      prisma.abodeVote.count({ where: { contestKey: key, userId: user.id } }),
      podium(lastKey, user.id),
      prisma.abodeShare.findMany({
        where: {
          userId: user.id,
          contestKey: { not: null },
          NOT: { contestKey: key },
          hiddenAt: null,
        },
        select: { contestKey: true, id: true },
      }),
    ])
    const pastKeys = [...new Set(wins.map((row) => row.contestKey!))]
    let placements = 0
    const medals = new Set<AbodeMedal>()
    for (const past of pastKeys.slice(-12)) {
      const top = await podium(past, user.id)
      const rank = top.findIndex((card) => card.mine)
      if (rank === -1) continue
      placements++
      medals.add(ABODE_MEDALS[rank] ?? 'bronze')
    }
    return {
      success: true,
      data: {
        key,
        brief: briefFor(key),
        endsAt: contestEndsAt().toISOString(),
        entries,
        myEntry: mine ? (await shareCards([mine], user.id))[0] : null,
        myVotes: votes,
        last: { key: lastKey, brief: briefFor(lastKey), podium: lastPodium },
        placements,
        medals: ABODE_MEDALS.filter((medal) => medals.has(medal)),
      },
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
