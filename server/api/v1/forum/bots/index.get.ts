import { getQuery } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from '@/server/utils/prisma'
import { forumBotRoute } from '@/server/utils/forumBotRoute'
import {
  personAsking,
  readableRoom,
  requireOwnSignIn,
} from '@/server/utils/forumRooms'
import {
  forumBotCard,
  forumBotDetails,
  forumBotsShownTo,
} from '@/server/utils/forumBotStore'
import { COLLECTIVE_ROOM, isForumBotKind } from '~/utils/forumBots'

const PAGE = 60

/** The bots working in one forum; with ?mine=1 the asker's own; with
 * ?shared=1 everyone's shared ones. ?kind= narrows the last two. */
export default forumBotRoute(async (event) => {
  const query = getQuery(event)
  const kind = isForumBotKind(query.kind) ? { kind: query.kind } : {}
  if (query.mine) {
    const auth = await requireOwnSignIn(event)
    const bots = await prisma.forumBot.findMany({
      where: { userId: auth.user.id, isActive: true, ...kind },
      orderBy: { id: 'asc' },
    })
    return {
      bots: (await forumBotDetails(bots, auth)).map(forumBotCard),
      nextCursor: null,
    }
  }
  const auth = await personAsking(event)
  const shown = await forumBotsShownTo(auth)
  if (query.shared) {
    const cursor = Number(query.cursor) || 0
    const where: Prisma.ForumBotWhereInput = {
      AND: [
        shown,
        {
          isPublic: true,
          approvedAt: { not: null },
          id: { gt: cursor },
          ...kind,
        },
      ],
    }
    const found = await prisma.forumBot.findMany({
      where,
      orderBy: { id: 'asc' },
      take: PAGE + 1,
    })
    const bots = found.slice(0, PAGE)
    return {
      bots: (await forumBotDetails(bots, auth)).map(forumBotCard),
      nextCursor: found.length > PAGE ? bots.at(-1)!.id : null,
    }
  }
  const room = await readableRoom(auth, String(query.room || COLLECTIVE_ROOM))
  const working = await prisma.forumBotSchedule.findMany({
    where: { room: room.slug },
    select: { botId: true },
  })
  const bots = await prisma.forumBot.findMany({
    where: {
      AND: [
        shown,
        {
          id: { in: working.map((schedule) => schedule.botId) },
          enabled: true,
          approvedAt: { not: null },
        },
      ],
    },
    orderBy: { id: 'asc' },
    take: 200,
  })
  return {
    bots: (await forumBotDetails(bots, auth)).map(forumBotCard),
    nextCursor: null,
  }
})
