import { randomInt, randomUUID } from 'node:crypto'
import { createError, defineEventHandler, readBody } from 'h3'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { sharedOnlineMatches } from '~/server/utils/sharedOnlineMatches'
import { parseMatchRequest } from '~/server/utils/onlineMatchRequest'
import { translateOnlineMatchError } from '~/server/utils/onlineMatchHttp'
import { isCheckmateOnlineGame } from '~/utils/checkmateChaos/onlineDraft'

export default defineEventHandler(async (event) => {
  const auth = await requireHumanApiUser(event)
  const user = auth.user.id
  const input = parseMatchRequest(await readBody<unknown>(event))
  if (!input)
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid match request',
    })
  const seed = () => randomInt(1, 0x7fffffff)
  try {
    switch (input.action) {
      case 'create':
        if (
          (isCheckmateOnlineGame(input.game) || input.game === 'bog-witch') &&
          (auth.user.isGuest || user === 10)
        )
          throw createError({
            statusCode: 403,
            statusMessage: 'Sign in to play online',
          })
        return {
          success: true,
          data: await sharedOnlineMatches.create(
            randomUUID(),
            input.game,
            user,
            input.opponents,
            seed(),
          ),
        }
      case 'accept':
        return {
          success: true,
          data: await sharedOnlineMatches.accept(input.id, user),
        }
      case 'offer-draw':
      case 'accept-draw':
      case 'decline-draw':
        return {
          success: true,
          data: await sharedOnlineMatches.draw(
            input.id,
            user,
            input.action,
            input.expectedStorageRevision,
          ),
        }
      case 'select-deck':
        return {
          success: true,
          data: await sharedOnlineMatches.selectDeck(
            input.id,
            user,
            input.selection,
          ),
        }
      case 'start':
        return {
          success: true,
          data: await sharedOnlineMatches.start(input.id, user),
        }
      case 'command':
        return {
          success: true,
          data: await sharedOnlineMatches.command(input.id, user, {
            expectedRevision: input.expectedRevision,
            requestId: input.requestId,
            command: input.command,
          }),
        }
      case 'resign':
        return {
          success: true,
          data: await sharedOnlineMatches.resign(input.id, user),
        }
      case 'rematch':
        return {
          success: true,
          data: await sharedOnlineMatches.rematch(
            input.id,
            user,
            randomUUID(),
            seed(),
          ),
        }
    }
  } catch (error) {
    throw translateOnlineMatchError(error)
  }
})
