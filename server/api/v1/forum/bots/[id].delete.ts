import { forumBotRoute, routeId } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import { ownForumBot, removeForumBot } from '@/server/utils/forumBotStore'

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  await removeForumBot(await ownForumBot(auth, routeId(event)))
  return { removed: true }
})
