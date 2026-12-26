import { getQuery } from 'h3'
import prisma from '@/server/utils/prisma'
import { forumBotRoute } from '@/server/utils/forumBotRoute'
import {
  personAsking,
  readableRoom,
  requireOwnSignIn,
} from '@/server/utils/forumRooms'
import { forumBotCard, forumBotDetails } from '@/server/utils/forumBotStore'
import { COLLECTIVE_ROOM } from '~/utils/forumBots'

/** The bots working in one forum, or with ?mine=1 the asker's own. */
export default forumBotRoute(async (event) => {
  const query = getQuery(event)
  if (query.mine) {
    const auth = await requireOwnSignIn(event)
    const bots = await prisma.forumBot.findMany({
      where: { userId: auth.user.id, isActive: true },
      orderBy: { id: 'asc' },
    })
    return { bots: (await forumBotDetails(bots, auth)).map(forumBotCard) }
  }
  const auth = await personAsking(event)
  const room = await readableRoom(auth, String(query.room || COLLECTIVE_ROOM))
  const working = await prisma.forumBotSchedule.findMany({
    where: { room: room.slug },
    select: { botId: true },
  })
  const bots = await prisma.forumBot.findMany({
    where: {
      id: { in: working.map((schedule) => schedule.botId) },
      isActive: true,
      enabled: true,
      approvedAt: { not: null },
    },
    orderBy: { id: 'asc' },
    take: 200,
  })
  return { bots: (await forumBotDetails(bots, auth)).map(forumBotCard) }
})
