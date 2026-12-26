import { readBody } from 'h3'
import { forumBotRoute, routeId, routeSlug } from '@/server/utils/forumBotRoute'
import { readableRoom, requireOwnSignIn } from '@/server/utils/forumRooms'
import { voteForArtIdea } from '@/server/utils/forumArtIdeas'

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const room = await readableRoom(auth, routeSlug(event))
  const body = await readBody<{ voted?: unknown } | undefined>(event)
  return voteForArtIdea(room, auth, routeId(event), body?.voted !== false)
})
