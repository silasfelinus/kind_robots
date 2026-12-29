// GET /api/creative-profiles/characters — which Characters are on Rainbow
// Butterflies, for the gallery's badge.
import { charactersThere } from '@/server/utils/creativeProfileRoute'
import { forumBotRoute } from '@/server/utils/forumBotRoute'
import { personAsking } from '@/server/utils/forumRooms'

export default forumBotRoute(async (event) =>
  charactersThere(await personAsking(event)),
)
