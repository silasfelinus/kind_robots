import { readBody } from 'h3'
import { forumBotRoute, refuse } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import {
  copyForumBots,
  forumBotCard,
  forumBotDetails,
} from '@/server/utils/forumBotStore'
import { parseForumBotIds } from '~/utils/forumBots'

/** Copy one or more shared bots onto the asker's own account. */
export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const body = await readBody<{ ids?: unknown } | undefined>(event)
  const ids = parseForumBotIds(body?.ids)
  if (!ids.ok) refuse(400, ids.reason)
  const copies = await copyForumBots(auth, ids.value)
  return { bots: (await forumBotDetails(copies, auth)).map(forumBotCard) }
}, true)
