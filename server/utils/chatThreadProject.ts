import { createError } from 'h3'
import prisma from './prisma'
import { canExposeConductorProject } from './conductorMatureProjects'
import { viewerShowsMature } from './contentAccess'
import type { requireChatFriendUser } from './chatFriendService'

type ProjectThreadAuth = Awaited<ReturnType<typeof requireChatFriendUser>>

export const chatThreadProjectSelect = {
  id: true,
  conductorSlug: true,
  title: true,
  isPublic: true,
  isMature: true,
  lastSyncedAt: true,
} as const

type ProjectThreadRow = {
  id: number
  conductorSlug: string | null
  title: string
  isPublic: boolean
  isMature: boolean
  lastSyncedAt: Date | null
}

export function publicChatThreadProject(
  auth: ProjectThreadAuth,
  row: ProjectThreadRow | null,
) {
  if (!auth.isAdmin || !row?.conductorSlug || !row.lastSyncedAt) return null
  const mature = viewerShowsMature(auth.user)
  if (
    (row.isMature && !mature) ||
    !canExposeConductorProject(row.conductorSlug, mature, row.isPublic, true)
  )
    return null
  return { slug: row.conductorSlug, title: row.title }
}

export async function readChatThreadProject(
  auth: ProjectThreadAuth,
  projectId: number | null,
) {
  if (!auth.isAdmin || projectId === null) return null
  return publicChatThreadProject(
    auth,
    await prisma.project.findUnique({
      where: { id: projectId },
      select: chatThreadProjectSelect,
    }),
  )
}

export async function projectForChatThread(
  auth: ProjectThreadAuth,
  slug: string | null,
) {
  if (!auth.isAdmin)
    throw createError({
      statusCode: 403,
      message: 'Administrator access is required to change a project.',
    })
  if (slug === null) return null
  const project = await prisma.project.findFirst({
    where: {
      conductorSlug: slug,
      lastSyncedAt: { not: null },
      isActive: true,
      status: { in: ['ACTIVE', 'CONTINUOUS', 'PLAYTEST'] },
    },
    select: chatThreadProjectSelect,
  })
  if (
    !project ||
    project.conductorSlug !== slug ||
    !publicChatThreadProject(auth, project)
  )
    throw createError({
      statusCode: 404,
      message: 'That active Conductor project is unavailable.',
    })
  return project.id
}
