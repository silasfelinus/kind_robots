// DELETE /api/game-appearances/:id (admin)
// Removes one resource-to-game link. The resource and the game are untouched.
import { createError, defineEventHandler, getRouterParam } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireAdminApiUser } from '~/server/utils/authGuard'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid id.' })
    }

    const existing = await prisma.gameAppearance.findUnique({
      where: { id },
      select: { id: true },
    })
    if (!existing) {
      throw createError({
        statusCode: 404,
        message: `No game appearance with id ${id}.`,
      })
    }

    await prisma.gameAppearance.delete({ where: { id } })

    event.node.res.statusCode = 200
    return {
      success: true,
      message: 'Game appearance removed.',
      data: { id },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode ?? 500
    event.node.res.statusCode = statusCode
    return { ...handled, statusCode }
  }
})
