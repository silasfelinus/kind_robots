import { defineEventHandler, getRouterParam, readBody, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamWorker } from '~/server/utils/dailyDreamQueue'
import { completeDailyDreamPitchStage } from '~/server/utils/dailyDreamPitchStage'
import {
  dailyDreamRequestId,
  parseDailyDreamPitchCompletion,
} from '~/server/utils/dailyDreamWorkerInput'

export default defineEventHandler(async (event) => {
  try {
    await requireDailyDreamWorker(event)
    setHeader(event, 'Cache-Control', 'private, no-store')
    const id = dailyDreamRequestId(getRouterParam(event, 'id'))
    const input = parseDailyDreamPitchCompletion(await readBody(event))
    const data = await completeDailyDreamPitchStage(
      id,
      input.leaseToken,
      input.result,
      'agent',
    )
    return {
      success: true,
      data,
      statusCode: 200,
      message: 'Pitch stage completed.',
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
