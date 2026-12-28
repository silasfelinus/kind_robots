import {
  forumBotRoute,
  refuse,
  routeId,
  routeSlug,
} from '@/server/utils/forumBotRoute'
import { stopRoomFilm } from '@/server/utils/forumRoomFilms'
import { readableRoom, requireOwnSignIn } from '@/server/utils/forumRooms'

/** Stop the film that is being made in a private film board. A finished one
 * goes with its post. */
export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const room = await readableRoom(auth, routeSlug(event))
  const id = routeId(event)
  if (!(await stopRoomFilm(room, id))) {
    refuse(409, 'That film is no longer being made.')
  }
  return { id }
})
