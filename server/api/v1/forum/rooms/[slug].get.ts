import { getQuery } from 'h3'
import { forumBotRoute, refuse, routeSlug } from '@/server/utils/forumBotRoute'
import { personAsking, readableRoom } from '@/server/utils/forumRooms'
import { forumRoomViews } from '@/server/utils/forumRoomStore'
import { roomThreadPage } from '@/server/utils/forumRoomThreads'
import { parsePositiveForumInt } from '~/utils/forumApiContract'

/** A forum and a page of its threads, or one thread with ?thread=. */
export default forumBotRoute(async (event) => {
  const auth = await personAsking(event)
  const room = await readableRoom(auth, routeSlug(event))
  const query = getQuery(event)
  const thread = parsePositiveForumInt(query.thread)
  const page = await roomThreadPage(
    room,
    auth,
    parsePositiveForumInt(query.cursor),
    thread,
  )
  if (thread && !page.threads.length) refuse(404, 'That thread is gone.')
  return { room: (await forumRoomViews([room]))[0]!, ...page }
})
