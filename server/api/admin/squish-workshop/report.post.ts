import { createError, defineEventHandler, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireWalkthroughOwner } from '~/server/utils/holodeckWalkthrough'
import { loadWorkshop, openWorkshopIssue } from '~/server/utils/squishWorkshop'
import { verdictIssue } from '~/utils/squishWorkshop/workshop'

// Sends every choice to the agents as one GitHub issue, only when asked to.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const owner = await requireWalkthroughOwner(event)
    const { verdicts } = await loadWorkshop(owner.userId)
    const said = verdicts.filter(
      (v) => v.verdict !== 'undecided' || v.comment !== null,
    )
    if (!said.length)
      throw createError({ statusCode: 400, message: 'Nothing to send yet.' })
    const day = new Date().toISOString().slice(0, 10)
    return {
      success: true,
      data: await openWorkshopIssue(verdictIssue(said, day)),
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message:
        event.node.res.statusCode === 400
          ? 'There are no choices to send yet.'
          : 'Your choices are saved, but could not be sent.',
      statusCode: event.node.res.statusCode,
    }
  }
})
