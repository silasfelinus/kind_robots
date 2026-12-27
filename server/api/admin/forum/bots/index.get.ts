import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { forumBotRoute } from '@/server/utils/forumBotRoute'
import { isOwnSignIn, publicForumRooms } from '@/server/utils/forumRooms'
import { forumBotDetails, forumBotRuns } from '@/server/utils/forumBotStore'
import { forumRoomViews } from '@/server/utils/forumRoomStore'
import { resolveRainbowAvatar } from '@/server/utils/rainbowDirectory'
import {
  forumBotKillSwitch,
  forumBotModel,
  forumBotsPaused,
} from '@/server/utils/forumBotRunner'

/** Every shared bot and the admin's own, for Serendipity's Forum bots tab.
 * Someone else's private bot is theirs alone and works nowhere others see.
 * Private forums stay out the same way: only the admin's own show, and the
 * log covers the public forums. */
export default forumBotRoute(async (event) => {
  const auth = await requireAdminApiUser(event)
  const rows = await prisma.forumBot.findMany({
    where: {
      isActive: true,
      OR: [{ isPublic: true }, { userId: auth.user.id }],
    },
    orderBy: { id: 'desc' },
    take: 500,
  })
  const rooms = await publicForumRooms()
  const now = new Date()
  return {
    // Kind Robots' own page sends the admin's cookie with every picture, so a
    // private portrait opens at its plain address there.
    bots: (await forumBotDetails(rows, isOwnSignIn(auth) ? auth : null)).map(
      (bot) => ({ ...bot, imageUrl: resolveRainbowAvatar(bot) }),
    ),
    rooms: await forumRoomViews(rooms),
    runs: await forumBotRuns({
      botIds: rows.map((row) => row.id),
      rooms: rooms.map((room) => room.slug),
      take: 60,
    }),
    paused: await forumBotsPaused(),
    killSwitch: forumBotKillSwitch(),
    model: forumBotModel(now),
  }
})
