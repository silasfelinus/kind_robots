import { createError, defineEventHandler, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { ABODE_GAME_SLUG, parseAbodeSave } from '~/utils/bespokeAbode/save'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Vary', 'Authorization')
  try {
    const { user } = await requireHumanApiUser(event)
    if (user.isGuest || user.id === 10)
      throw createError({
        statusCode: 401,
        message: 'Sign in to keep your homes on every device.',
      })
    const row = await prisma.arcadeCabinetSave.findUnique({
      where: {
        userId_gameSlug: { userId: user.id, gameSlug: ABODE_GAME_SLUG },
      },
      select: { payload: true, revision: true },
    })
    if (!row) return { success: true, data: { save: null, revision: null } }
    let parsed: unknown = null
    try {
      parsed = JSON.parse(row.payload)
    } catch {
      parsed = null
    }
    return {
      success: true,
      data: { save: parseAbodeSave(parsed), revision: row.revision },
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
