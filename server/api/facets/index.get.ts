// GET /api/facets
import { createError, defineEventHandler, getQuery } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { getOptionalApiUser } from '~/server/utils/authGuard'
import { withholdMatureEntities } from '~/server/utils/matureArtRefs'
import {
  viewerShowsMature,
  viewablePackIds,
} from '~/server/utils/contentAccess'
import {
  facetSummarySelect,
  hydrateFacetSummaries,
} from '~/server/utils/facetAssignments'
import { normalizeFacetLookupKey } from '~/utils/facetAliases'
import { normalizeFacetTaxonomy } from '~/server/utils/facetProfileInput'

type FacetListQuery = {
  search?: string
  taxonomy?: string
  /** @deprecated Rejected. Use taxonomy. */
  kind?: string
  includeInactive?: string
  includeMature?: string
  mine?: string
  take?: string
  skip?: string
}

function toBoolean(value: unknown): boolean {
  return value === true || value === 'true' || value === '1'
}

function toPositiveInt(value: unknown, fallback: number, max: number): number {
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 0) return fallback
  return Math.min(parsed, max)
}

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery<FacetListQuery>(event)
    if (query.kind !== undefined) {
      throw createError({
        statusCode: 400,
        message: 'Facet kind filtering is deprecated. Use taxonomy instead.',
      })
    }

    const auth = await getOptionalApiUser(event)
    const userId = auth?.user.id ?? null
    const isAdmin = auth?.isAdmin ?? false
    const packIds = userId && !isAdmin ? await viewablePackIds(userId) : []
    const includeInactive = isAdmin && toBoolean(query.includeInactive)
    /*
     * Was admin-gated, which is the wrong axis: being an admin is not being an
     * adult, and an adult who is NOT an admin was refused content their own
     * account allows. The account decides now; the parameter may only narrow.
     */
    const includeMature = viewerShowsMature(
      auth?.user,
      typeof query.includeMature === 'undefined'
        ? undefined
        : toBoolean(query.includeMature),
    )
    const mine = toBoolean(query.mine)
    const take = Math.max(1, toPositiveInt(query.take, 100, 250))
    const skip = toPositiveInt(query.skip, 0, 100000)
    const search = typeof query.search === 'string' ? query.search.trim() : ''
    const taxonomy =
      typeof query.taxonomy === 'string' && query.taxonomy.trim()
        ? normalizeFacetTaxonomy(query.taxonomy)
        : null

    const andFilters: Prisma.FacetWhereInput[] = []
    if (!includeInactive) andFilters.push({ isActive: true })
    if (!includeMature) andFilters.push({ isMature: false })

    if (mine) {
      andFilters.push(userId ? { userId } : { id: -1 })
    } else if (!isAdmin) {
      andFilters.push(
        userId
          ? {
              OR: [
                { isPublic: true },
                { userId },
                ...(packIds.length ? [{ packId: { in: packIds } }] : []),
              ],
            }
          : { isPublic: true },
      )
    }

    if (taxonomy) {
      const profileIds = await prisma.facetProfile.findMany({
        where: { taxonomy },
        select: { facetId: true },
      })
      if (!profileIds.length) {
        return { success: true, data: [], count: 0 }
      }
      andFilters.push({
        id: { in: profileIds.map((profile) => profile.facetId) },
      })
    }

    if (search) {
      const lookupKey = normalizeFacetLookupKey(search)
      const aliasMatches = lookupKey
        ? await prisma.facetAlias.findMany({
            where: {
              isActive: true,
              lookupKey: { contains: lookupKey },
            },
            select: { facetId: true },
            take: 250,
          })
        : []

      andFilters.push({
        OR: [
          { title: { contains: search } },
          { slug: { contains: search } },
          { description: { contains: search } },
          { id: { in: aliasMatches.map((alias) => alias.facetId) } },
        ],
      })
    }

    const facets = await prisma.facet.findMany({
      where: andFilters.length ? { AND: andFilters } : undefined,
      orderBy: [{ title: 'asc' }],
      take,
      skip,
      select: facetSummarySelect,
    })
    const hydrated = await hydrateFacetSummaries(facets)
    hydrated.sort((a, b) =>
      a.taxonomy === b.taxonomy
        ? a.sortOrder === b.sortOrder
          ? a.title.localeCompare(b.title)
          : a.sortOrder - b.sortOrder
        : a.taxonomy.localeCompare(b.taxonomy),
    )

    return {
      success: true,
      data: await withholdMatureEntities(hydrated, !includeMature),
      count: hydrated.length,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      ...handled,
      statusCode: event.node.res.statusCode,
    }
  }
})
