import { defineEventHandler, setResponseHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { adminFilmDto } from '@/server/utils/fifteenSecondsFilms'
import {
  filmRoom,
  filmSettings,
  runFilms,
} from '@/server/utils/fifteenSecondsRunner'
import { openFilmIdeas } from '@/server/utils/forumBotFilms'
import { FILM_OPEN_STATUSES } from '@/utils/fifteenSeconds'

// The admin's film desk: limits, the film in the works, finished and stopped
// films, and recent forum ideas that no film was made from yet.
export default defineEventHandler(async (event) => {
  try {
    const { user } = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    await runFilms()
    const [settings, room, films, ideas, directors] = await Promise.all([
      filmSettings(user.id),
      filmRoom(user.id),
      prisma.fifteenSecondsFilm.findMany({
        where: { userId: user.id, roomId: null },
        orderBy: { id: 'desc' },
        take: 40,
      }),
      openFilmIdeas(new Date()),
      prisma.forumBot.findMany({
        where: {
          userId: user.id,
          isActive: true,
          approvedAt: { not: null },
        },
        // Anyone can film. The ones known for it come first.
        orderBy: [{ kind: 'asc' }, { id: 'asc' }],
        select: { id: true, name: true },
      }),
    ])
    const open = films.filter((film) =>
      (FILM_OPEN_STATUSES as readonly string[]).includes(film.status),
    )
    return {
      success: true,
      data: {
        settings,
        room,
        open: open.map(adminFilmDto),
        films: films.filter((film) => !open.includes(film)).map(adminFilmDto),
        ideas,
        directors,
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
