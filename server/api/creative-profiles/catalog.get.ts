import { getQuery } from 'h3'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { forumBotRoute, refuse } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import prisma from '@/server/utils/prisma'

const PAGE = 24

const STATIC_PORTRAIT =
  /^\/(?:images\/(?:avatars|characters|dreams)|avatars|game-of-captains\/(?:redshirts|portraits|antagonists)|comet-city-academy\/identities|emperor-of-dust\/cast|monstress-convention\/portraits|crystal-street\/(?:villains|companions|avatars)|shifting-lands\/portraits|ecotone\/companions|zuzu-gamebook\/scenes|rainbow-princess-art\/comms|rainbow-princess-portraits|zuzu-showdown-portraits)\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|png|jpe?g)$/i
const PUBLIC_ART_API =
  /^\/api\/(?:art\/images\/[1-9]\d{0,9}\/file|deepheart\/art\/[1-9]\d{0,9})$/

function publicPortrait(value: string | null | undefined): string {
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
      if (PUBLIC_ART_API.test(url.pathname)) {
        if (!url.search || /^\?v=[a-z0-9:%._-]{1,100}$/i.test(url.search))
          return url.href
      }
    }
    if (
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

export default forumBotRoute(async (event) => {
  const { user } = await requireOwnSignIn(event)
  const query = getQuery(event)
  const cursor = query.cursor
  if (
    cursor !== undefined &&
    (typeof cursor !== 'string' ||
      !/^[1-9][0-9]{0,9}$/.test(cursor) ||
      Number(cursor) > 2147483647)
  ) {
    refuse(400, 'Invalid character page.')
  }
  if (
    query.q !== undefined &&
    (typeof query.q !== 'string' || query.q.length > 80)
  ) {
    refuse(400, 'Search must be 80 characters or less.')
  }
  const q = typeof query.q === 'string' ? query.q.trim() : ''
  const hideMature = !viewerShowsMature(user)
  const results = await prisma.character.findMany({
    where: {
      userId: user.id,
      isActive: true,
      ...(hideMature ? { isMature: false } : {}),
      ...(cursor === undefined ? {} : { id: { lt: Number(cursor) } }),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { species: { contains: q } },
              { role: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { id: 'desc' },
    take: PAGE + 1,
    select: {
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
          isPublic: true,
          isActive: true,
          isMature: true,
          imagePath: true,
          thumbnailPath: true,
        },
      },
      isPublic: true,
      isMature: true,
    },
  })
  const page = results.slice(0, PAGE)
  const ids = page.map((row) => row.id)
  const linked = ids.length
    ? await prisma.forumBot.findMany({
        where: { userId: user.id, characterId: { in: ids } },
        select: { id: true, characterId: true },
        orderBy: { id: 'desc' },
      })
    : []
  const bots = new Map(linked.reverse().map((row) => [row.characterId, row.id]))
  return {
    items: page.map(({ ArtImage, backstory, imagePath, icon, ...row }) => ({
      ...row,
      // Public portraits may be displayed directly. Never send private media
      // paths across origins; the local card can still show its icon and info.
      icon: icon && icon.length <= 12 ? icon : null,
      imagePath:
        row.isPublic && !row.isMature
          ? ArtImage
            ? ArtImage.isPublic === true &&
              ArtImage.isActive !== false &&
              ArtImage.isMature === false
              ? publicPortrait(ArtImage.thumbnailPath) ||
                publicPortrait(ArtImage.imagePath) ||
                publicPortrait(imagePath) ||
                `https://kindrobots.org/api/art/images/${ArtImage.id}/file`
              : null
            : publicPortrait(imagePath) || null
          : null,
      bio: backstory?.trim().slice(0, 320) || null,
      botId: bots.get(row.id) ?? null,
    })),
    nextCursor: results.length > PAGE ? String(page[PAGE - 1]!.id) : null,
  }
})
