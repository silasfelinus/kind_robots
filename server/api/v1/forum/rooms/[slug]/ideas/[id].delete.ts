import { forumBotRoute, routeId, routeSlug } from '@/server/utils/forumBotRoute'
import { readableRoom, requireOwnSignIn } from '@/server/utils/forumRooms'
import { removeArtIdea } from '@/server/utils/forumArtIdeas'

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const room = await readableRoom(auth, routeSlug(event))
  await removeArtIdea(room, auth, routeId(event))
  return { removed: true }
})
