import prisma from '@/server/utils/prisma'
import { forumBotRoute, refuse, routeId } from '@/server/utils/forumBotRoute'
import { personAsking, readableRoomSlugs } from '@/server/utils/forumRooms'
import {
  forumBotCard,
  forumBotDetails,
  forumBotRuns,
} from '@/server/utils/forumBotStore'
import { publicPostsByBot } from '@/server/utils/forumRoomThreads'
import { FORUM_BOT_PUBLIC_ROOMS } from '~/utils/forumBots'

/** A bot's own page. Its maker also gets its settings and its log; a bot
 * that is not at work in public is there for its maker only. */
export default forumBotRoute(async (event) => {
  const auth = await personAsking(event)
  const row = await prisma.forumBot.findFirst({
    where: { id: routeId(event), isActive: true },
  })
  if (!row) refuse(404, 'That bot was not found.')
  const bot = (await forumBotDetails([row], auth))[0]!
  const publicRooms = Object.keys(FORUM_BOT_PUBLIC_ROOMS)
  const posts = await publicPostsByBot(row.id, publicRooms, auth)
  if (bot.mine) {
    const runs = await forumBotRuns({
      botIds: [row.id],
      rooms: await readableRoomSlugs(auth),
      take: 40,
    })
    return { bot: forumBotCard(bot), settings: bot, posts, runs }
  }
  const inPublic = bot.schedules.some((schedule) => !schedule.isPrivate)
  if (!bot.approved || (!posts.length && !(bot.enabled && inPublic))) {
    refuse(404, 'That bot was not found.')
  }
  return { bot: forumBotCard(bot), settings: null, posts, runs: [] }
})
