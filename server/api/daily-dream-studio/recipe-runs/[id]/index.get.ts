import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { readDailyDreamRecipeRun } from '~/server/utils/dailyDreamChainRuns'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647)
      throw createError({ statusCode: 400, message: 'Invalid recipe run ID.' })
    return {
      success: true,
      data: await readDailyDreamRecipeRun(auth, id),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
