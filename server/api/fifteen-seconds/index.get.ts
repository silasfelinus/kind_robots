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
import {
  FIFTEEN_SECONDS_BOARD,
  FILM_OPEN_STATUSES,
} from '@/utils/fifteenSeconds'

// The admin's film desk: limits, the film in the works, finished and stopped
// films, and recent forum ideas that no film was made from yet.
export default defineEventHandler(async (event) => {
  try {
    const { user } = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    await runFilms()
    const [settings, room, films, posts] = await Promise.all([
      filmSettings(user.id),
      filmRoom(user.id),
      prisma.fifteenSecondsFilm.findMany({
        where: { userId: user.id },
        orderBy: { id: 'desc' },
        take: 40,
      }),
      prisma.chat.findMany({
        where: {
          type: 'ToForum',
          channel: FIFTEEN_SECONDS_BOARD,
          isPublic: true,
          isActive: true,
          isMature: false,
          title: { not: null },
        },
        orderBy: { id: 'desc' },
        take: 30,
        select: { id: true, title: true, content: true, sender: true },
      }),
    ])
    const used = new Set(
      films.flatMap((film) => [film.ideaChatId, film.chatId]),
    )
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
        ideas: posts
          .filter((post) => !used.has(post.id))
          .slice(0, 12)
          .map((post) => ({
            id: post.id,
            title: post.title,
            author: post.sender,
            content: (post.content ?? '').slice(0, 400),
          })),
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
