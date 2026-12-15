import { randomInt } from 'node:crypto'
import { createError } from 'h3'
import { GrantSubject } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { loadFacetCatalogEntries } from './facetCatalog'
import {
  viewerShowsMature,
  visibilityWhere,
  type MaturityUser,
} from './contentAccess'
import type {
  DailyDreamReference,
  DailyDreamReferenceKind,
  DailyDreamReferencePage,
} from '~/utils/dailyDreamRequest'
import { compactArtReferenceClause } from '~/utils/compactArtPrompt'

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

// The composer uses precisely the same owner visibility policy as draft save.
// Non-public or mature image paths are deliberately not exposed by this list.
const referenceCardSelect = {
  id: true,
  FacetLinks: { select: { facetId: true } },
  compactArtPrompt: true,
  imagePath: true,
  isPublic: true,
  isMature: true,
  ArtImage: {
    select: {
      id: true,
      userId: true,
      isPublic: true,
      isMature: true,
      isActive: true,
      fileType: true,
    },
  },
} as const

type ReferenceArtRow = {
  imagePath: string | null
  isPublic: boolean | null
  isMature: boolean | null
  ArtImage: {
    id: number
    userId: number | null
    isPublic: boolean | null
    isMature: boolean | null
    isActive: boolean | null
    fileType: string
  } | null
}

/** Card art for an already authorized row. Owner-private art goes through the
 * owner-gated file route; a public entity's own site path is the last resort.
 * Mature art appears only on a mature request. */
export function dailyDreamReferenceImageUrl(
  row: ReferenceArtRow,
  scope: Pick<DailyDreamReferenceScope, 'user' | 'isMature'>,
): string | null {
  const image = row.ArtImage
  if (
    image?.isActive === true &&
    ['png', 'jpg', 'jpeg', 'webp'].includes(image.fileType.toLowerCase()) &&
    (image.isMature !== true || scope.isMature) &&
    ((image.isPublic === true && image.isMature !== true) ||
      (scope.user.id != null && image.userId === scope.user.id))
  )
    return `/api/art/images/${image.id}/file`
  const path = row.imagePath?.trim() ?? ''
  if (
    row.isPublic === true &&
    row.isMature !== true &&
    path.startsWith('/') &&
    !path.startsWith('//')
  )
    return path
  return null
}

const REFERENCE_PAGE_SIZE = 24

export async function listDailyDreamReferenceCards(
  kind: DailyDreamReferenceKind,
  scope: DailyDreamReferenceScope,
  search: string,
  after: number,
): Promise<DailyDreamReferencePage> {
  const where = {
    ...(await dailyDreamReferenceWhere(kind, scope)),
    id: { gt: after },
  }
  const args = {
    orderBy: { id: 'asc' } as const,
    take: REFERENCE_PAGE_SIZE + 1,
  }
  const named = {
    ...args,
    where: { ...where, name: { contains: search } },
    select: { ...referenceCardSelect, name: true, description: true } as const,
  }
  const titled = {
    ...args,
    where: { ...where, title: { contains: search } },
    select: { ...referenceCardSelect, title: true, description: true } as const,
  }
  const rows =
    kind === 'character'
      ? await prisma.character.findMany({
          ...named,
          select: { ...referenceCardSelect, name: true, backstory: true },
        })
      : kind === 'reward'
        ? await prisma.reward.findMany(named)
        : kind === 'bot'
          ? await prisma.bot.findMany(named)
          : kind === 'scenario'
            ? await prisma.scenario.findMany(titled)
            : kind === 'project'
              ? await prisma.project.findMany(titled)
              : await prisma.dream.findMany({
                  ...titled,
                  where: {
                    ...titled.where,
                    ...(kind === 'vibe' ? { dreamType: 'PITCH' } : {}),
                    ...(kind === 'location' ? { dreamType: 'LOCATION' } : {}),
                  },
                })
  const page = rows.slice(0, REFERENCE_PAGE_SIZE)
  const facetIds = [
    ...new Set(
      page.flatMap((row) => row.FacetLinks.map((link) => link.facetId)),
    ),
  ]
  const eligibleFacets = facetIds.length
    ? await loadFacetCatalogEntries({
        facetIds,
        userId: scope.user.id ?? undefined,
        isAdmin: scope.isAdmin,
        includeMature: scope.isMature && viewerShowsMature(scope.user),
        take: facetIds.length,
      })
    : []
  const facetsById = new Map(
    eligibleFacets
      .filter((facet) => !scope.isPublic || facet.isPublic)
      .map((facet) => [
        facet.id,
        { id: facet.id, title: facet.title, taxonomy: facet.taxonomy },
      ]),
  )
  return {
    items: page.map((row) => {
      const label = 'name' in row ? row.name : row.title
      const imageUrl = dailyDreamReferenceImageUrl(row, scope)
      return {
        id: row.id,
        kind,
        label,
        clause: compactArtReferenceClause(label, row.compactArtPrompt),
        description: 'backstory' in row ? row.backstory : row.description,
        facets: row.FacetLinks.flatMap(({ facetId }) => {
          const facet = facetsById.get(facetId)
          return facet ? [facet] : []
        }),
        imageUrl,
      }
    }),
    nextAfter:
      rows.length > REFERENCE_PAGE_SIZE ? (page.at(-1)?.id ?? null) : null,
  }
}

