import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { readFilmId } from '@/server/utils/fifteenSecondsFilms'
import { cancelFilm } from '@/server/utils/fifteenSecondsRunner'

// Stop a film that is being made, or take a finished one off the public shelf
// and put it back. Nothing is deleted.
export default defineEventHandler(async (event) => {
  try {
    const { user } = await requireAdminApiUser(event)
    const id = readFilmId(event)
    const film = await prisma.fifteenSecondsFilm.findFirst({
      where: { id, userId: user.id, roomId: null },
      select: {
        id: true,
        status: true,
        uprightArtImageId: true,
        posterArtImageId: true,
        chatId: true,
      },
    })
    if (!film) {
      throw createError({ statusCode: 404, message: 'Film not found.' })
    }
    const body = (await readBody<Record<string, unknown>>(event)) ?? {}
    if (body.action === 'stop') {
      if (!(await cancelFilm(id))) {
        throw createError({
          statusCode: 409,
          message: 'That film is no longer being made.',
        })
      }
    } else if (body.action === 'show' || body.action === 'hide') {
      if (film.status !== 'DONE' || !film.uprightArtImageId) {
        throw createError({
          statusCode: 409,
          message: 'Only a finished film can be shown.',
        })
      }
      const cut = await prisma.artImage.findUnique({
        where: { id: film.uprightArtImageId },
        select: { isMature: true },
      })
      if (body.action === 'show' && cut?.isMature !== false) {
        throw createError({
          statusCode: 409,
          message: 'A film made with a mature LoRA stays private.',
        })
      }
      // Its post in the forum and the poster there come and go with it.
      const isPublic = body.action === 'show'
      await prisma.$transaction([
        prisma.fifteenSecondsFilm.update({ where: { id }, data: { isPublic } }),
        ...(film.chatId
          ? [
              prisma.chat.updateMany({
                where: { id: film.chatId, userId: user.id },
                data: { isActive: isPublic },
              }),
              prisma.artImage.updateMany({
                where: { id: film.posterArtImageId ?? 0 },
                data: { isPublic },
              }),
            ]
          : []),
      ])
    } else {
      throw createError({ statusCode: 400, message: 'Unknown action.' })
    }
    return { success: true, data: { id }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
