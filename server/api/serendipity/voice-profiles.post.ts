import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  accessibleVoiceSubject,
  requireVoiceSettingUser,
  voiceSubjectAccess,
} from '@/server/utils/characterVoiceSettings'
import {
  MAX_SAVED_VOICE_PROFILES,
  parseVoiceSettingSave,
} from '@/utils/characterVoiceStorage'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    let save: ReturnType<typeof parseVoiceSettingSave>
    try {
      save = parseVoiceSettingSave(await readBody(event))
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Invalid or unsupported voice profile.',
      })
    }
    const { profile, subjectKey, expectedRevision } = save
    const userId = auth.user.id
    if (
      !(await accessibleVoiceSubject(profile.subject, voiceSubjectAccess(auth)))
    )
      throw createError({
        statusCode: 404,
        message: 'Voice subject not found.',
      })
    const profileJson = JSON.stringify(profile)
    const stale = () =>
      createError({
        statusCode: 409,
        message: 'Voice profile changed. Reload before saving.',
      })
    await prisma.$transaction(
      async (tx) => {
        if (expectedRevision === 0) {
          const existing = await tx.characterVoiceSetting.findUnique({
            where: { userId_subjectKey: { userId, subjectKey } },
            select: { revision: true },
          })
          if (existing) throw stale()
          if (
            (await tx.characterVoiceSetting.count({ where: { userId } })) >=
            MAX_SAVED_VOICE_PROFILES
          )
            throw createError({
              statusCode: 409,
              message: 'Voice setting limit reached.',
            })
          await tx.characterVoiceSetting.create({
            data: {
              userId,
              subjectKey,
              revision: profile.revision,
              profileJson,
            },
          })
        } else {
          const updated = await tx.characterVoiceSetting.updateMany({
            where: { userId, subjectKey, revision: expectedRevision },
            data: { revision: profile.revision, profileJson },
          })
          if (updated.count !== 1) throw stale()
        }
      },
      { isolationLevel: 'Serializable' },
    )
    return { success: true, data: { userId, profile } }
  } catch (error) {
    const code = (error as { code?: string } | null)?.code
    if (code === 'P2002' || code === 'P2034') {
      event.node.res.statusCode = 409
      return {
        success: false,
        message: 'Concurrent voice profile change. Reload before saving.',
        statusCode: 409,
      }
    }
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Voice profile not saved.',
      statusCode: event.node.res.statusCode,
    }
  }
})
