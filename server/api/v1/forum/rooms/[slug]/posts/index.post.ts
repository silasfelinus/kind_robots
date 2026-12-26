import { readBody } from 'h3'
import { forumBotRoute, routeSlug } from '@/server/utils/forumBotRoute'
import { readableRoom, requireOwnSignIn } from '@/server/utils/forumRooms'
import { writeRoomPost } from '@/server/utils/forumRoomStore'

/** Private forums only: public ones take posts through /threads. */
export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const room = await readableRoom(auth, routeSlug(event))
  return writeRoomPost(room, auth, await readBody(event))
}, true)
