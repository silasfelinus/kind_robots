import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import {
  catalogPortrait,
  SERENDIPITY_PORTRAIT,
} from '@/utils/serendipityPortrait'
import { RADIO_VOICES } from '@/utils/slimeCity/radio/voices'
import {
  requireVoiceSettingUser,
  voiceSubjectAccess,
} from '@/server/utils/characterVoiceSettings'
import { errorHandler } from '@/server/utils/error'
import {
  decodeVoiceSetting,
  MAX_SAVED_VOICE_PROFILES,
} from '@/utils/characterVoiceStorage'
import {
  characterVoiceKey,
  type CharacterVoiceProfile,
} from '@/utils/characterVoiceProfile'

async function visibleVoiceProfiles(
  profiles: CharacterVoiceProfile[],
  mature: boolean,
) {
  if (mature) return profiles
  const slugs = (kind: 'bot' | 'character') =>
    profiles
      .filter((profile) => profile.subject.kind === kind)
      .map((profile) => profile.subject.id)
  const [bots, characters] = await Promise.all([
    prisma.bot.findMany({
      where: { slug: { in: slugs('bot') }, isMature: true },
      select: { slug: true },
    }),
    prisma.character.findMany({
      where: { slug: { in: slugs('character') }, isMature: true },
      select: { slug: true },
    }),
  ])
  const hidden = new Set([
    'assistant:sabrina',
    ...bots.map((row) => 'bot:' + row.slug),
    ...characters.map((row) => 'character:' + row.slug),
  ])
  return profiles.filter(
    (profile) => !hidden.has(characterVoiceKey(profile.subject)),
  )
}

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireVoiceSettingUser(event)
    const access = voiceSubjectAccess(auth)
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
    const pageParam = getQuery(event).page ?? '0'
    if (typeof pageParam !== 'string' || !/^\d{1,5}$/.test(pageParam))
      throw createError({ statusCode: 400, message: 'Invalid catalog page.' })
    const page = Number(pageParam)
    const where = {
      isActive: true,
      ...(access.mature ? {} : { isMature: false }),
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
        skip: page * 50,
        take: 51,
        select: {
          slug: true,
          name: true,
          imagePath: true,
          avatarImage: true,
          ArtImage: {
            select: {
              imagePath: true,
              isPublic: true,
              isMature: true,
              isActive: true,
              userId: true,
            },
          },
        },
      }),
      prisma.character.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: page * 50,
        take: 51,
        select: {
          slug: true,
          name: true,
          imagePath: true,
          ArtImage: {
            select: {
              imagePath: true,
              isPublic: true,
              isMature: true,
              isActive: true,
              userId: true,
            },
          },
        },
      }),
    ])
    const artPath = (art: (typeof bots)[number]['ArtImage']) =>
      art?.isActive &&
      (access.mature || !art.isMature) &&
      (art.isPublic || auth.isAdmin || art.userId === auth.user.id)
        ? art.imagePath
        : null
    const choices = [
      ...(page === 0
        ? [
            {
              kind: 'assistant',
              id: 'serendipity',
              name: 'Serendipity',
              portrait: SERENDIPITY_PORTRAIT,
            },
            ...(access.mature
              ? [
                  {
                    kind: 'assistant',
                    id: 'sabrina',
                    name: 'Sabrina Casanova',
                    portrait: '',
                  },
                ]
              : []),
          ]
        : []),
      ...bots.slice(0, 50).map((row) => ({
        kind: 'bot',
        id: row.slug,
        name: row.name,
        portrait: catalogPortrait(
          row.imagePath,
          row.avatarImage,
          artPath(row.ArtImage),
        ),
      })),
      ...characters.slice(0, 50).map((row) => ({
        kind: 'character',
        id: row.slug,
        name: row.name,
        portrait: catalogPortrait(row.imagePath, artPath(row.ArtImage)),
      })),
      ...(page === 0
        ? RADIO_VOICES.filter(
            (card) =>
              !q ||
              (card.name + ' ' + card.id)
                .toLowerCase()
                .includes(q.toLowerCase()),
          ).map((card) => ({
            kind: 'radio',
            id: card.id,
            name: card.name,
            portrait: '',
          }))
        : []),
    ].filter((row) => row.id && /^[a-z0-9][a-z0-9_-]{0,99}$/.test(row.id))
    return {
      success: true,
      data: {
        userId: auth.user.id,
        profiles: await visibleVoiceProfiles(
          rows.map(decodeVoiceSetting),
          access.mature,
        ),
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
