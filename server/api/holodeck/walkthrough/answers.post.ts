import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import {
  requireWalkthroughOwner,
  saveWalkthroughAnswer,
} from '~/server/utils/holodeckWalkthrough'
import { parseWalkthroughAnswer } from '~/utils/holodeck/walkthrough'
import { errorHandler } from '~/server/utils/error'

// One tap in the walkthrough: works, problem or skip for one step. Every tap
// appends a row, so an answer can be changed without losing the earlier one.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const owner = await requireWalkthroughOwner(event)
    let input: ReturnType<typeof parseWalkthroughAnswer>
    try {
      input = parseWalkthroughAnswer(await readBody(event))
    } catch {
      throw createError({ statusCode: 400, message: 'Invalid answer.' })
    }
    const data = await saveWalkthroughAnswer(owner.userId, input)
    return { success: true, data }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message:
        event.node.res.statusCode === 400
          ? 'Invalid answer.'
          : 'Answer not saved.',
      statusCode: event.node.res.statusCode,
    }
  }
})
