// GET /api/creative-profiles?partnerKind=&partnerId= — a character's author,
// artist and director profiles, as Serendipity's panel shows them.
import { getQuery } from 'h3'
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import { creativePanel } from '@/server/utils/creativeProfileRoute'
import { forumBotRoute } from '@/server/utils/forumBotRoute'

export default forumBotRoute(async (event) => {
  const auth = await requireChatFriendUser(event)
  return creativePanel(auth, getQuery(event))
})
