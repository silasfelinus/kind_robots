import { defineEventHandler, setHeader } from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { walkthroughReport } from '~/server/utils/holodeckWalkthrough'
import { errorHandler } from '~/server/utils/error'

// Walkthrough results for an administrator or an agent holding an admin
// credential: the newest answer per account and step, and the full history.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    return { success: true, data: await walkthroughReport() }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message: 'Walkthrough results could not be loaded.',
      statusCode: event.node.res.statusCode,
    }
  }
})
