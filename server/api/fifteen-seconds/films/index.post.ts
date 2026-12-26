import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { filmRoom, startFilm } from '@/server/utils/fifteenSecondsRunner'
import { userIsAdmin } from '@/server/utils/authUser'
import { startDirectorFilm } from '@/server/utils/forumBotFilms'
import { FIFTEEN_SECONDS_BOARD, FILM_HOUSE_LOOK } from '@/utils/fifteenSeconds'

// Start one film by hand, from a forum idea or from words typed at the desk.
export default defineEventHandler(async (event) => {
  try {
    const { user } = await requireAdminApiUser(event)
    const body = (await readBody<Record<string, unknown>>(event)) ?? {}
    const full = await filmRoom(user.id)
    if (full) throw createError({ statusCode: 409, message: full })

    const ideaChatId = Number(body.ideaChatId) || null
    const post = ideaChatId
      ? await prisma.chat.findFirst({
          where: {
            id: ideaChatId,
            type: 'ToForum',
            channel: FIFTEEN_SECONDS_BOARD,
            isPublic: true,
            isActive: true,
            isMature: false,
          },
          select: { id: true, title: true, content: true, sender: true },
        })
      : null
    if (ideaChatId && !post) {
      throw createError({ statusCode: 404, message: 'That idea is gone.' })
    }
    const typed = typeof body.idea === 'string' ? body.idea.trim() : ''
    const idea = post ? `${post.title ?? ''}\n${post.content ?? ''}` : typed
    if (idea.trim().length < 10) {
      throw createError({
        statusCode: 400,
        message: 'Say a little more about the film.',
      })
    }
    const directorId = Number(body.directorId) || null
    const bot = directorId
      ? await prisma.forumBot.findFirst({
          where: {
            id: directorId,
            userId: user.id,
            kind: 'DIRECTOR',
            isActive: true,
            approvedAt: { not: null },
          },
        })
      : null
    if (directorId && !bot) {
      throw createError({ statusCode: 404, message: 'That director is gone.' })
    }
    const ideas = [
      { text: idea, chatId: post?.id ?? null, author: post?.sender ?? null },
    ]
    let film: { id: number }
    try {
      film = bot
        ? await startDirectorFilm({
            bot,
            ownerIsAdmin: userIsAdmin(user),
            ideas,
            botRunId: null,
          })
        : await startFilm({
            userId: user.id,
            ideas,
            director: {
              id: null,
              name: 'The house director',
              bio: null,
              look: FILM_HOUSE_LOOK,
            },
          })
    } catch (error) {
      throw createError({
        statusCode: 400,
        message: error instanceof Error ? error.message : 'Could not start.',
      })
    }
    event.node.res.statusCode = 201
    return { success: true, data: film, statusCode: 201 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
