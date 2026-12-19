// POST /api/agent-autopost/sample — queue one draft on the local model so
// an admin can read what AMI would post. Samples are never posted, whether
// auto-posting is on or off; they appear in the run log as SAMPLE rows.
import { createError, defineEventHandler, setResponseHeader } from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { requireAdminApiUser } from '../../utils/authGuard'
import {
  agentAutoPostKillSwitch,
  enqueueAgentAutoPostDraft,
} from '../../utils/agentAutoPostRunner'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    if (agentAutoPostKillSwitch()) {
      throw createError({
        statusCode: 409,
        message: 'AGENT_AUTOPOST_DISABLED is set on the server.',
      })
    }
    const config = await prisma.agentAutoPost.findFirst({
      where: { userId: auth.user.id },
      orderBy: { id: 'asc' },
    })
    if (!config) {
      throw createError({
        statusCode: 409,
        message: 'Save the AMI settings first.',
      })
    }
    const pending = await prisma.agentAutoPostRun.count({
      where: { autoPostId: config.id, outcome: 'SAMPLE_PENDING' },
    })
    if (pending >= 3) {
      throw createError({
        statusCode: 429,
        message: 'Three samples are already waiting on the local model.',
      })
    }
    const now = new Date()
    const sample = await enqueueAgentAutoPostDraft(config, {
      kind: 'SAMPLE',
      slotAt: now,
      now,
    })
    event.node.res.statusCode = 201
    return { success: true, data: sample, statusCode: 201 }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to queue an AMI sample.',
      statusCode,
    }
  }
})
