import { defineEventHandler, setResponseHeaders } from 'h3'
import { errorHandler } from '@/server/utils/error'
import prisma from '@/server/utils/prisma'
import { refuse, routeId, routeSlug } from '@/server/utils/forumBotRoute'
import { readableRoom, requireOwnSignIn } from '@/server/utils/forumRooms'

/** The bytes of a private forum's picture, for its owner only. */
export default defineEventHandler(async (event) => {
  try {
    const auth = await requireOwnSignIn(event)
    const room = await readableRoom(auth, routeSlug(event))
    const picture = room.isPrivate
      ? await prisma.forumRoomPicture.findFirst({
          where: { id: routeId(event), roomId: room.id ?? 0 },
        })
      : null
    if (!picture) refuse(404, 'That picture was not found.')
    setResponseHeaders(event, {
      'Content-Type': picture.mimeType,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, noimageindex',
    })
    return Buffer.from(picture.data)
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: handled.message }
  }
})
