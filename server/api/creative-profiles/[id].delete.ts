// DELETE /api/creative-profiles/:id — take a profile away from a character.
// What it posted in public stays, under its name.
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import { removeCreativeProfile } from '@/server/utils/creativeProfileRoute'
import { forumBotRoute, routeId } from '@/server/utils/forumBotRoute'

export default forumBotRoute(async (event) => {
  const auth = await requireChatFriendUser(event)
  const id = routeId(event)
  await removeCreativeProfile(auth, id)
  return { id }
})
