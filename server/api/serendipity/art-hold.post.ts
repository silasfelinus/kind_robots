// POST /api/serendipity/art-hold { held: boolean } — hold new pictures so
// chat gets the home GPU, or let art go on (admin). Protect art wins.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { protectArtState } from '@/server/utils/chatFriendCallService'
import { setChatArtHold } from '@/server/utils/chatArtHold'
import { errorHandler } from '@/server/utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireAdminApiUser(event)
    const body = (await readBody(event).catch(() => null)) as {
      held?: unknown
    } | null
    if (typeof body?.held !== 'boolean')
      throw createError({
        statusCode: 400,
        message: 'held must be true or false.',
      })
    if (body.held && (await protectArtState()).protected)
      throw createError({
        statusCode: 409,
        message:
          'Protect art is on, so chat cannot hold it. Turn it off on the art queue page first.',
      })
    return {
      success: true,
      data: await setChatArtHold(
        body.held,
        auth.user?.username || String(auth.user?.id ?? 'admin'),
      ),
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not change the chat hold.',
      statusCode: event.node.res.statusCode,
    }
  }
})
