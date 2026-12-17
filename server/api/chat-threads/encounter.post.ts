// POST /api/chat-threads/encounter — deal a Serendipity chance encounter.
// Body: { kind: 'chance' | 'crossover', mode: 'standard' | 'mature',
// passThreadId? }. A chance encounter is one Character the viewer has not
// met, dropped into a scene; a crossover is two of them. The partner texts
// first. passThreadId passes on the encounter being replaced ("Next").
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  chatFriendEnabled,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import {
  passEncounter,
  startEncounter,
} from '@/server/utils/chatFriendEncounterService'
import { parseEncounterKind } from '@/utils/chatFriendEncounter'
import { parseCompanionMode } from '@/utils/chatFriendPartners'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const body = ((await readBody(event)) ?? {}) as {
      kind?: unknown
      mode?: unknown
      passThreadId?: unknown
    }
    const kind = parseEncounterKind(body.kind)
    if (!kind)
      throw createError({
        statusCode: 400,
        message: 'Pick a chance encounter or a crossover.',
      })
    if (!(await chatFriendEnabled()))
      throw createError({
        statusCode: 409,
        message: 'Chat is resting right now.',
      })
    if (body.passThreadId !== undefined && body.passThreadId !== null)
      await passEncounter(auth, Number(body.passThreadId))
    const result = await startEncounter(
      auth,
      kind,
      parseCompanionMode(body.mode),
    )
    if (!result.ok)
      throw createError({
        statusCode: result.reason === 'busy' ? 409 : 404,
        message:
          result.reason === 'busy'
            ? 'Someone else just turned up. Try again.'
            : kind === 'crossover'
              ? 'There are not two new Characters left to meet.'
              : 'You have met every Character who fits right now.',
      })
    event.node.res.statusCode = 201
    return {
      success: true,
      data: { threadId: result.threadId, name: result.name },
      statusCode: 201,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not deal an encounter.',
      statusCode: event.node.res.statusCode,
    }
  }
})
