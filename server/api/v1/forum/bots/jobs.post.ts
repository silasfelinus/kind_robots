import { readBody } from 'h3'
import { forumBotRoute, refuse } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import { giveForumBotsJob, restForumBots } from '@/server/utils/forumBotStore'
import {
  FORUM_BOT_KINDS,
  forumBotActions,
  parseForumBotIds,
  parseForumBotJob,
} from '~/utils/forumBots'

/** Give several of one's own bots the same job, or with `job: null` take
 * their jobs away. */
export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const body = await readBody<
    { ids?: unknown; job?: { action?: unknown } | null } | undefined
  >(event)
  const ids = parseForumBotIds(body?.ids)
  if (!ids.ok) refuse(400, ids.reason)
  if (body?.job === null) return restForumBots(auth, ids.value)
  const kind = Object.keys(FORUM_BOT_KINDS).find((key) =>
    forumBotActions(key).some((action) => action === body?.job?.action),
  )
  const job = parseForumBotJob(body?.job, kind ?? '')
  if (!job.ok) refuse(400, job.reason)
  return giveForumBotsJob(auth, ids.value, job.value)
})
