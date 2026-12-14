import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { RADIO_VOICES } from '@/utils/slimeCity/radio/voices'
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
    const query = getQuery(event).q
    if (
      query !== undefined &&
      (typeof query !== 'string' || query.length > 100)
    )
      throw createError({ statusCode: 400, message: 'Invalid catalog search.' })
    const q = typeof query === 'string' ? query.trim() : ''
    const where = {
      isActive: true,
      isMature: false,
      AND: [
        ...(auth.isAdmin
          ? []
          : [{ OR: [{ userId: auth.user.id }, { isPublic: true }] }]),
        ...(q
          ? [{ OR: [{ name: { contains: q } }, { slug: { contains: q } }] }]
          : []),
      ],
      slug: { not: null },
    }
    const [bots, characters] = await Promise.all([
      prisma.bot.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        take: 51,
        select: { slug: true, name: true },
      }),
      prisma.character.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        take: 51,
        select: { slug: true, name: true },
      }),
    ])
    const choices = [
      ...bots
        .slice(0, 50)
        .map((row) => ({ kind: 'bot', id: row.slug, name: row.name })),
      ...characters
        .slice(0, 50)
        .map((row) => ({ kind: 'character', id: row.slug, name: row.name })),
      ...RADIO_VOICES.filter(
        (card) =>
          !q ||
          (card.name + ' ' + card.id).toLowerCase().includes(q.toLowerCase()),
      ).map((card) => ({ kind: 'radio', id: card.id, name: card.name })),
    ].filter((row) => row.id && /^[a-z0-9][a-z0-9_-]{0,99}$/.test(row.id))
    return {
      success: true,
      data: {
        userId: auth.user.id,
        profiles: rows.map(decodeVoiceSetting),
        choices,
        more: bots.length > 50 || characters.length > 50,
      },
    }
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
