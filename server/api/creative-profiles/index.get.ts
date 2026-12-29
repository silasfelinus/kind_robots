// GET /api/creative-profiles?partnerKind=&partnerId= — what a character makes
// and who it is on Rainbow Butterflies.
import { getQuery } from 'h3'
import { creativePanel, whoAsks } from '@/server/utils/creativeProfileRoute'
import { forumBotRoute } from '@/server/utils/forumBotRoute'

export default forumBotRoute(async (event) => {
  const query = getQuery(event)
  return creativePanel(await whoAsks(event, query), query)
})
