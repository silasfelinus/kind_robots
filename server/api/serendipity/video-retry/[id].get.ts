import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { errorHandler } from '@/server/utils/error'
import { privateVideoRetryDraft } from '@/server/utils/videoGeneratorJobs'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id < 1)
      throw createError({ statusCode: 400, message: 'Invalid render ID.' })
    const job = await prisma.artJob.findFirst({
      where: { id, userId: auth.user.id },
    })
    const draft = job && privateVideoRetryDraft(job)
    if (!draft || (draft.isMature && !viewerShowsMature(auth.user)))
      throw createError({
        statusCode: 404,
        message: 'Retry draft unavailable.',
      })
    return { success: true, data: draft }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'Retry draft unavailable.' }
  }
})
