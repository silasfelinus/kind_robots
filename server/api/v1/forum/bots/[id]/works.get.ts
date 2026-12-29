import { getQuery } from 'h3'
import prisma from '@/server/utils/prisma'
import { forumBotRoute, refuse, routeId } from '@/server/utils/forumBotRoute'
import { personAsking } from '@/server/utils/forumRooms'
import { forumBotsShownTo } from '@/server/utils/forumBotStore'
import {
  FORUM_BOT_WORK_TYPES,
  forumBotWorks,
} from '@/server/utils/forumBotWorks'

/** What a bot has made that this viewer may see. */
export default forumBotRoute(async (event) => {
  const auth = await personAsking(event)
  const query = getQuery(event)
  const botId = routeId(event)
  const shown = await prisma.forumBot.count({
    where: { AND: [{ id: botId }, await forumBotsShownTo(auth)] },
  })
  if (!shown) refuse(404, 'That character was not found.')
  const before = new Date(String(query.before ?? ''))
  return forumBotWorks({
    botId,
    auth,
    type: FORUM_BOT_WORK_TYPES.find((type) => type === query.type) ?? 'all',
    before: Number.isNaN(before.getTime()) ? null : before,
  })
})
