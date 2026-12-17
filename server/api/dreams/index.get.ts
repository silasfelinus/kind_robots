// /server/api/dreams/index.get.ts
import {
  createError,
  defineEventHandler,
  getHeader,
  getQuery,
  setHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { validateApiKey } from '@/server/utils/validateKey'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import {
  viewerShowsMature,
  viewablePackIds,
} from '@/server/utils/contentAccess'
import type { Prisma } from '~/prisma/generated/prisma/client'
import { withholdMatureEntities } from '@/server/utils/matureArtRefs'
import { parseDreamType } from './index'

type DreamListQuery = {
  take?: string
  holodeckCatalog?: string
  skip?: string
  includeMature?: string
  includeInactive?: string
  showInactive?: string
  mine?: string
  userOnly?: string
  search?: string
  dreamType?: string
  artCollectionId?: string
  scenarioId?: string
  characterId?: string
  rewardId?: string
}

// Browse responses carry only path/id metadata for art. Pathless legacy rows are
// hydrated by DreamCard only after its kr-gallery item enters the shared viewport
// window, so the full index never has to ship inline image bytes.
const artImageCardSelect = {
  id: true,
  imagePath: true,
  path: true,
  fileName: true,
  isMature: true,
} satisfies Prisma.ArtImageSelect

const collectionPreviewSelect = {
  id: true,
  label: true,
  imagePath: true,
  description: true,
  artPrompt: true,
  isMature: true,
  ArtImages: {
    take: 1,
    orderBy: {
      updatedAt: 'desc',
    },
    select: artImageCardSelect,
  },
} satisfies Prisma.ArtCollectionSelect

const dreamListInclude = {
  ArtImage: {
    select: artImageCardSelect,
  },
  ArtCollection: {
    select: collectionPreviewSelect,
  },
  ArtImages: {
    take: 1,
    orderBy: {
      updatedAt: 'desc',
    },
    select: artImageCardSelect,
  },
  // Relationship galleries need every attached collection id to decide whether
  // two Dreams are connected. Each collection still carries only one preview.
  ArtCollections: {
    select: collectionPreviewSelect,
  },
  Bots: {
    where: {
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      BotType: true,
      subtitle: true,
      description: true,
      avatarImage: true,
      imagePath: true,
      chatBorderImage: true,
      artImageId: true,
      isActive: true,
      isPublic: true,
    },
  },
  // These relation records are deliberately narrow, but complete. The old
  // `take: 3` caps made Connected/Available and client-side search incorrect
  // for Dreams with more than three scenarios, cast members, or rewards.
  Scenarios: {
    where: {
      isActive: true,
    },
    select: {
      id: true,
      title: true,
      description: true,
      locations: true,
      genres: true,
      imagePath: true,
      difficulty: true,
      tier: true,
      group: true,
      outputType: true,
      isActive: true,
      isPublic: true,
    },
  },
  Characters: {
    where: {
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      honorific: true,
      title: true,
      role: true,
      species: true,
      class: true,
      genre: true,
      imagePath: true,
      artImageId: true,
      isActive: true,
      isPublic: true,
    },
  },
  Rewards: {
    where: {
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      rewardType: true,
      rarity: true,
      imagePath: true,
      icon: true,
      isActive: true,
      isPublic: true,
    },
  },
  PitchSheet: {
    select: {
      id: true,
      title: true,
      subtitle: true,
      hook: true,
      imagePath: true,
      artImageId: true,
      icon: true,
      colorTheme: true,
      isActive: true,
      isPublic: true,
    },
  },
} satisfies Prisma.DreamInclude

/**
 * No `take` means the caller wants the complete lightweight browse index.
 * Explicit slices remain bounded so picker/search consumers can still ask for
 * a small window without turning an accidental huge value into an expensive
 * query.
 */
function normalizeLimit(
  value: unknown,
  fallback = 48,
  max = 200,
): number | undefined {
  if (value === undefined || value === null || value === '') return undefined

  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) return fallback

  return Math.min(parsed, max)
}

function normalizeSkip(value: unknown): number {
  const parsed = Number(value)

  if (!Number.isInteger(parsed) || parsed < 0) return 0

  return parsed
}

function normalizeBoolean(value: unknown): boolean {
  return value === true || value === 'true' || value === '1'
}

