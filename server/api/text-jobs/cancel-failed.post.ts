// POST /api/text-jobs/cancel-failed: close the named FAILED TextJobs in one
// step, like /api/art/queue/cancel-failed. The rows, requests and original
// errors stay; only their status changes. Admin only.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '../../utils/error'
import { requireAdminApiUser } from '../../utils/authGuard'
import { normalizeFailedArtJobIds } from '../../utils/failedArtJobScope'
import { closeFailedTextJobs } from '../../utils/textJobQueue'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const body = await readBody<{ jobIds?: unknown }>(event)
    const scope = normalizeFailedArtJobIds(body?.jobIds, 'close', 'TextJob')
    if (!scope.ok) {
      throw createError({ statusCode: 400, message: scope.message })
    }
    const cancelledCount = await closeFailedTextJobs(scope.ids)
    const skippedCount = scope.ids.length - cancelledCount
    return {
      success: true,
      message:
        `Closed ${cancelledCount} failed text jobs.` +
        (skippedCount > 0
          ? ` ${skippedCount} were left alone because they are no longer failed.`
          : ''),
      data: { cancelledCount, skippedCount },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to close failed text jobs.',
      statusCode,
    }
  }
})
