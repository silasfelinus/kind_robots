// /server/utils/characterCatalog.ts
//
// A person's own characters as Rainbow Butterflies shows them before they are
// brought over: one card each, with only a picture its owner may be shown.
import type { Prisma } from '~/prisma/generated/prisma/client'
import { characterPortraitArtId } from './characterCatalogPortrait'
import prisma from './prisma'

const STATIC_PORTRAIT =
  /^\/(?:images\/(?:avatars|characters|dreams|ruler-hooked|arcade\/save-the-plumber\/(?:cast|bosses))|avatars|game-of-captains\/(?:redshirts|portraits|antagonists)|comet-city-academy\/identities|emperor-of-dust\/cast|monstress-convention\/portraits|crystal-street\/(?:villains|companions|avatars)|shifting-lands\/portraits|ecotone\/(?:companions|styles\/krea2\/reviewed\/companions)|zuzu-gamebook\/scenes|rainbow-princess-art\/comms|rainbow-princess-portraits|zuzu-showdown-portraits)\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|png|jpe?g)$/i
const PUBLIC_ART_API =
  /^\/api\/(?:art\/images\/[1-9]\d{0,9}\/file|deepheart\/art\/[1-9]\d{0,9})$/

function publicPortrait(
  value: string | null | undefined,
  staticOnly = false,
): string {
  const path = value?.trim()
  if (!path || path.startsWith('//') || /[\\%\s]/.test(path.split('?')[0]!))
    return ''
  try {
    const url = new URL(path, 'https://kindrobots.org')
    if (
      url.protocol !== 'https:' ||
      url.port ||
      url.username ||
      url.password ||
      url.hash
    )
      return ''
    if (url.hostname === 'kindrobots.org') {
      if (STATIC_PORTRAIT.test(url.pathname) && !url.search) return url.href
      if (!staticOnly && PUBLIC_ART_API.test(url.pathname)) {
        if (!url.search || /^\?v=[a-z0-9:%._-]{1,100}$/i.test(url.search))
          return url.href
      }
    }
    if (
      !staticOnly &&
      url.hostname === 'media.acrocatranch.com' &&
      !url.search &&
      /^\/images\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|png|jpe?g)$/i.test(
        url.pathname,
      )
    )
      return url.href
  } catch {
    return ''
  }
  return ''
}

export const characterCatalogSelect = {
  id: true,
  name: true,
  species: true,
  role: true,
  title: true,
  backstory: true,
  icon: true,
  imagePath: true,
  ArtImage: {
    select: {
      id: true,
      userId: true,
      isPublic: true,
      isActive: true,
      isMature: true,
      imagePath: true,
      thumbnailPath: true,
    },
  },
  isPublic: true,
  isMature: true,
} satisfies Prisma.CharacterSelect

type CatalogRow = Prisma.CharacterGetPayload<{
  select: typeof characterCatalogSelect
}>

export type CharacterCatalogCard = Pick<
  CatalogRow,
  | 'id'
  | 'name'
  | 'species'
  | 'role'
  | 'title'
  | 'icon'
  | 'imagePath'
  | 'isPublic'
  | 'isMature'
> & { bio: string | null; hasOwnedPortrait: boolean; botId: number | null }

/** The cards of characters that all belong to this person. */
export async function characterCatalogCards(
  page: readonly CatalogRow[],
  userId: number,
  hideMature: boolean,
): Promise<CharacterCatalogCard[]> {
  const ids = page.map((row) => row.id)
  const legacyIds = page.flatMap((row) =>
    row.ArtImage ? [] : (characterPortraitArtId(row.imagePath) ?? []),
  )
  const [linked, legacyArt] = await Promise.all([
    ids.length
      ? await prisma.forumBot.findMany({
          where: { userId, isActive: true, characterId: { in: ids } },
          select: { id: true, characterId: true },
          orderBy: { id: 'desc' },
        })
      : [],
    legacyIds.length
      ? prisma.artImage.findMany({
          where: { id: { in: legacyIds }, userId },
          select: {
            id: true,
            userId: true,
            isPublic: true,
            isActive: true,
            isMature: true,
            imagePath: true,
            thumbnailPath: true,
          },
        })
      : [],
  ])
  const legacy = new Map(legacyArt.map((art) => [art.id, art]))
  const bots = new Map(linked.reverse().map((row) => [row.characterId, row.id]))
  return page.map((row) => {
    const { ArtImage, backstory, imagePath, icon } = row
    const legacyId = characterPortraitArtId(imagePath)
    const art = ArtImage ?? legacy.get(legacyId ?? 0)
    const hasOwnedPortrait =
      art?.userId === userId &&
      art.isActive === true &&
      (!hideMature || art.isMature === false)
    return {
      id: row.id,
      name: row.name,
      species: row.species,
      role: row.role,
      title: row.title,
      isPublic: row.isPublic,
      isMature: row.isMature,
      icon: icon && icon.length <= 12 ? icon : null,
      hasOwnedPortrait,
      imagePath:
        row.isPublic && !row.isMature
          ? art
            ? hasOwnedPortrait && art.isPublic && !art.isMature
              ? publicPortrait(art.thumbnailPath) ||
                publicPortrait(art.imagePath) ||
                `https://kindrobots.org/api/art/images/${art.id}/file`
              : null
            : legacyId === null
              ? publicPortrait(imagePath, true) || null
              : null
          : null,
      bio: backstory?.trim().slice(0, 320) || null,
      botId: bots.get(row.id) ?? null,
    }
  })
}
