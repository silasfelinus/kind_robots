import { defineEventHandler, setResponseHeader } from 'h3'
import { requireAdminApiUser } from '../../utils/authGuard'
import { readArrQueue } from '../../utils/serendipityArr'
import { errorHandler } from '../../utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    const [sonarr, radarr] = await Promise.all([
      readArrQueue(
        'sonarr',
        process.env.SERENDIPITY_SONARR_URL?.trim() ?? '',
        process.env.SERENDIPITY_SONARR_API_KEY?.trim() ?? '',
      ),
      readArrQueue(
        'radarr',
        process.env.SERENDIPITY_RADARR_URL?.trim() ?? '',
        process.env.SERENDIPITY_RADARR_API_KEY?.trim() ?? '',
      ),
    ])
    return { success: true, data: { sonarr, radarr } }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'Download summaries unavailable.' }
  }
})
