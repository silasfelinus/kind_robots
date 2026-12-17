import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
} from 'h3'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { cancelPreparedDailyDreamRecipeRun } from '~/server/utils/dailyDreamChainRuns'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const id = Number(getRouterParam(event, 'id'))
    const body = await readBody(event)
    if (
      !Number.isSafeInteger(id) ||
      id < 1 ||
      id > 2147483647 ||
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      typeof body.revision !== 'number' ||
      !Number.isSafeInteger(body.revision) ||
      body.revision < 1 ||
      body.revision >= 2147483647
    )
      throw createError({ statusCode: 400, message: 'Invalid cancellation.' })
    return {
      success: true,
      data: await cancelPreparedDailyDreamRecipeRun(auth, id, body.revision),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
