import { getQuery } from 'h3'
import {
  characterCatalogCards,
  characterCatalogSelect,
} from '@/server/utils/characterCatalog'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { forumBotRoute, refuse } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import prisma from '@/server/utils/prisma'

const PAGE = 24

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
    select: characterCatalogSelect,
  })
  const page = results.slice(0, PAGE)
  return {
    items: await characterCatalogCards(page, user.id, hideMature),
    nextCursor: results.length > PAGE ? String(page[PAGE - 1]!.id) : null,
  }
})
