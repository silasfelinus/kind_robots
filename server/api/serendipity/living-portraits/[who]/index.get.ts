import { defineEventHandler } from 'h3'
import { errorHandler } from '@/server/utils/error'
import { livingPortraitRequest } from '@/server/utils/livingPortraitRoute'
import { livingPortraitReport } from '@/server/utils/livingPortraits'

export default defineEventHandler(async (event) => {
  try {
    const { who, viewer } = await livingPortraitRequest(event)
    return { success: true, data: await livingPortraitReport(who, viewer) }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Her portrait could not be loaded.',
      statusCode: event.node.res.statusCode,
    }
  }
})
