import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireWalkthroughOwner } from '~/server/utils/holodeckWalkthrough'
import { saveVerdict } from '~/server/utils/squishWorkshop'
import { parseVerdict } from '~/utils/squishWorkshop/workshop'

// One press of Prefer, Reject or Undecided. Every press adds a row, so a mind
// can be changed without losing what it was before.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const owner = await requireWalkthroughOwner(event)
    let input: ReturnType<typeof parseVerdict>
    try {
      input = parseVerdict(await readBody(event))
    } catch {
      throw createError({ statusCode: 400, message: 'Invalid choice.' })
    }
    return { success: true, data: await saveVerdict(owner.userId, input) }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message: 'Your choice was not saved.',
      statusCode: event.node.res.statusCode,
    }
  }
})
