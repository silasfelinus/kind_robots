// POST /api/text-jobs — enqueue a durable private TextJob (text-generation/t-016).
// Admin-only while the queue is private. Local providers only; nothing here
// starts a GPU consumer — the job waits until a capable worker claims it.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '../../utils/error'
import { requireAdminApiUser } from '../../utils/authGuard'
import {
  parseTextJobEnqueue,
  textJobDefaultsFromEnv,
} from '../../utils/textJobContract'
import { enqueueTextJob } from '../../utils/textJobQueue'
import { isDailyDreamCreationTextKey } from '../../utils/dailyDreamLocalCreationPlan'
import { SERENDIPITY_CHAT_PREFIX } from '@/utils/serendipityChatPreset'
import { CHAT_FRIEND_JOB_PREFIX } from '@/utils/chatFriend'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const input = parseTextJobEnqueue(
      await readBody(event),
      textJobDefaultsFromEnv(process.env),
    )
    if (isDailyDreamCreationTextKey(input.idempotencyKey))
      throw createError({
        statusCode: 400,
        message: 'Reserved Dream Studio TextJob key.',
      })
    if (
      input.idempotencyKey?.startsWith(SERENDIPITY_CHAT_PREFIX) ||
      input.idempotencyKey?.startsWith(CHAT_FRIEND_JOB_PREFIX)
    )
      throw createError({
        statusCode: 400,
        message: 'Reserved chat receipt key.',
      })
    const { job, created } = await enqueueTextJob(auth.user.id, input)
    const statusCode = created ? 201 : 200
    event.node.res.statusCode = statusCode
    return { success: true, data: { job, created }, statusCode }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to enqueue TextJob.',
      statusCode,
    }
  }
})
