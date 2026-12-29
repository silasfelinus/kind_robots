// POST /api/creative-profiles — bring one or several of your characters to
// Rainbow Butterflies. Body: { partners: [{ partnerKind, partnerId }] }.
import { readBody } from 'h3'
import { bringOver } from '@/server/utils/creativeProfileRoute'
import { forumBotRoute } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  return bringOver(auth, await readBody(event))
}, true)
