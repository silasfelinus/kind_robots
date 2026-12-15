// POST /api/text-jobs/:id/cancel — cancel a TextJob (text-generation/t-016).
// Pending jobs cancel at once; a claimed job is flagged and the worker
// acknowledges on its next heartbeat (or the reaper finalizes an expired
// lease). Admins may cancel any job; other users only their own.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '../../../utils/prisma'
import { errorHandler } from '../../../utils/error'
import { requireApiUser } from '../../../utils/authGuard'
import { cancelTextJob } from '../../../utils/textJobQueue'
import { viewerShowsMature } from '../../../utils/contentAccess'
import { SERENDIPITY_MATURE_CHAT_PREFIX } from '@/utils/serendipityChatPreset'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid TextJob id.' })
    }
    const owner = await prisma.textJob.findUnique({
      where: { id },
      select: { userId: true, idempotencyKey: true },
    })
    if (
      !owner ||
      (!auth.isAdmin && owner.userId !== auth.user.id) ||
      (owner.idempotencyKey?.startsWith(SERENDIPITY_MATURE_CHAT_PREFIX) &&
        !viewerShowsMature(auth.user))
    ) {
      throw createError({ statusCode: 404, message: 'TextJob not found.' })
    }
    return {
      success: true,
      data: { job: await cancelTextJob(id) },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to cancel TextJob.',
      statusCode,
    }
  }
})
