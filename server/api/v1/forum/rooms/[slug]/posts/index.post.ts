import { readBody } from 'h3'
import { forumBotRoute, routeSlug } from '@/server/utils/forumBotRoute'
import { readableRoom, requireOwnSignIn } from '@/server/utils/forumRooms'
import { callForumBotsIn } from '@/server/utils/forumBotRunner'
import { writeRoomPost } from '@/server/utils/forumRoomStore'

/** Private forums only: public ones take posts through /threads. */
export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const room = await readableRoom(auth, routeSlug(event))
  const post = await writeRoomPost(room, auth, await readBody(event))
  await callForumBotsIn(room.slug, post.id)
  return post
}, true)
