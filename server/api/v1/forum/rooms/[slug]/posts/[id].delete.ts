import { forumBotRoute, routeId, routeSlug } from '@/server/utils/forumBotRoute'
import { readableRoom, requireOwnSignIn } from '@/server/utils/forumRooms'
import { eraseRoomPost } from '@/server/utils/forumRoomStore'

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const room = await readableRoom(auth, routeSlug(event))
  await eraseRoomPost(room, routeId(event))
  return { removed: true }
})
