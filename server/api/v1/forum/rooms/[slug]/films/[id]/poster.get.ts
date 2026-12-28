import { defineEventHandler, setResponseHeaders } from 'h3'
import { errorHandler } from '@/server/utils/error'
import { refuse, routeId, routeSlug } from '@/server/utils/forumBotRoute'
import {
  readPrivateFilmFile,
  roomFilmFile,
} from '@/server/utils/forumRoomFilms'
import { readableRoom, requireOwnSignIn } from '@/server/utils/forumRooms'

/** The still a private film board's film shows before it plays. */
export default defineEventHandler(async (event) => {
  try {
    const auth = await requireOwnSignIn(event)
    const room = await readableRoom(auth, routeSlug(event))
    const id = routeId(event)
    const file = await roomFilmFile(room, id, 'POSTER')
    const poster = file ? await readPrivateFilmFile(id, file.id) : null
    if (!poster) refuse(404, 'That poster was not found.')
    setResponseHeaders(event, {
      'Content-Type': 'image/webp',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, noimageindex',
    })
    return Buffer.from(poster.base64, 'base64')
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: handled.message }
  }
})
