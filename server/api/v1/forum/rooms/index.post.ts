import { readBody } from 'h3'
import { forumBotRoute } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import { createForumRoom, forumRoomViews } from '@/server/utils/forumRoomStore'

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const room = await createForumRoom(auth, await readBody(event))
  return { room: (await forumRoomViews([room]))[0]! }
}, true)
