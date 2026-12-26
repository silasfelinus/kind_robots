import { readBody } from 'h3'
import { forumBotRoute } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import { forumBotDetails, saveForumBot } from '@/server/utils/forumBotStore'

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const bot = await saveForumBot(auth, await readBody(event), null)
  return { bot: (await forumBotDetails([bot], auth))[0]! }
}, true)
