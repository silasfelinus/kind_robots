import { defineEventHandler, setResponseHeaders } from 'h3'
import { errorHandler } from '@/server/utils/error'
import prisma from '@/server/utils/prisma'
import { readArtImageBytes } from '@/server/utils/artImageBytes'
import {
  portraitArtImageId,
  portraitShownTo,
} from '@/server/utils/forumBotPortraits'
import { refuse, routeId } from '@/server/utils/forumBotRoute'
import { forumBotsShownTo } from '@/server/utils/forumBotStore'
import { personAsking } from '@/server/utils/forumRooms'

/** The portrait of a bot whose picture is private, for whoever may meet it. */
export default defineEventHandler(async (event) => {
  try {
    const auth = await personAsking(event)
    const bot = await prisma.forumBot.findFirst({
      where: { AND: [{ id: routeId(event) }, await forumBotsShownTo(auth)] },
      select: { userId: true, avatarImage: true },
    })
    const image = await prisma.artImage.findUnique({
      where: { id: portraitArtImageId(bot?.avatarImage ?? null) ?? 0 },
      select: {
        id: true,
        userId: true,
        isActive: true,
        isPublic: true,
        isMature: true,
      },
    })
    const bytes =
      bot && image && portraitShownTo(auth, bot, image)
        ? await readArtImageBytes(image.id)
        : null
    if (!bytes) refuse(404, 'That portrait was not found.')
    setResponseHeaders(event, {
      'Content-Type': `image/${bytes.fileType}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, noimageindex',
    })
    return Buffer.from(bytes.base64, 'base64')
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: handled.message }
  }
})
