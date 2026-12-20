import { createError, type H3Event } from 'h3'
import { requireHumanApiUser } from './authGuard'
import { userHasRole } from './authUser'
import { viewerShowsMature } from './contentAccess'
import prisma from './prisma'
import {
  visibleCompanions,
  type CompanionSlug,
  type CompanionStorage,
} from '~/utils/holodeck/companionAvatar'

/**
 * Who may see the sisters' Holodeck looks: the same Family/Admin human
 * accounts the Holodeck admits. Only an administrator (the owner) dresses
 * them. Sabrina stays behind the account's own mature setting.
 */
export async function requireCompanionViewer(event: H3Event) {
  const auth = await requireHumanApiUser(event)
  if (
    auth.kind !== 'jwt' ||
    auth.isServerKey ||
    auth.user.isGuest ||
    auth.user.id === 10 ||
    !auth.user.isActive ||
    auth.user.isRestricted ||
    (!auth.isAdmin && !userHasRole(auth.user, 'FAMILY'))
  )
    throw createError({
      statusCode: 403,
      message: 'Family or administrator session required.',
    })
  const mature = viewerShowsMature(auth.user)
  return {
    userId: auth.user.id,
    editable: auth.isAdmin === true,
    mature,
    slugs: visibleCompanions(mature),
  }
}

export const companionStorage: CompanionStorage = {
  read(slugs) {
    return prisma.holodeckCompanionAvatar.findMany({
      where: { slug: { in: [...slugs] } },
      select: { slug: true, revision: true, payload: true },
    })
  },
  async create(slug: CompanionSlug, revision, payload, userId) {
    try {
      await prisma.holodeckCompanionAvatar.create({
        data: { slug, revision, payload, updatedById: userId },
      })
      return true
    } catch (error) {
      if ((error as { code?: string } | null)?.code === 'P2002') return false
      throw error
    }
  },
  async update(slug: CompanionSlug, baseRevision, revision, payload, userId) {
    const result = await prisma.holodeckCompanionAvatar.updateMany({
      where: { slug, revision: baseRevision },
      data: { revision, payload, updatedById: userId },
    })
    return result.count === 1
  },
}
