import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { viewableFilm } from '@/server/utils/fifteenSecondsFilms'
import { sendStoredVideo } from '@/server/utils/storedVideo'
import { filmFileName } from '@/utils/fifteenSeconds'

// The finished film itself: upright, or ?shape=wide. ?download=1 saves it
// under its own name, ready to post by hand.
export default defineEventHandler(async (event) => {
  try {
    const film = await viewableFilm(event)
    const query = getQuery(event)
    const wide = query.shape === 'wide'
    const id = wide ? film.wideArtImageId : film.uprightArtImageId
    const image = id
      ? await prisma.artImage.findUnique({
          where: { id },
          select: { id: true, fileType: true, updatedAt: true },
        })
      : null
    if (!image) {
      throw createError({ statusCode: 404, message: 'Film not found.' })
    }
    if (query.download) {
      setHeader(
        event,
        'Content-Disposition',
        `attachment; filename="${filmFileName(film.title, film.id, wide)}"`,
      )
    }
    setHeader(event, 'Cross-Origin-Resource-Policy', 'cross-origin')
    return await sendStoredVideo(event, { ...image, imagePath: null })
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
