import { defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  PUBLIC_FILM,
  filmsNow,
  publicFilmDto,
} from '@/server/utils/fifteenSecondsFilms'
import { FIFTEEN_SECONDS_LINE } from '@/utils/fifteenSeconds'

// The finished films of "We Gave AI 15 Seconds", newest first, and the one
// being made. Public.
export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event)
    const limit = Math.min(Math.max(Number(query.limit) || 24, 1), 60)
    const before = Number(query.before)
    const films = await prisma.fifteenSecondsFilm.findMany({
      where: {
        ...PUBLIC_FILM,
        ...(Number.isInteger(before) && before > 0
          ? { id: { lt: before } }
          : {}),
      },
      orderBy: { id: 'desc' },
      take: limit + 1,
    })
    setHeader(event, 'Cache-Control', 'public, max-age=60')
    return {
      success: true,
      data: {
        line: FIFTEEN_SECONDS_LINE,
        films: films.slice(0, limit).map(publicFilmDto),
        now: await filmsNow(),
        next: films.length > limit ? films[limit - 1]!.id : null,
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
