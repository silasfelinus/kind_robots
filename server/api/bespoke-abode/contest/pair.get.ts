import { defineEventHandler, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { SHARE_SELECT, shareCards } from '~/server/utils/bespokeAbodeShares'
import { contestKey } from '~/utils/bespokeAbode/community'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    const key = contestKey()
    const [entries, votes] = await Promise.all([
      prisma.abodeShare.findMany({
        where: { contestKey: key, hiddenAt: null, NOT: { userId: user.id } },
        select: { id: true },
        take: 300,
      }),
      prisma.abodeVote.findMany({
        where: { contestKey: key, userId: user.id },
        select: { winnerId: true, loserId: true },
      }),
    ])
    const seen = new Set(
      votes.flatMap((vote) => [
        `${vote.winnerId}:${vote.loserId}`,
        `${vote.loserId}:${vote.winnerId}`,
      ]),
    )
    const ids = entries.map((entry) => entry.id)
    const pairs: [number, number][] = []
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++)
        if (!seen.has(`${ids[i]}:${ids[j]}`)) pairs.push([ids[i]!, ids[j]!])
    if (!pairs.length) return { success: true, data: { pair: null } }
    const [a, b] = pairs[Math.floor(Math.random() * pairs.length)]!
    const rows = await prisma.abodeShare.findMany({
      where: { id: { in: [a, b] } },
      select: SHARE_SELECT,
    })
    const cards = await shareCards(rows, user.id)
    return {
      success: true,
      data: {
        pair: [
          cards.find((card) => card.id === a),
          cards.find((card) => card.id === b),
        ],
        remaining: pairs.length,
      },
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
