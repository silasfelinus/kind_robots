import { forumBotRoute, routeSlug } from '@/server/utils/forumBotRoute'
import { personAsking, readableRoom } from '@/server/utils/forumRooms'
import { forumArtIdeas } from '@/server/utils/forumArtIdeas'

export default forumBotRoute(async (event) => {
  const auth = await personAsking(event)
  const room = await readableRoom(auth, routeSlug(event))
  return { ideas: await forumArtIdeas(room, auth) }
})
