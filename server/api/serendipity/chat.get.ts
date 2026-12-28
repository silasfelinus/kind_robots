import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { serendipityChatModels } from '@/server/utils/serendipityChatModels'
import {
  activeChatTurn,
  chatWaitReason,
  publicChatTurn,
} from '@/server/utils/serendipityChatTurn'
import { readCompanionProgress } from '@/server/utils/companionTextProgress'
import {
  SERENDIPITY_CHAT_PREFIX,
  SERENDIPITY_MATURE_CHAT_PREFIX,
} from '@/utils/serendipityChatPreset'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    const eligible = viewerShowsMature(auth.user)
    const jobId = getQuery(event).jobId
    if (jobId === undefined) {
      return {
        success: true,
        data: {
          userId: auth.user.id,
          models: await serendipityChatModels(eligible),
          active: await activeChatTurn(auth.user.id, eligible),
        },
      }
    }
    const id = Number(jobId)
    if (typeof jobId !== 'string' || !Number.isSafeInteger(id) || id <= 0)
      throw createError({ statusCode: 400, message: 'Invalid chat receipt.' })
    const job = await prisma.textJob.findFirst({
      where: {
        id,
        userId: auth.user.id,
        idempotencyKey: { startsWith: SERENDIPITY_CHAT_PREFIX },
      },
    })
    if (
      !job ||
      (!eligible &&
        job.idempotencyKey?.startsWith(SERENDIPITY_MATURE_CHAT_PREFIX))
    )
      throw createError({ statusCode: 404, message: 'Chat receipt not found.' })
    const turn = publicChatTurn(job)
    return {
      success: true,
      data: {
        job: { ...turn, preview: readCompanionProgress(job) },
        waitingOn: turn.missedPendingDeadline
          ? null
          : await chatWaitReason(job.status, job.model),
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Chat unavailable.',
      statusCode: event.node.res.statusCode,
    }
  }
})
