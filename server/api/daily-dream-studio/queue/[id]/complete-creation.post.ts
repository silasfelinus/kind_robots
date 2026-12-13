import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
} from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamWorker } from '~/server/utils/dailyDreamQueue'
import {
  dailyDreamRequestId,
  parseDailyDreamCreationCompletion,
} from '~/server/utils/dailyDreamWorkerInput'
import { completeTrustedAgentCreation } from '~/server/utils/dailyDreamAgentCreation'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamWorker(event)
    if (auth.isServerKey)
      throw createError({
        statusCode: 403,
        message: 'Trusted admin agent required.',
      })
    const id = dailyDreamRequestId(getRouterParam(event, 'id'))
    const input = parseDailyDreamCreationCompletion(await readBody(event))
    const data = await completeTrustedAgentCreation(
      id,
      input.leaseToken,
      input.planKey,
      input.result,
    )
    return { success: true, data, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
