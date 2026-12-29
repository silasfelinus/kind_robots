import { getQuery } from 'h3'
import prisma from '@/server/utils/prisma'
import { forumBotRoute, refuse } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn, readableRoomSlugs } from '@/server/utils/forumRooms'
import { visibleRooms } from '@/server/utils/forumBotStore'
import { forumBotPortraitUrls } from '@/server/utils/forumBotPortraits'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { ownForumRunPage, ownRunCursor } from '~/utils/ownForumBotRuns'

const sourceSelect = {
  id: true,
  userId: true,
  isActive: true,
  isPublic: true,
  isMature: true,
} as const

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const query = getQuery(event)
  const cursor = ownRunCursor(query.cursor)
  if (query.cursor !== undefined && cursor === null)
    refuse(400, 'Invalid run cursor.')
  const [slugs, rooms] = await Promise.all([
    readableRoomSlugs(auth),
    visibleRooms(auth),
  ])
  return ownForumRunPage(
    {
      userId: auth.user.id,
      includeMature: viewerShowsMature(auth.user),
      rooms: new Map(
        slugs.map((slug) => [slug, rooms.get(slug)?.label ?? slug]),
      ),
      cursor,
    },
    {
      bots: (userId) =>
        prisma.forumBot.findMany({
          where: { userId, isActive: true },
          select: {
            id: true,
            userId: true,
            name: true,
            kind: true,
            avatarImage: true,
            isMature: true,
            chatBotId: true,
            characterId: true,
          },
        }),
      sources: async (owned) => {
        const botIds = owned.flatMap((bot) => bot.chatBotId ?? [])
        const characterIds = owned.flatMap((bot) => bot.characterId ?? [])
        const [bots, characters] = await Promise.all([
          botIds.length
            ? prisma.bot.findMany({
                where: { id: { in: botIds } },
                select: sourceSelect,
              })
            : [],
          characterIds.length
            ? prisma.character.findMany({
                where: { id: { in: characterIds } },
                select: sourceSelect,
              })
            : [],
        ])
        return { bots, characters }
      },
      runs: (ids, rooms, cursor, take) =>
        prisma.forumBotRun.findMany({
          where: {
            botId: { in: ids },
            room: { in: rooms },
            ...(cursor === null ? {} : { id: { lt: cursor } }),
          },
          select: {
            id: true,
            botId: true,
            room: true,
            action: true,
            outcome: true,
            trigger: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: { id: 'desc' },
          take,
        }),
      portraits: forumBotPortraitUrls,
    },
  )
})
