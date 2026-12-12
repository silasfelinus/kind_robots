import { defineEventHandler } from 'h3'
import { errorHandler } from '@/server/utils/error'
import { listPitchUnlocks } from '@/server/utils/missionPitchIdeas'

export default defineEventHandler(async (event) => {
  try {
    const unlocks = await listPitchUnlocks()
    event.node.res.setHeader('Cache-Control', 'public, max-age=30')
    return {
      success: true,
      data: { unlocks },
      message: 'Secret pitch styles that visitors have found.',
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
