import { createError } from 'h3'
import { GrantSubject } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import {
  viewerShowsMature,
  visibilityWhere,
  type MaturityUser,
} from './contentAccess'
import type {
  DailyDreamReference,
  DailyDreamReferenceKind,
} from '~/utils/dailyDreamRequest'

export type DailyDreamReferenceScope = {
  user: MaturityUser
  isAdmin: boolean
  isPublic: boolean
  isMature: boolean
}

export async function dailyDreamReferenceWhere(
  kind: DailyDreamReferenceKind,
  scope: DailyDreamReferenceScope,
) {
  const packGated = [
    'character',
    'reward',
    'dream',
    'vibe',
    'location',
  ].includes(kind)
  const includeMature = scope.isMature && viewerShowsMature(scope.user)
  const visibility = await visibilityWhere(
    scope.user,
    {
      isPublic: true,
      isMature: true,
      ...(packGated ? { packGated: true } : {}),
      ...(kind === 'project' ? { grantSubject: GrantSubject.PROJECT } : {}),
    },
    scope.isAdmin,
    includeMature,
  )
  return {
    ...visibility,
    isActive: true,
    ...(scope.isPublic ? { isPublic: true } : {}),
    ...(includeMature ? {} : { isMature: false }),
  }
}

async function eligibleIds(
  kind: DailyDreamReferenceKind,
  scope: DailyDreamReferenceScope,
  ids: number[],
) {
  const args = {
    where: {
      ...(await dailyDreamReferenceWhere(kind, scope)),
      ...(ids.length ? { id: { in: ids } } : {}),
    },
    select: { id: true } as const,
    take: ids.length || 1,
  }
  switch (kind) {
    case 'character':
      return prisma.character.findMany(args)
    case 'reward':
      return prisma.reward.findMany(args)
    case 'scenario':
      return prisma.scenario.findMany(args)
    case 'bot':
      return prisma.bot.findMany(args)
    case 'project':
      return prisma.project.findMany(args)
    case 'dream':
    case 'vibe':
    case 'location':
      return prisma.dream.findMany({
        ...args,
        where: {
          ...args.where,
          ...(kind === 'vibe' ? { dreamType: 'PITCH' } : {}),
          ...(kind === 'location' ? { dreamType: 'LOCATION' } : {}),
        },
      })
  }
}

export async function assertDailyDreamReferences(
  references: readonly DailyDreamReference[],
  scope: DailyDreamReferenceScope,
) {
  const byKind = new Map<DailyDreamReferenceKind, DailyDreamReference[]>()
  for (const reference of references) {
    const group = byKind.get(reference.kind) ?? []
    group.push(reference)
    byKind.set(reference.kind, group)
  }
  for (const [kind, group] of byKind) {
    const fixedIds = [
      ...new Set(
        group.flatMap((ref) => (ref.mode === 'fixed' ? [ref.id] : [])),
      ),
    ]
    const rows = await eligibleIds(kind, scope, fixedIds)
    const found = new Set(rows.map((row) => row.id))
    if (!rows.length || fixedIds.some((id) => !found.has(id))) {
      throw createError({
        statusCode: 400,
        message: 'A selected catalog reference is unavailable.',
      })
    }
  }
}
