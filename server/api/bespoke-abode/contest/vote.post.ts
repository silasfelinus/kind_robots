import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  VOTES_PER_DAY,
  contestKey,
  eloUpdate,
} from '~/utils/bespokeAbode/community'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    if (user.isGuest || user.id === 10)
      throw createError({ statusCode: 401, message: 'Sign in to vote.' })
    const body =
      (await readBody<{ winnerId?: unknown; loserId?: unknown }>(event)) ?? {}
    const winnerId = Number(body.winnerId)
    const loserId = Number(body.loserId)
    if (
      !Number.isSafeInteger(winnerId) ||
      !Number.isSafeInteger(loserId) ||
      winnerId === loserId
    )
      throw createError({ statusCode: 400, message: 'Invalid vote.' })
    const key = contestKey()
    const since = new Date(Date.now() - 86400000)
    const today = await prisma.abodeVote.count({
      where: { userId: user.id, createdAt: { gte: since } },
    })
    if (today >= VOTES_PER_DAY)
      throw createError({
        statusCode: 429,
        message: 'Thank you for judging! Come back tomorrow for more.',
      })
    const result = await prisma.$transaction(async (tx) => {
      const rows = await tx.abodeShare.findMany({
        where: {
          id: { in: [winnerId, loserId] },
          contestKey: key,
          hiddenAt: null,
        },
        select: { id: true, userId: true, rating: true },
      })
      const winner = rows.find((row) => row.id === winnerId)
      const loser = rows.find((row) => row.id === loserId)
      if (!winner || !loser)
        throw createError({
          statusCode: 404,
          message: 'Those rooms are not in this week’s contest.',
        })
      if (winner.userId === user.id || loser.userId === user.id)
        throw createError({
          statusCode: 400,
          message: 'You cannot judge your own room.',
        })
      const already = await tx.abodeVote.findFirst({
        where: {
          userId: user.id,
          OR: [
            { winnerId, loserId },
            { winnerId: loserId, loserId: winnerId },
          ],
        },
        select: { id: true },
      })
      if (already)
        throw createError({
          statusCode: 409,
          message: 'You already judged this pair.',
        })
      await tx.abodeVote.create({
        data: { userId: user.id, contestKey: key, winnerId, loserId },
      })
      const next = eloUpdate(winner.rating, loser.rating)
      await tx.abodeShare.update({
        where: { id: winnerId },
        data: { rating: next.winner, matches: { increment: 1 } },
      })
      await tx.abodeShare.update({
        where: { id: loserId },
        data: { rating: next.loser, matches: { increment: 1 } },
      })
      return { winner: Math.round(next.winner), loser: Math.round(next.loser) }
    })
    return { success: true, data: result }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
