// /server/utils/gameAppearance.ts
//
// Shared reads for GameAppearance, the link table between a resource row and
// a Play game. The subject's own visibility decides who may see its links:
// a private or mature resource's game links are as private as the resource.
import prisma from './prisma'
import type { AuthGuardResult } from './authGuard'
import { viewerShowsMature } from './contentAccess'
import type { GameAppearanceEntityType } from '~/utils/gameRegistry'

export type GameAppearanceSubject = {
  id: number
  isPublic: boolean
  isMature: boolean
  userId: number | null
}

const subjectSelect = {
  id: true,
  isPublic: true,
  isMature: true,
  userId: true,
} as const

export async function loadGameAppearanceSubject(
  entityType: GameAppearanceEntityType,
  entityId: number,
): Promise<GameAppearanceSubject | null> {
  const db = prisma
  const where = { id: entityId }
  switch (entityType) {
    case 'character':
      return db.character.findUnique({ where, select: subjectSelect })
    case 'reward':
      return db.reward.findUnique({ where, select: subjectSelect })
    case 'dream':
      return db.dream.findUnique({ where, select: subjectSelect })
    case 'facet':
      return db.facet.findUnique({ where, select: subjectSelect })
    case 'scenario':
      return db.scenario.findUnique({ where, select: subjectSelect })
    case 'monster':
      return db.monster.findUnique({ where, select: subjectSelect })
  }
}

export function canViewGameAppearanceSubject(
  subject: GameAppearanceSubject,
  viewer: AuthGuardResult | null,
): boolean {
  if (viewer?.isAdmin) return true
  const isOwner = Boolean(
    viewer && subject.userId && subject.userId === viewer.user.id,
  )
  if (!subject.isPublic && !isOwner) return false
  if (subject.isMature && !isOwner && !viewerShowsMature(viewer?.user)) {
    return false
  }
  return true
}

export const gameAppearanceSelect = {
  id: true,
  createdAt: true,
  updatedAt: true,
  entityType: true,
  entityId: true,
  gameKey: true,
  role: true,
  gameEntityKey: true,
  status: true,
  source: true,
  note: true,
  projectId: true,
  todoId: true,
} as const

export type GameAppearanceSubjectSummary = {
  id: number
  name: string
  slug: string | null
}

export async function loadGameAppearanceSubjectSummary(
  entityType: GameAppearanceEntityType,
  entityId: number,
): Promise<GameAppearanceSubjectSummary | null> {
  const db = prisma
  const where = { id: entityId }
  const named = { id: true, name: true, slug: true } as const
  const titled = { id: true, title: true, slug: true } as const
  switch (entityType) {
    case 'character':
      return db.character.findUnique({ where, select: named })
    case 'reward':
      return db.reward.findUnique({ where, select: named })
    case 'monster':
      return db.monster.findUnique({ where, select: named })
    case 'dream': {
      const row = await db.dream.findUnique({ where, select: titled })
      return row ? { id: row.id, name: row.title, slug: row.slug } : null
    }
    case 'facet': {
      const row = await db.facet.findUnique({ where, select: titled })
      return row ? { id: row.id, name: row.title, slug: row.slug } : null
    }
    case 'scenario': {
      const row = await db.scenario.findUnique({ where, select: titled })
      return row ? { id: row.id, name: row.title, slug: row.slug } : null
    }
  }
}
