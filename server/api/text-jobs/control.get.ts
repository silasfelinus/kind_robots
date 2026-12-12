// /server/api/text-jobs/control.get.ts
//
// Read the TextJob lane pause state (t-017). Graceful: returns
// { paused: false } until the lane row (QueueControl id 2) exists.
import { createError, defineEventHandler } from 'h3'
import { errorHandler } from '../../utils/error'
import { requireMachineUser } from '../../utils/authGuard'
import { getTextLaneControl } from '../../utils/queueControl'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin && !auth.isServerKey) {
      throw createError({
        statusCode: 403,
        message: 'Admin access required to read text lane control.',
      })
    }

    const state = await getTextLaneControl()
    return {
      success: true,
      message: 'Text lane control state.',
      data: state,
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to read text lane control.',
      statusCode,
    }
  }
})
