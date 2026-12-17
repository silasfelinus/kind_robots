import { defineEventHandler, readBody, setHeader } from 'h3'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { prepareDailyDreamRecipeRun } from '~/server/utils/dailyDreamChainRuns'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const data = await prepareDailyDreamRecipeRun(auth, await readBody(event))
    return { success: true, data, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
