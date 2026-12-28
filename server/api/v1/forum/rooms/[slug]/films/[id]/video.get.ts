import { defineEventHandler, getQuery, setHeader } from 'h3'
import { errorHandler } from '@/server/utils/error'
import { refuse, routeId, routeSlug } from '@/server/utils/forumBotRoute'
import {
  readPrivateFilmFile,
  roomFilmFile,
} from '@/server/utils/forumRoomFilms'
import { readableRoom, requireOwnSignIn } from '@/server/utils/forumRooms'
import { sendVideoBytes } from '@/server/utils/storedVideo'
import { filmFileName } from '@/utils/fifteenSeconds'

/** A private film board's film, for its owner only: upright, or ?shape=wide.
 * ?download=1 saves it under its own name. */
export default defineEventHandler(async (event) => {
  try {
    const auth = await requireOwnSignIn(event)
    const room = await readableRoom(auth, routeSlug(event))
    const id = routeId(event)
    const query = getQuery(event)
    const wide = query.shape === 'wide'
    const file = await roomFilmFile(room, id, wide ? 'WIDE' : 'UPRIGHT')
    if (!file) refuse(404, 'That film was not found.')
    if (query.download) {
      setHeader(
        event,
        'Content-Disposition',
        `attachment; filename="${filmFileName(file.title, id, wide)}"`,
      )
    }
    setHeader(event, 'Cache-Control', 'private, no-store')
    setHeader(event, 'X-Robots-Tag', 'noindex')
    return await sendVideoBytes(event, {
      key: `private:${file.id}`,
      fileType: file.fileType,
      read: () => readPrivateFilmFile(id, file.id),
    })
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: handled.message }
  }
})
