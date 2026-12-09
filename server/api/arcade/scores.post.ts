// /server/api/arcade/scores.post.ts
//
// Submit a Kind Robots Arcade high score. Anyone can post (the arcade is free
// and needs no account). Everyone enters three initials; for a signed-in
// player the server also records their userId and username (from the auth
// token, never from the body), and the boards show that username beside the
// initials. Body: { game, initials, score, level }.

import { createError, defineEventHandler, getRequestIP, readBody } from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { getOptionalApiUser } from '../../utils/authGuard'
import { scoreAccountMatches } from '~/utils/arcade/leaderboard'
import {
  enforceArcadeScoreRateLimit,
  parseArcadeSubmission,
  arcadeRankOf,
} from '../../utils/arcadeScores'

export default defineEventHandler(async (event) => {
  let response
  try {
    const body = await readBody<{ expectedAccountId?: unknown }>(event)
    const parsed = parseArcadeSubmission(body)
    if (!parsed.ok) {
      throw createError({ statusCode: 400, message: parsed.message })
    }
    enforceArcadeScoreRateLimit(
      getRequestIP(event, { xForwardedFor: true }) || 'unknown',
    )
    const auth = await getOptionalApiUser(event).catch(() => null)
    if (!scoreAccountMatches(body?.expectedAccountId, auth?.user.id ?? null)) {
      throw createError({
        statusCode: 401,
        message: 'Refresh the original player account before uploading.',
      })
    }
    const { game, initials, score, level } = parsed.value
    const row = await prisma.arcadeScore.create({
      data: {
        gameSlug: game,
        initials,
        score,
        level,
        userId: auth?.user.id ?? null,
        username: auth?.user.username ?? null,
      },
      select: { id: true },
    })
    response = {
      success: true,
      message: 'Score saved.',
      data: { id: row.id, rank: await arcadeRankOf(game, score) },
      statusCode: 201,
    }
    event.node.res.statusCode = 201
  } catch (error) {
    const handledError = errorHandler(error)
    event.node.res.statusCode = handledError.statusCode || 500
    response = {
      success: false,
      message: handledError.message || 'Could not save the score.',
      statusCode: event.node.res.statusCode,
    }
  }
  return response
})
