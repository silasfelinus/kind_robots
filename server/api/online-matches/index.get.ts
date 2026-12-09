import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { sharedOnlineMatches } from '~/server/utils/sharedOnlineMatches'
import { parseMatchQuery } from '~/server/utils/onlineMatchRequest'
import { translateOnlineMatchError } from '~/server/utils/onlineMatchHttp'
import { deepheartOnlineOutcome } from '~/utils/deepheart/onlineQuestOutcome'
import { completedMatchStats } from '~/utils/deepheart/matchRecords'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireHumanApiUser(event)
  const query = getQuery(event)
  try {
    if (query.id !== undefined) {
      const input = parseMatchQuery(query)
      if (!input)
        throw createError({
          statusCode: 400,
          statusMessage: 'Invalid match query',
        })
      return {
        success: true,
        data: await sharedOnlineMatches.get(
          input.id,
          auth.user.id,
          input.since,
          query.live === '1',
        ),
      }
    }
    const matches = await sharedOnlineMatches.list(auth.user.id)
    return {
      success: true,
      data: matches.map(({ board, legalActions, result, ...summary }) => ({
        ...summary,
        ...(summary.game === 'deepheart'
          ? {
              completedOutcome: deepheartOnlineOutcome({ ...summary, result }),
              completedStats:
                summary.status === 'finished'
                  ? completedMatchStats(result, board, summary.seatId)
                  : null,
            }
          : {}),
      })),
    }
  } catch (error) {
    throw translateOnlineMatchError(error)
  }
})
