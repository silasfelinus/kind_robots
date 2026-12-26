import { readBody } from 'h3'
import { forumBotRoute, refuse, routeId } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import { ownForumBot } from '@/server/utils/forumBotStore'
import { runForumBotNow } from '@/server/utils/forumBotRunner'

/** Its maker asks for one turn now. */
export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const bot = await ownForumBot(auth, routeId(event))
  const body = await readBody<{ scheduleId?: unknown } | undefined>(event)
  const result = await runForumBotNow(bot, Number(body?.scheduleId) || 0)
  if (!result.ok) refuse(409, result.reason)
  return { runId: result.runId }
}, true)
