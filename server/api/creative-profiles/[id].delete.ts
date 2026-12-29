// DELETE /api/creative-profiles/:id — take a character away from Rainbow
// Butterflies. What it posted in public stays, under its name.
import { removeCreativeProfile } from '@/server/utils/creativeProfileRoute'
import { forumBotRoute, routeId } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const id = routeId(event)
  await removeCreativeProfile(auth, id)
  return { id }
})
