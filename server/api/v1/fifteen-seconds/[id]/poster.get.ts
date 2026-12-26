import { createError, defineEventHandler, setHeader } from 'h3'
import { errorHandler } from '@/server/utils/error'
import { readArtImageBytes } from '@/server/utils/artImageBytes'
import { viewableFilm } from '@/server/utils/fifteenSecondsFilms'

export default defineEventHandler(async (event) => {
  try {
    const film = await viewableFilm(event)
    const poster = await readArtImageBytes(film.posterArtImageId)
    if (!poster) {
      throw createError({ statusCode: 404, message: 'Poster not found.' })
    }
    setHeader(event, 'Content-Type', 'image/webp')
    setHeader(
      event,
      'Cache-Control',
      film.isPublic ? 'public, max-age=86400' : 'private, no-store',
    )
    setHeader(event, 'Cross-Origin-Resource-Policy', 'cross-origin')
    return Buffer.from(poster.base64, 'base64')
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
