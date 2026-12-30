import prisma from './prisma'
import { GrantSubject } from '~/prisma/generated/prisma/client'
import {
  viewerShowsMature,
  visibilityWhere,
  type MaturityUser,
} from './contentAccess'
import type {
  ArtRandomObjectType,
  FixedArtReferencePage,
} from '~/utils/artRandomOptions'
import { compactArtReferenceClause } from '~/utils/compactArtPrompt'
import { forgeGalleryVisibility } from '~/utils/figureForgeGallery'

export const PUBLIC_FIXED_ART_REFERENCE_WHERE = {
  isActive: true,
  isPublic: true,
  isMature: false,
} as const

export type ArtObjectReferenceViewer = {
  user?: MaturityUser | null
  isAdmin?: boolean
  showMature?: boolean
}

/** One visibility predicate for typed fixed tokens, random pools and gallery.
 * Generation must not use the gallery's own-mature-row cover exception. */
export async function artObjectReferenceWhere(
  type: ArtRandomObjectType,
  viewer: ArtObjectReferenceViewer,
) {
  const visibility = await visibilityWhere(
    viewer.user,
    {
      isPublic: true,
      isMature: true,
      ...(['character', 'reward', 'dream', 'location'].includes(type)
        ? { packGated: true }
        : {}),
      ...(type === 'project' ? { grantSubject: GrantSubject.PROJECT } : {}),
    },
    viewer.isAdmin ?? false,
    viewer.showMature,
  )
  return {
    ...visibility,
    ...(viewerShowsMature(viewer.user, viewer.showMature)
      ? {}
      : { isMature: false }),
    isActive: true,
  }
}

const PAGE_SIZE = 24
const cardSelect = {
  id: true,
  compactArtPrompt: true,
  isPublic: true,
  isMature: true,
  imagePath: true,
  ArtImage: {
    select: {
      id: true,
      isPublic: true,
      isMature: true,
      isActive: true,
      fileType: true,
    },
  },
} as const

/** A public, non-mature row's own site-relative art (e.g. a seeded portrait). */
function publicRowImagePath(value: string | null | undefined): string | null {
  const path = value?.trim() ?? ''
  return path.startsWith('/') && !path.startsWith('//') ? path : null
}

function publicImageUrl(
  image: {
    id: number
    isPublic: boolean | null
    isMature: boolean | null
    isActive: boolean | null
    fileType: string
  } | null,
): string | null {
  if (
    !image ||
    image.isPublic !== true ||
    image.isMature !== false ||
    image.isActive !== true ||
    !['png', 'jpg', 'jpeg', 'webp'].includes(image.fileType.toLowerCase())
  ) {
    return null
  }
  return `/api/art/images/${image.id}/file`
}

export async function listPublicFixedArtReferences(
  type: ArtRandomObjectType,
  search: string,
  after: number,
  viewer?: ArtObjectReferenceViewer,
  figureOwnerId?: number,
): Promise<FixedArtReferencePage> {
  if (figureOwnerId) {
    if (type !== 'character' && type !== 'bot')
      return { items: [], nextAfter: null }
    const visibility = forgeGalleryVisibility(figureOwnerId)
    const query = {
      where: {
        ...visibility,
        OR: [...visibility.OR],
        id: { gt: after },
        name: { contains: search },
      },
      orderBy: { id: 'asc' } as const,
      take: PAGE_SIZE + 1,
      select: { id: true, name: true, isPublic: true } as const,
    }
    const rows =
      type === 'character'
        ? await prisma.character.findMany(query)
        : await prisma.bot.findMany(query)
    const page = rows.slice(0, PAGE_SIZE)
    return {
      items: page.map((row) => ({
        id: row.id,
        type,
        label: row.name,
        clause: '',
        isPublic: row.isPublic,
        isMature: false,
        imageUrl: null,
      })),
      nextAfter: rows.length > PAGE_SIZE ? (page.at(-1)?.id ?? null) : null,
    }
  }

  const args = {
    where: {
      ...(viewer
        ? await artObjectReferenceWhere(type, viewer)
        : PUBLIC_FIXED_ART_REFERENCE_WHERE),
      id: { gt: after },
    },
    orderBy: { id: 'asc' } as const,
    take: PAGE_SIZE + 1,
  }
  const named = {
    ...args,
    where: { ...args.where, name: { contains: search } },
    select: { ...cardSelect, name: true } as const,
  }
  const titled = {
    ...args,
    where: { ...args.where, title: { contains: search } },
    select: { ...cardSelect, title: true } as const,
  }
  const rows =
    type === 'character'
      ? await prisma.character.findMany(named)
      : type === 'reward'
        ? await prisma.reward.findMany(named)
        : type === 'bot'
          ? await prisma.bot.findMany(named)
          : type === 'scenario'
            ? await prisma.scenario.findMany(titled)
            : type === 'project'
              ? await prisma.project.findMany(titled)
              : await prisma.dream.findMany({
                  ...titled,
                  where: {
                    ...titled.where,
                    ...(type === 'location'
                      ? { dreamType: 'LOCATION' as const }
                      : {}),
                  },
                })

  const page = rows.slice(0, PAGE_SIZE)
  return {
    items: page.map((row) => {
      const label = 'name' in row ? row.name : row.title
      return {
        id: row.id,
        type,
        label,
        clause: compactArtReferenceClause(label, row.compactArtPrompt),
        isPublic: row.isPublic === true,
        isMature: row.isMature === true,
        // Even a public thumbnail may reveal an otherwise restricted object.
        imageUrl:
          row.isPublic === true && row.isMature === false
            ? (publicImageUrl(row.ArtImage) ??
              publicRowImagePath(row.imagePath))
            : null,
      }
    }),
    nextAfter: rows.length > PAGE_SIZE ? (page.at(-1)?.id ?? null) : null,
  }
}
