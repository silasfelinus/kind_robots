import { defineEventHandler, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireWalkthroughOwner } from '~/server/utils/holodeckWalkthrough'
import { loadWorkshop } from '~/server/utils/squishWorkshop'

// What this administrator has said about the workshop's sounds, and asked for.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const owner = await requireWalkthroughOwner(event)
    return { success: true, data: await loadWorkshop(owner.userId) }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message: 'Your choices could not be loaded.',
      statusCode: event.node.res.statusCode,
    }
  }
})
