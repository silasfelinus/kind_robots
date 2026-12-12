import { defineEventHandler, getRouterParam, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { dailyDreamRequestId } from '~/server/utils/dailyDreamWorkerInput'
import { dreamArtSetReceipts } from '~/server/utils/dreamArtSetDispatch'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const id = dailyDreamRequestId(getRouterParam(event, 'id'))
    return {
      success: true,
      data: await dreamArtSetReceipts(id, auth),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
