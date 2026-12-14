import { defineEventHandler } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { withholdMatureEntities } from '@/server/utils/matureArtRefs'
import {
  dreamStudioCreationArtUrl,
  dreamStudioFamilyViewer,
  type DreamStudioFamilyViewer,
} from '@/server/utils/dreamStudioFamily'

const archiveArtSelect = {
  id: true,
  createdAt: true,
  updatedAt: true,
  fileName: true,
  fileType: true,
  path: true,
  imagePath: true,
  thumbnailPath: true,
  cardPath: true,
  heroPath: true,
  iconPath: true,
  artPrompt: true,
  promptString: true,
  userId: true,
  isPublic: true,
  isMature: true,
} as const

const archiveCollectionSelect = {
  id: true,
  createdAt: true,
  updatedAt: true,
  label: true,
  description: true,
  imagePath: true,
  isPublic: true,
  isMature: true,
  isActive: true,
  artPrompt: true,
  ArtImages: {
    take: 6,
    orderBy: { createdAt: 'desc' as const },
    select: archiveArtSelect,
  },
} as const

const publicArchiveObjectWhere = {
  isActive: true,
  isPublic: true,
  isMature: false,
} as const

const STUDIO_SLUG = 'dream-studio-'

/** Family and admins also see Dream Studio creations, private included;
 * mature only with their own adult preference (Silas, 2026-12-13). Visitors
 * see the public archive exactly as before. */
function studioObjectWhere(viewer: DreamStudioFamilyViewer) {
  return {
    OR: [
      publicArchiveObjectWhere,
      {
        isActive: true,
        slug: { startsWith: STUDIO_SLUG },
        User: { isActive: true },
        ...(viewer.showMature ? {} : { isMature: false }),
      },
    ],
  }
}

type StudioArtRow = {
  id: number
  slug?: string | null
  artImageId?: number | null
  imagePath?: string | null
  cardPath?: string | null
  heroPath?: string | null
  iconPath?: string | null
}

/** Owner-gated media cannot load for another member, so Studio rows read
 * their art through the Family creation art route. */
function withStudioArt<T extends StudioArtRow>(row: T, type: string): T {
  if (!row.slug?.startsWith(STUDIO_SLUG)) return row
  return {
    ...row,
    imagePath: row.artImageId
      ? dreamStudioCreationArtUrl(type, row.id, row.artImageId)
      : null,
    cardPath: null,
    heroPath: null,
    iconPath: null,
  }
}

const noStudioGallery = {
  ArtImage: null,
  ArtImages: [],
  ArtCollection: null,
  ArtCollections: [],
}

const relatedDreamInclude = {
  PitchSheet: true,
  ArtImage: { select: archiveArtSelect },
  ArtImages: {
    take: 1,
    orderBy: { createdAt: 'desc' as const },
    select: archiveArtSelect,
  },
  ArtCollection: { select: archiveCollectionSelect },
  ArtCollections: {
    take: 1,
    orderBy: { updatedAt: 'desc' as const },
    select: archiveCollectionSelect,
  },
} as const

export default defineEventHandler(async (event) => {
  try {
    const viewer = await dreamStudioFamilyViewer(event)
    const objectWhere = viewer
      ? studioObjectWhere(viewer)
      : publicArchiveObjectWhere
    const publicArchiveWhere = {
      dreamType: 'PITCH' as const,
      isActive: true,
      isPublic: true,
      isMature: false,
      OR: [
        {
          designer: 'dream-cycle',
          PitchSheet: { isNot: null },
        },
        { designer: 'Daily Dream Facet Engine' },
        { slug: { startsWith: 'daily-dream-' } },
      ],
    }
    const rows = await prisma.dream.findMany({
      where: viewer
        ? {
            OR: [
              publicArchiveWhere,
              {
                dreamType: 'PITCH' as const,
                isActive: true,
                designer: 'Dream Studio',
                slug: { startsWith: STUDIO_SLUG },
                User: { isActive: true },
                ...(viewer.showMature ? {} : { isMature: false }),
              },
            ],
          }
        : publicArchiveWhere,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
      include: {
        PitchSheet: true,
        ArtImage: { select: archiveArtSelect },
        ArtImages: {
          take: 6,
          orderBy: { createdAt: 'desc' },
          select: archiveArtSelect,
        },
        ArtCollection: { select: archiveCollectionSelect },
        ArtCollections: {
          take: 3,
          orderBy: { updatedAt: 'desc' },
          select: archiveCollectionSelect,
        },
        Characters: {
          where: objectWhere,
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
        Rewards: {
          where: objectWhere,
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
        Scenarios: {
          where: objectWhere,
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
        Bots: {
          where: objectWhere,
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
        RelationsFrom: {
          where: {
            ToDream: {
              is: objectWhere,
            },
          },
          include: {
            ToDream: { include: relatedDreamInclude },
          },
        },
        RelationsTo: {
          where: {
            FromDream: {
              is: objectWhere,
            },
          },
          include: {
            FromDream: { include: relatedDreamInclude },
          },
        },
      },
    })
    const studioOwners = new Map(
      (
        await prisma.user.findMany({
          where: {
            id: {
              in: rows
                .filter((row) => row.slug?.startsWith(STUDIO_SLUG))
                .flatMap((row) => (row.userId ? [row.userId] : [])),
            },
          },
          select: { id: true, username: true },
        })
      ).map((user) => [user.id, user.username]),
    )
    const data = rows.map((row) => {
      const studio = row.slug?.startsWith(STUDIO_SLUG)
      return {
        ...withStudioArt(row, 'dream'),
        ...(studio ? noStudioGallery : {}),
        Characters: row.Characters.map((item) =>
          withStudioArt(item, 'character'),
        ),
        Rewards: row.Rewards.map((item) => withStudioArt(item, 'reward')),
        Scenarios: row.Scenarios.map((item) => withStudioArt(item, 'scenario')),
        RelationsFrom: row.RelationsFrom.map((relation) => ({
          ...relation,
          ToDream: relation.ToDream.slug?.startsWith(STUDIO_SLUG)
            ? {
                ...withStudioArt(relation.ToDream, 'dream'),
                ...noStudioGallery,
              }
            : relation.ToDream,
        })),
        studio: studio
          ? {
              by: row.userId ? (studioOwners.get(row.userId) ?? null) : null,
              isPublic: row.isPublic === true,
              isMature: row.isMature === true,
            }
          : null,
      }
    })

    event.node.res.statusCode = 200
    if (viewer) event.node.res.setHeader('Cache-Control', 'private, no-store')
    return {
      success: true,
      message: 'Daily Dream archive loaded successfully.',
      data: await withholdMatureEntities(data, !viewer?.showMature),
      count: data.length,
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode

    return {
      success: false,
      message: handled.message || 'Failed to load the Daily Dream archive.',
      data: [],
      count: 0,
      statusCode,
    }
  }
})
