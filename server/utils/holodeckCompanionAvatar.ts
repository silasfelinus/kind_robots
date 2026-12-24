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
 * accounts the Holodeck admits. Each account dresses them for itself; an
 * administrator (the owner) sets the house look the others start from. Sabrina
 * stays behind the account's own mature setting.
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
    /** Where this account's own looks are kept; null for the owner. */
    own: auth.isAdmin === true ? null : ownCompanionStorage(auth.user.id),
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

/** One account's own looks for the sisters; never read for another account. */
export function ownCompanionStorage(userId: number): CompanionStorage {
  return {
    read(slugs) {
      return prisma.holodeckSisterMakeover.findMany({
        where: { userId, slug: { in: [...slugs] } },
        select: { slug: true, revision: true, payload: true },
      })
    },
    async create(slug, revision, payload) {
      try {
        await prisma.holodeckSisterMakeover.create({
          data: { userId, slug, revision, payload },
        })
        return true
      } catch (error) {
        if ((error as { code?: string } | null)?.code === 'P2002') return false
        throw error
      }
    },
    async update(slug, baseRevision, revision, payload) {
      const result = await prisma.holodeckSisterMakeover.updateMany({
        where: { userId, slug, revision: baseRevision },
        data: { revision, payload },
      })
      return result.count === 1
    },
  }
}
