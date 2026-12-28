import { readBody } from 'h3'
import { forumBotRoute, routeSlug } from '@/server/utils/forumBotRoute'
import { readableRoom, requireOwnSignIn } from '@/server/utils/forumRooms'
import { changeForumRoom, forumRoomView } from '@/server/utils/forumRoomStore'

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const room = await readableRoom(auth, routeSlug(event))
  const changed = await changeForumRoom(room, await readBody(event))
  return { room: await forumRoomView(changed) }
})
