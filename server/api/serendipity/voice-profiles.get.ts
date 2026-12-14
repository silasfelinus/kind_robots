import { createError, defineEventHandler, setResponseHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { errorHandler } from '@/server/utils/error'
import {
  decodeVoiceSetting,
  MAX_SAVED_VOICE_PROFILES,
} from '@/utils/characterVoiceStorage'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    const rows = await prisma.characterVoiceSetting.findMany({
      where: { userId: auth.user.id },
      orderBy: { subjectKey: 'asc' },
      take: MAX_SAVED_VOICE_PROFILES + 1,
      select: { subjectKey: true, revision: true, profileJson: true },
    })
    if (rows.length > MAX_SAVED_VOICE_PROFILES)
      throw createError({
        statusCode: 409,
        message: 'Voice setting limit exceeded.',
      })
    return { success: true, data: { profiles: rows.map(decodeVoiceSetting) } }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Voice profiles unavailable.',
      statusCode: event.node.res.statusCode,
    }
  }
})
