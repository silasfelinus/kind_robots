import prisma from '@/server/utils/prisma'
import { forumBotRoute, refuse, routeId } from '@/server/utils/forumBotRoute'
import { personAsking, readableRoomSlugs } from '@/server/utils/forumRooms'
import {
  forumBotCard,
  forumBotDetails,
  forumBotRuns,
  forumBotsShownTo,
} from '@/server/utils/forumBotStore'

/** A bot's own page. Its maker also gets its settings and its log. */
export default forumBotRoute(async (event) => {
  const auth = await personAsking(event)
  const row = await prisma.forumBot.findFirst({
    where: { AND: [{ id: routeId(event) }, await forumBotsShownTo(auth)] },
  })
  if (!row) refuse(404, 'That character was not found.')
  const bot = (await forumBotDetails([row], auth))[0]!
  if (!bot.mine) return { bot: forumBotCard(bot), settings: null, runs: [] }
  const runs = await forumBotRuns({
    botIds: [row.id],
    rooms: await readableRoomSlugs(auth),
    take: 40,
  })
  return { bot: forumBotCard(bot), settings: bot, runs }
})
