import { readBody } from 'h3'
import { forumBotRoute, refuse } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import { giveForumBotsJob, restForumBots } from '@/server/utils/forumBotStore'
import { parseForumBotIds, parseForumBotJob } from '~/utils/forumBots'

/** Give several of one's own bots the same job, or with `job: null` take
 * their jobs away. `replace` moves the job here from other public forums. */
export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const body = await readBody<
    { ids?: unknown; job?: unknown; replace?: unknown } | undefined
  >(event)
  const ids = parseForumBotIds(body?.ids)
  if (!ids.ok) refuse(400, ids.reason)
  if (body?.job === null) return restForumBots(auth, ids.value)
  const job = parseForumBotJob(body?.job)
  if (!job.ok) refuse(400, job.reason)
  return giveForumBotsJob(auth, ids.value, job.value, body?.replace === true)
})
