import prisma from './prisma'
import type {
  ArtRandomObjectType,
  FixedArtReferencePage,
} from '~/utils/artRandomOptions'
import { compactArtReferenceClause } from '~/utils/compactArtPrompt'

export const PUBLIC_FIXED_ART_REFERENCE_WHERE = {
  isActive: true,
  isPublic: true,
  isMature: false,
} as const

const PAGE_SIZE = 24
const cardSelect = {
  id: true,
  compactArtPrompt: true,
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
): Promise<FixedArtReferencePage> {
  const args = {
    where: {
      ...PUBLIC_FIXED_ART_REFERENCE_WHERE,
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
              : await prisma.dream.findMany(titled)

  const page = rows.slice(0, PAGE_SIZE)
  return {
    items: page.map((row) => {
      const label = 'name' in row ? row.name : row.title
      return {
        id: row.id,
        type,
        label,
        clause: compactArtReferenceClause(label, row.compactArtPrompt),
        imageUrl: publicImageUrl(row.ArtImage),
      }
    }),
    nextAfter: rows.length > PAGE_SIZE ? (page.at(-1)?.id ?? null) : null,
  }
}