/** Resolve one reference as the owner. A previously sampled random ID is
 * treated like a fixed ID; never silently reroll after access revocation. */
export async function resolveDailyDreamReferenceCard(
  kind: DailyDreamReferenceKind,
  scope: DailyDreamReferenceScope,
  pinnedId?: number,
  excludedIds: readonly number[] = [],
) {
  const eligibleWhere = {
    ...(await dailyDreamReferenceWhere(kind, scope)),
    ...(pinnedId === undefined ? {} : { id: pinnedId }),
  }
  let where = {
    ...eligibleWhere,
    ...(pinnedId === undefined && excludedIds.length
      ? { id: { notIn: [...excludedIds] } }
      : {}),
  }
  const makeDreamWhere = () => ({
    ...where,
    ...(kind === 'vibe' ? { dreamType: 'PITCH' as const } : {}),
    ...(kind === 'location' ? { dreamType: 'LOCATION' as const } : {}),
  })
  let skip = 0
  if (pinnedId === undefined) {
    const countEligible = async () =>
      kind === 'character'
        ? await prisma.character.count({ where })
        : kind === 'reward'
          ? await prisma.reward.count({ where })
          : kind === 'bot'
            ? await prisma.bot.count({ where })
            : kind === 'scenario'
              ? await prisma.scenario.count({ where })
              : kind === 'project'
                ? await prisma.project.count({ where })
                : await prisma.dream.count({ where: makeDreamWhere() })
    let count = await countEligible()
    if (!count && excludedIds.length) {
      where = eligibleWhere
      count = await countEligible()
    }
    if (!count)
      throw createError({
        statusCode: 400,
        message: 'A catalog reference is unavailable.',
      })
    skip = randomInt(count)
  }
  const args = { where, skip, take: 1, orderBy: { id: 'asc' } as const }
  const select = {
    id: true,
    compactArtPrompt: true,
    isPublic: true,
    isMature: true,
  } as const
  const named = { ...args, select: { ...select, name: true } as const }
  const titled = { ...args, select: { ...select, title: true } as const }
  const rows =
    kind === 'character'
      ? await prisma.character.findMany(named)
      : kind === 'reward'
        ? await prisma.reward.findMany(named)
        : kind === 'bot'
          ? await prisma.bot.findMany(named)
          : kind === 'scenario'
            ? await prisma.scenario.findMany(titled)
            : kind === 'project'
              ? await prisma.project.findMany(titled)
              : await prisma.dream.findMany({
                  ...titled,
                  where: makeDreamWhere(),
                })
  const row = rows[0]
  if (!row)
    throw createError({
      statusCode: 400,
      message: 'A catalog reference is unavailable.',
    })
  const label = 'name' in row ? row.name : row.title
  return {
    id: row.id,
    kind,
    label,
    clause: compactArtReferenceClause(label, row.compactArtPrompt),
    isPublic: row.isPublic === true,
    isMature: row.isMature === true,
  }
}
