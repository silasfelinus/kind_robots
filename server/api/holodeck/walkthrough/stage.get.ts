import { defineEventHandler, setHeader } from 'h3'
import {
  loadWalkthroughStage,
  requireWalkthroughOwner,
} from '~/server/utils/holodeckWalkthrough'
import { errorHandler } from '~/server/utils/error'

// The walkthrough step the owner is on, for the Serendipity page to follow.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const owner = await requireWalkthroughOwner(event)
    return { success: true, data: await loadWalkthroughStage(owner.userId) }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message: 'Walkthrough step could not be loaded.',
      statusCode: event.node.res.statusCode,
    }
  }
})
