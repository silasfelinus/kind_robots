import { createError, type H3Event } from 'h3'
import { requireHumanApiUser } from './authGuard'
import prisma from './prisma'
import type { AvatarStorage } from '~/utils/holodeck/playerAvatar'

export async function requireAvatarUser(event: H3Event): Promise<number> {
  const auth = await requireHumanApiUser(event)
  if (
    auth.isServerKey ||
    auth.user.isGuest ||
    auth.user.id === 10 ||
    !auth.user.isActive ||
    auth.user.isRestricted
  )
    throw createError({
      statusCode: 403,
      message: 'Sign in with an active personal account to save an avatar.',
    })
  return auth.user.id
}

export const avatarStorage: AvatarStorage = {
  read(userId) {
    return prisma.holodeckPlayerAvatar.findUnique({
      where: { userId },
      select: { revision: true, payload: true },
    })
  },
  async create(userId, revision, payload) {
    try {
      await prisma.holodeckPlayerAvatar.create({
        data: { userId, revision, payload },
      })
      return true
    } catch (error) {
      if ((error as { code?: string } | null)?.code === 'P2002') return false
      throw error
    }
  },
  async update(userId, baseRevision, revision, payload) {
    const result = await prisma.holodeckPlayerAvatar.updateMany({
      where: { userId, revision: baseRevision },
      data: { revision, payload },
    })
    return result.count === 1
  },
}
