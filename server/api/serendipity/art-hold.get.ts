import { defineEventHandler, setResponseHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { chatArtDelay } from '@/server/utils/chatArtDelay'
import { chatArtHold } from '@/server/utils/chatArtHold'
import { chatWorkerProblem } from '@/server/utils/serendipityChatTurn'
import { errorHandler } from '@/server/utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    const [hold, delay, drawing] = await Promise.all([
      chatArtHold(),
      chatArtDelay(),
      prisma.artJob.count({ where: { status: 'RUNNING' } }),
    ])
    return {
      success: true,
      data: {
        ...hold,
        delayUntil: delay.until,
        chatProblem: chatWorkerProblem(drawing, null),
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not read the chat hold.',
      statusCode: event.node.res.statusCode,
    }
  }
})
