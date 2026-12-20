import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import {
  requireWalkthroughOwner,
  saveWalkthroughStage,
} from '~/server/utils/holodeckWalkthrough'
import { parseWalkthroughStage } from '~/utils/holodeck/walkthrough'
import { errorHandler } from '~/server/utils/error'

// The Holodeck says which step the owner is on and what that step needs on
// the Serendipity page (panel, companion, voice picker), or clears it.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const owner = await requireWalkthroughOwner(event)
    let input: ReturnType<typeof parseWalkthroughStage>
    try {
      input = parseWalkthroughStage(await readBody(event))
    } catch {
      throw createError({ statusCode: 400, message: 'Invalid step.' })
    }
    return {
      success: true,
      data: await saveWalkthroughStage(owner.userId, input),
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message:
        event.node.res.statusCode === 400
          ? 'Invalid step.'
          : 'Walkthrough step not saved.',
      statusCode: event.node.res.statusCode,
    }
  }
})
