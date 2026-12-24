import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireWalkthroughOwner } from '~/server/utils/holodeckWalkthrough'
import {
  findRequest,
  noteIssue,
  openWorkshopIssue,
  saveRequest,
} from '~/server/utils/squishWorkshop'
import {
  parseRequest,
  requestIssue,
  type SavedRequest,
} from '~/utils/squishWorkshop/workshop'

// Asks for a sound. It is saved first and then told to the agents as a GitHub
// issue; if that fails the request is still here, and `again` sends it later.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const owner = await requireWalkthroughOwner(event)
    const body = (await readBody(event)) as { again?: unknown } | null
    let request: SavedRequest | null
    if (Number.isSafeInteger(body?.again)) {
      request = await findRequest(owner.userId, body?.again as number)
      if (!request)
        throw createError({ statusCode: 404, message: 'No such request.' })
    } else {
      let text: string
      try {
        text = parseRequest(body)
      } catch {
        throw createError({ statusCode: 400, message: 'Invalid request.' })
      }
      request = await saveRequest(owner.userId, text)
    }
    if (!request.issue) {
      try {
        const issue = await openWorkshopIssue(requestIssue(request))
        await noteIssue(owner.userId, request.id, issue.number)
        request = { ...request, issue: issue.number }
      } catch (error) {
        console.warn('A workshop request was saved but not sent.', error)
      }
    }
    return { success: true, data: request }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message: 'Your request was not saved.',
      statusCode: event.node.res.statusCode,
    }
  }
})
