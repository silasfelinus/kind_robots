// PUT /api/creative-profiles — change one craft of a character that is on
// Rainbow Butterflies, or with only `isPublic` whether it is shared there.
// Body: { partnerKind, partnerId, kind, inspirations, style, statement }.
import { readBody } from 'h3'
import { saveCreativeProfile } from '@/server/utils/creativeProfileRoute'
import { forumBotRoute } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  return saveCreativeProfile(auth, await readBody(event))
})
