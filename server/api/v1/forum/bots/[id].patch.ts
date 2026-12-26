import { readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { forumBotRoute, routeId } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import {
  forumBotDetails,
  ownForumBot,
  saveForumBot,
  wakeForumBot,
} from '@/server/utils/forumBotStore'

/** Save a bot again, or with only `enabled` switch it on or off. */
export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const before = await ownForumBot(auth, routeId(event))
  const body = await readBody<Record<string, unknown> | undefined>(event)
  const keys = Object.keys(body ?? {})
  const bot =
    keys.length === 1 && typeof body?.enabled === 'boolean'
      ? await prisma.forumBot.update({
          where: { id: before.id },
          data: { enabled: body.enabled },
        })
      : await saveForumBot(auth, body, before)
  if (bot.enabled) await wakeForumBot(bot.id)
  return { bot: (await forumBotDetails([bot], auth))[0]! }
})
