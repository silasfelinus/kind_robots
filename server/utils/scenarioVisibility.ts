// Who may see a Scenario and the Facets listed beside it. Shared by the
// Scenario list and detail routes so the two cannot drift apart.
import type { Prisma } from '~/prisma/generated/prisma/client'

export function scenarioVisibilityWhere(options: {
  userId: number | null
  isAdmin: boolean
  isRestricted: boolean
}): Prisma.ScenarioWhereInput {
  const clauses: Prisma.ScenarioWhereInput[] = []

  if (!options.isAdmin) {
    clauses.push(
      options.userId
        ? { OR: [{ isPublic: true }, { userId: options.userId }] }
        : { isPublic: true },
    )
  }

  // Applied to an admin too: being an admin is not being an adult.
  if (options.isRestricted) clauses.push({ isMature: false })

  return clauses.length ? { AND: clauses } : {}
}

export function facetVisibilityWhere(options: {
  userId: number | null
  isAdmin: boolean
}): Prisma.FacetWhereInput {
  const where: Prisma.FacetWhereInput = { isActive: true }
  if (options.isAdmin) return where

  where.isMature = false
  where.OR = options.userId
    ? [{ isPublic: true }, { userId: options.userId }]
    : [{ isPublic: true }]
  return where
}
