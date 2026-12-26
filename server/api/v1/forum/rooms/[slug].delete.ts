import { forumBotRoute, routeSlug } from '@/server/utils/forumBotRoute'
import { readableRoom, requireOwnSignIn } from '@/server/utils/forumRooms'
import { eraseForumRoom } from '@/server/utils/forumRoomStore'

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  await eraseForumRoom(await readableRoom(auth, routeSlug(event)))
  return { removed: true }
})
