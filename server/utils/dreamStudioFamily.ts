import type { H3Event } from 'h3'
import prisma from './prisma'
import { getMediaViewerAccessContext } from './artImageAccess'
import { userHasRole } from './authUser'

/** A signed-in, active Family member or admin. Owner direction (Silas,
 * 2026-12-13): finished Dream Studio creations, private and mature included,
 * go to the Dream digest for Family and admins. Mature still needs the
 * viewer's own adult preference; a CHILD role never shows mature. */
export type DreamStudioFamilyViewer = {
  userId: number
  isAdmin: boolean
  showMature: boolean
}

export async function dreamStudioFamilyViewer(
  event: H3Event,
): Promise<DreamStudioFamilyViewer | null> {
  const access = await getMediaViewerAccessContext(event)
  if (!access.isAuthenticated || access.userId === null) return null
  const user = await prisma.user.findUnique({
    where: { id: access.userId },
    select: {
      id: true,
      isActive: true,
      Role: true,
      UserRoles: { select: { role: true } },
    },
  })
  if (!user?.isActive) return null
  if (!access.isAdmin && !userHasRole(user, 'FAMILY')) return null
  return {
    userId: user.id,
    isAdmin: access.isAdmin,
    showMature: access.showMature,
  }
}

/** Where clause for Studio requests a Family viewer may see in the digest:
 * every active member's submitted requests, mature only when allowed. */
export function dreamStudioFamilyRequestWhere(viewer: DreamStudioFamilyViewer) {
  return {
    submittedAt: { not: null },
    User: { isActive: true },
    ...(viewer.showMature ? {} : { isMature: false }),
  }
}

/** Family-scoped art URL for a delivered Studio catalog creation. */
export function dreamStudioCreationArtUrl(
  entityType: string,
  entityId: number,
  version?: number | null,
): string {
  return (
    `/api/daily-dream-studio/creations/${entityType}/${entityId}/art` +
    (version ? `?v=${version}` : '')
  )
}
