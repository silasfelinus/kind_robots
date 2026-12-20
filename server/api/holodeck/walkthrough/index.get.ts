import { defineEventHandler, setHeader } from 'h3'
import {
  latestWalkthroughAnswers,
  loadWalkthroughStage,
  requireWalkthroughOwner,
} from '~/server/utils/holodeckWalkthrough'
import {
  WALKTHROUGH_ID,
  WALKTHROUGH_VERSION,
} from '~/utils/holodeck/walkthrough'
import { errorHandler } from '~/server/utils/error'

// The owner's Holodeck test walkthrough: their newest answer for each step
// and the step they are on. The Holodeck owns the script itself.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const owner = await requireWalkthroughOwner(event)
    const [answers, stage] = await Promise.all([
      latestWalkthroughAnswers(owner.userId),
      loadWalkthroughStage(owner.userId),
    ])
    return {
      success: true,
      data: {
        walkthrough: WALKTHROUGH_ID,
        version: WALKTHROUGH_VERSION,
        answers,
        stage,
      },
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message: 'Walkthrough answers could not be loaded.',
      statusCode: event.node.res.statusCode,
    }
  }
})
