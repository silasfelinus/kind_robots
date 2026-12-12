import { defineEventHandler } from 'h3'
import { errorHandler } from '@/server/utils/error'
import { tallyMissionPitches } from '@/server/utils/missionMetrics'

export default defineEventHandler(async (event) => {
  try {
    const data = await tallyMissionPitches()
    event.node.res.setHeader('Cache-Control', 'public, max-age=30')

    return {
      success: true,
      data,
      message:
        'Anonymous all-time vote and share counts for each Rainbow Butterflies pitch.',
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      data: null,
      message: handled.message,
      statusCode: event.node.res.statusCode,
    }
  }
})
