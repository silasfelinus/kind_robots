// /server/api/dream-relations/index.ts — shared helpers for the DreamRelation REST surface.
import { createError } from 'h3'
import type {
  DreamRelationType,
  Prisma,
} from '~/prisma/generated/prisma/client'

export type DreamRelationListQuery = {
  dreamId?: string
  fromDreamId?: string
  toDreamId?: string
  relationType?: string
}

export const dreamRelationTypes: DreamRelationType[] = [
  'IS_A',
  'APPEARS_IN',
  'CONTAINS',
  'RELATED',
  'INSPIRED_BY',
]

export function parseDreamRelationType(
  value: unknown,
): DreamRelationType | null {
  return typeof value === 'string' &&
    dreamRelationTypes.includes(value as DreamRelationType)
    ? (value as DreamRelationType)
    : null
}

export const dreamRelationSelect = {
  id: true,
  createdAt: true,
  updatedAt: true,
  fromDreamId: true,
  toDreamId: true,
  relationType: true,
  note: true,
}

export function buildDreamRelationListWhere(
  query: DreamRelationListQuery,
  dreamVisibility: Prisma.DreamWhereInput,
): Prisma.DreamRelationWhereInput | undefined {
  const and: Prisma.DreamRelationWhereInput[] = []

  if (Object.keys(dreamVisibility).length > 0) {
    and.push({ FromDream: { is: dreamVisibility } })
    and.push({ ToDream: { is: dreamVisibility } })
  }

  const dreamId = Number(query.dreamId)
  if (Number.isInteger(dreamId) && dreamId > 0) {
    and.push({ OR: [{ fromDreamId: dreamId }, { toDreamId: dreamId }] })
  }

  const fromDreamId = Number(query.fromDreamId)
  if (Number.isInteger(fromDreamId) && fromDreamId > 0) {
    and.push({ fromDreamId })
  }

  const toDreamId = Number(query.toDreamId)
  if (Number.isInteger(toDreamId) && toDreamId > 0) {
    and.push({ toDreamId })
  }

  const relationType = parseDreamRelationType(query.relationType)
  if (relationType) and.push({ relationType })

  return and.length ? { AND: and } : undefined
}

export function getDreamRelationId(idParam: unknown): number {
  const id = Number(idParam)

  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      message: 'Invalid DreamRelation ID. It must be a positive integer.',
    })
  }

  return id
}
