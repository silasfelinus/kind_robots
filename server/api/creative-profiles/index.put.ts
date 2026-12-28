// PUT /api/creative-profiles — give a character a profile or change one. Body:
// { partnerKind, partnerId, kind, inspirations, style, statement, isPublic }.
import { readBody } from 'h3'
import { requireChatFriendUser } from '@/server/utils/chatFriendService'
import { saveCreativeProfile } from '@/server/utils/creativeProfileRoute'
import { forumBotRoute } from '@/server/utils/forumBotRoute'

export default forumBotRoute(async (event) => {
  const auth = await requireChatFriendUser(event)
  return saveCreativeProfile(auth, await readBody(event))
})
