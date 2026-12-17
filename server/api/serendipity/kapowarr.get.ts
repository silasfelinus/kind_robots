import { defineEventHandler, getQuery, setResponseHeader } from 'h3'
import { requireAdminApiUser } from '../../utils/authGuard'
import { readKapowarrQueue } from '../../utils/serendipityKapowarr'
import { kapowarrPage } from '../../../utils/kapowarrQueueSummary'
import { errorHandler } from '../../utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    const page = kapowarrPage(getQuery(event).page)
    if (page === null) {
      event.node.res.statusCode = 400
      return { success: false, message: 'Invalid queue page.' }
    }
    return {
      success: true,
      data: await readKapowarrQueue(
        process.env.SERENDIPITY_KAPOWARR_URL?.trim() ?? '',
        process.env.SERENDIPITY_KAPOWARR_API_KEY?.trim() ?? '',
        page,
      ),
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'Kapowarr summary unavailable.' }
  }
})
