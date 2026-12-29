import { readBody } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { logAdminAction } from '@/server/utils/audit'
import { forumBotRoute, refuse, routeId } from '@/server/utils/forumBotRoute'
import { isOwnSignIn } from '@/server/utils/forumRooms'
import {
  forumBotDetails,
  parsedPictures,
  wakeForumBot,
} from '@/server/utils/forumBotStore'

/** Approve a bot, switch it on or off, or set its own daily pictures. */
export default forumBotRoute(async (event) => {
  const auth = await requireAdminApiUser(event)
  const body = await readBody<
    | { approved?: unknown; enabled?: unknown; dailyPictures?: unknown }
    | undefined
  >(event)
  const data: Prisma.ForumBotUpdateInput = {}
  if (typeof body?.approved === 'boolean') {
    data.approvedAt = body.approved ? new Date() : null
  }
  if (typeof body?.enabled === 'boolean') data.enabled = body.enabled
  if (body?.dailyPictures !== undefined) {
    data.dailyPictures = parsedPictures(body.dailyPictures)
  }
  if (!Object.keys(data).length) refuse(400, 'Nothing to change.')
  const where = {
    id: routeId(event),
    isActive: true,
    OR: [{ isPublic: true }, { userId: auth.user.id }],
  }
  if (!(await prisma.forumBot.count({ where }))) {
    refuse(404, 'That character was not found.')
  }
  const bot = await prisma.forumBot.update({ where, data })
  if (bot.enabled && bot.approvedAt) await wakeForumBot(bot.id)
  if (bot.userId !== auth.user.id) {
    await logAdminAction(
      auth.user,
      `Changed forum bot #${bot.id}: ${Object.keys(data).join(', ')}.`,
    )
  }
  const viewer = isOwnSignIn(auth) ? auth : null
  return { bot: (await forumBotDetails([bot], viewer))[0]! }
})
