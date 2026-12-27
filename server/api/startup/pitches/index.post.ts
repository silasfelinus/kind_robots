// /server/api/startup/pitches/index.post.ts
import { createError, defineEventHandler, readBody } from 'h3'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { GAME_KEYS, startupFailure } from '@/server/utils/startupManager'
import { pitchStartupLoops } from '@/server/utils/startupLoopPitch'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const body = ((await readBody(event)) ?? {}) as { gameKey?: unknown }
    const gameKey = typeof body.gameKey === 'string' ? body.gameKey : ''
    if (!GAME_KEYS.has(gameKey)) {
      throw createError({ statusCode: 400, message: 'Unknown game.' })
    }
    return {
      success: true,
      data: { pitches: await pitchStartupLoops(gameKey) },
    }
  } catch (error) {
    return startupFailure(event, error, 'Could not pitch loops for this game.')
  }
})
