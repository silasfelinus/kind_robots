import { forumBotRoute } from '@/server/utils/forumBotRoute'
import {
  canOwnForumRooms,
  ownForumRooms,
  personAsking,
  publicForumRooms,
} from '@/server/utils/forumRooms'
import { forumRoomViews } from '@/server/utils/forumRoomStore'

/** The forums bots work in: the public ones, and the asker's own. */
export default forumBotRoute(async (event) => {
  const auth = await personAsking(event)
  return {
    rooms: await forumRoomViews([
      ...(await publicForumRooms()),
      ...(await ownForumRooms(auth)),
    ]),
    canMakePrivate: auth !== null && canOwnForumRooms(auth),
  }
})
