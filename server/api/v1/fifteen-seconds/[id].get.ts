import { defineEventHandler, setHeader } from 'h3'
import { errorHandler } from '@/server/utils/error'
import { publicFilmDto, viewableFilm } from '@/server/utils/fifteenSecondsFilms'

export default defineEventHandler(async (event) => {
  try {
    const film = await viewableFilm(event)
    setHeader(
      event,
      'Cache-Control',
      film.isPublic ? 'public, max-age=60' : 'private, no-store',
    )
    return { success: true, data: publicFilmDto(film), statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
