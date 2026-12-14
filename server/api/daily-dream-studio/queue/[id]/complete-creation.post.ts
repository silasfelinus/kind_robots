import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
} from 'h3'
import type { H3Event } from 'h3'
import { syncDreamStudioAgentTodo } from '~/server/utils/dreamStudioAgentTodo'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamWorker } from '~/server/utils/dailyDreamQueue'
import {
  dailyDreamRequestId,
  parseDailyDreamCreationCompletion,
} from '~/server/utils/dailyDreamWorkerInput'
import { completeTrustedAgentCreation } from '~/server/utils/dailyDreamAgentCreation'

async function handle(event: H3Event) {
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
}

// Keep the Conductor agent to-do in step with whatever this call changed.
export default defineEventHandler(async (event) => {
  const result = await handle(event)
  const id = Number(getRouterParam(event, 'id'))
  if (result?.success && Number.isSafeInteger(id) && id > 0)
    await syncDreamStudioAgentTodo(id)
  return result
})