function normalizePositiveInt(value: unknown): number | null {
  const parsed = Number(value)

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery<DreamListQuery>(event)
    const holodeckCatalog = normalizeBoolean(query.holodeckCatalog)
    if (holodeckCatalog) setHeader(event, 'Cache-Control', 'private, no-store')
    const authorization = getHeader(event, 'authorization')

    let userId: number | null = null
    let userRole: string | null = null
    // The whole row, not just id/Role: the maturity rule reads `showMature`
    // off the account now, so the two scalars are no longer enough.
    let viewer: Awaited<ReturnType<typeof validateApiKey>>['user']

    if (holodeckCatalog) {
      const auth = await requireAdminApiUser(event)
      if (auth.kind !== 'jwt') {
        throw createError({
          statusCode: 403,
          message: 'Signed-in administrator required for Holodeck catalog.',
        })
      }
      // Use the canonical administrator guard, including secondary roles.
      // The catalog is deliberately limited to active non-mature locations.
      userId = auth.user.id
      userRole = 'ADMIN'
    } else if (authorization?.startsWith('Bearer ')) {
      try {
        const { isValid, user } = await validateApiKey(event)

        if (isValid && user?.id) {
          userId = user.id
          userRole = user.Role ?? null
          viewer = user
        }
      } catch {
        userId = null
        userRole = null
        viewer = undefined
      }
    }

    const isAdmin = userRole === 'ADMIN'
    const packIds = userId && !isAdmin ? await viewablePackIds(userId) : []
    const take = holodeckCatalog ? undefined : normalizeLimit(query.take)
    const skip = holodeckCatalog ? 0 : normalizeSkip(query.skip)
    /*
     * The account decides; the parameter may only NARROW. Silas, 2026-09-18:
     * "if something is mature but public, it should still only be seen by a
     * logged in user that has chosen mature true. there shouldn't be an option
     * for this to bleed." So an opted-in adult gets mature rows without asking,
     * `?includeMature=true` buys nothing the account does not already allow,
     * and `=false` still lets a surface opt out.
     *
     * Any admin bypass went with it: being an admin is not being an adult.
     */
    const includeMature = viewerShowsMature(
      viewer,
      typeof query.includeMature === 'undefined'
        ? undefined
        : normalizeBoolean(query.includeMature),
    )
    const includeInactive =
      normalizeBoolean(query.includeInactive) ||
      normalizeBoolean(query.showInactive)
    const userOnly =
      normalizeBoolean(query.mine) || normalizeBoolean(query.userOnly)
    const search = typeof query.search === 'string' ? query.search.trim() : ''
    const dreamType = parseDreamType(query.dreamType)
    const artCollectionId = normalizePositiveInt(query.artCollectionId)
    const scenarioId = normalizePositiveInt(query.scenarioId)
    const characterId = normalizePositiveInt(query.characterId)
    const rewardId = normalizePositiveInt(query.rewardId)

    const andFilters: Prisma.DreamWhereInput[] = []

    if (!includeInactive) {
      andFilters.push({ isActive: true })
    }

    if (!includeMature) {
      andFilters.push({ isMature: false })
    }

    if (userOnly) {
      andFilters.push(userId ? { userId } : { id: -1 })
    } else if (isAdmin) {
      andFilters.push({})
    } else if (userId) {
      andFilters.push({
        OR: [
          { isPublic: true },
          { userId },
          ...(packIds.length ? [{ packId: { in: packIds } }] : []),
        ],
      })
    } else {
      andFilters.push({ isPublic: true })
    }

    if (dreamType) {
      andFilters.push({ dreamType })
    }

    if (artCollectionId) {
      andFilters.push({ artCollectionId })
    }

    if (scenarioId) {
      andFilters.push({
        Scenarios: {
          some: { id: scenarioId },
        },
      })
    }

    if (characterId) {
      andFilters.push({
        Characters: {
          some: { id: characterId },
        },
      })
    }

    if (rewardId) {
      andFilters.push({
        Rewards: {
          some: { id: rewardId },
        },
      })
    }

    if (search) {
      andFilters.push({
        OR: [
          { title: { contains: search } },
          { description: { contains: search } },
          { pitch: { contains: search } },
          { flavorText: { contains: search } },
          { examples: { contains: search } },
          { artPrompt: { contains: search } },
          { designer: { contains: search } },
          {
            Scenarios: {
              some: {
                OR: [
                  { title: { contains: search } },
                  { description: { contains: search } },
                  { locations: { contains: search } },
                  { genres: { contains: search } },
                  { inspirations: { contains: search } },
                  {
                    Characters: {
                      some: {
                        OR: [
                          { name: { contains: search } },
                          { honorific: { contains: search } },
                          { title: { contains: search } },
                          { role: { contains: search } },
                          { species: { contains: search } },
                          { class: { contains: search } },
                          { genre: { contains: search } },
                          { personality: { contains: search } },
                          { backstory: { contains: search } },
                        ],
                      },
                    },
                  },
                ],
              },
            },
          },
          {
            Characters: {
              some: {
                OR: [
                  { name: { contains: search } },
                  { honorific: { contains: search } },
                  { title: { contains: search } },
                  { role: { contains: search } },
                  { species: { contains: search } },
                  { class: { contains: search } },
                  { genre: { contains: search } },
                  { personality: { contains: search } },
                  { backstory: { contains: search } },
                ],
              },
            },
          },
          {
            Rewards: {
              some: {
                OR: [
                  { name: { contains: search } },
                  { description: { contains: search } },
                  { flavorText: { contains: search } },
                  { effect: { contains: search } },
                  { collection: { contains: search } },
                ],
              },
            },
          },
          {
            Bots: {
              some: {
                OR: [
                  { name: { contains: search } },
                  { slug: { contains: search } },
                  { subtitle: { contains: search } },
                  { description: { contains: search } },
                  { botIntro: { contains: search } },
                  { narrativeVoice: { contains: search } },
                  { personality: { contains: search } },
                ],
              },
            },
          },
        ],
      })
    }

    const where: Prisma.DreamWhereInput = holodeckCatalog
      ? { dreamType: 'LOCATION', isActive: true, isMature: false }
      : { AND: andFilters }

    const [dreams, count] = await Promise.all([
      prisma.dream.findMany({
        where,
        ...(take === undefined ? {} : { take }),
        skip,
        orderBy: {
          updatedAt: 'desc',
        },
        include: dreamListInclude,
      }),
      prisma.dream.count({ where }),
    ])

    event.node.res.statusCode = 200

    return {
      success: true,
      message: 'Dreams loaded successfully.',
      data: await withholdMatureEntities(
        dreams,
        holodeckCatalog || !includeMature,
      ),
      ...(holodeckCatalog ? { meta: { actorId: userId, count } } : {}),
      count,
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500

    event.node.res.statusCode = statusCode

    return {
      success: false,
      message: handled.message || 'Failed to load dreams.',
      data: null,
      statusCode,
    }
  }
})
