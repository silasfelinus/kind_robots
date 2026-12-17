import { defineEventHandler, setResponseHeader } from 'h3'
import { requireAdminApiUser } from '../../utils/authGuard'
import { readPlexSummary } from '../../utils/serendipityPlex'
import { errorHandler } from '../../utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    return {
      success: true,
      data: await readPlexSummary(
        process.env.SERENDIPITY_PLEX_URL?.trim() ?? '',
        process.env.SERENDIPITY_PLEX_TOKEN?.trim() ?? '',
      ),
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'Plex summary unavailable.' }
  }
})
