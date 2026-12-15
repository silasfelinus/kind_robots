// GET /api/text-jobs/:id — a TextJob's state and result (text-generation/t-016).
// Admins see any job; other authenticated users only their own.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { requireApiUser } from '../../utils/authGuard'
import { publicTextJob } from '../../utils/textJobContract'
import { viewerShowsMature } from '../../utils/contentAccess'
import { SERENDIPITY_MATURE_CHAT_PREFIX } from '@/utils/serendipityChatPreset'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid TextJob id.' })
    }
    const job = await prisma.textJob.findUnique({ where: { id } })
    if (
      !job ||
      (!auth.isAdmin && job.userId !== auth.user.id) ||
      (job.idempotencyKey?.startsWith(SERENDIPITY_MATURE_CHAT_PREFIX) &&
        !viewerShowsMature(auth.user))
    ) {
      throw createError({ statusCode: 404, message: 'TextJob not found.' })
    }
    return { success: true, data: { job: publicTextJob(job) }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to load TextJob.',
      statusCode,
    }
  }
})
