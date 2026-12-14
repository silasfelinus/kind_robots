import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
} from 'h3'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { writeDailyDreamPitchReaction } from '~/server/utils/dailyDreamPitchReactions'
import { parseDreamPitchReaction } from '~/utils/dailyDreamPitchReactions'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647)
      throw createError({ statusCode: 404, message: 'Pitch not found.' })
    let reaction
    try {
      reaction = parseDreamPitchReaction(await readBody(event))
    } catch {
      throw createError({ statusCode: 400, message: 'Invalid pitch reaction.' })
    }
    return {
      success: true,
      data: await writeDailyDreamPitchReaction(auth, id, reaction),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
