// POST /api/chat-calls/:id/end — hang up. Art picks up again at once and the
// thread keeps a one-line summary of the call.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import {
  endCall,
  findOwnCall,
  publicCall,
} from '@/server/utils/chatFriendCallService'
import { callVoiceFor, parseEndReason } from '@/utils/chatFriendCall'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const call = await findOwnCall(auth, Number(getRouterParam(event, 'id')))
    if (!call)
      throw createError({ statusCode: 404, message: 'Call not found.' })
    const body = (await readBody(event).catch(() => null)) as {
      reason?: unknown
    } | null
    const reason = parseEndReason(body?.reason)
    await endCall(
      call,
      reason === 'ERROR' ? 'ERROR' : 'HUNG_UP',
      auth.user.username || String(auth.user.id),
    )
    const ended = (await prisma.chatCall.findUnique({
      where: { id: call.id },
    }))!
    return {
      success: true,
      data: {
        call: publicCall(ended, {
          voice: callVoiceFor(ended.partnerKey, null),
          protectArt: false,
        }),
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not end the call.',
      statusCode: event.node.res.statusCode,
    }
  }
})
