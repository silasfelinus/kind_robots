// GET /api/art/queue/estimate — time left for the batch queued last and for
// the whole art queue, from how long finished jobs of the same kind took.
import { defineEventHandler, setResponseHeader } from 'h3'
import { artQueueEstimate } from '../../../utils/artQueueEstimateRows'
import { requireAdminApiUser } from '../../../utils/authGuard'
import { errorHandler } from '../../../utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    return {
      success: true,
      message: 'Art queue time estimate.',
      data: await artQueueEstimate(),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to estimate the art queue.',
      statusCode,
    }
  }
})
