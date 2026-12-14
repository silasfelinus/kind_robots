import { createError, type H3Event } from 'h3'
import prisma from './prisma'
import { requireApiUser } from './authGuard'
import { userHasRole } from './authUser'
import { RADIO_VOICES } from '@/utils/slimeCity/radio/voices'
import type { VoiceSubject } from '@/utils/characterVoiceProfile'

export async function requireVoiceSettingUser(event: H3Event) {
  const auth = await requireApiUser(event)
  if (
    auth.kind !== 'jwt' ||
    (!auth.isAdmin && !userHasRole(auth.user, 'FAMILY'))
  )
    throw createError({
      statusCode: 403,
      message: 'Family or administrator session required.',
    })
  return auth
}

export async function accessibleVoiceSubject(
  subject: VoiceSubject,
  userId: number,
  isAdmin: boolean,
): Promise<boolean> {
  if (subject.kind === 'assistant') return subject.id === 'serendipity'
  if (subject.kind === 'radio')
    return RADIO_VOICES.some((card) => card.id === subject.id)
  const where = {
    slug: subject.id,
    isActive: true,
    isMature: false,
    ...(isAdmin ? {} : { OR: [{ userId }, { isPublic: true }] }),
  }
  const found =
    subject.kind === 'bot'
      ? await prisma.bot.findFirst({ where, select: { id: true } })
      : await prisma.character.findFirst({ where, select: { id: true } })
  return found !== null
}
