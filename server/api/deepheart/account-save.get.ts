import { createError, defineEventHandler, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { parseDeepheartBackup } from '~/utils/deepheart/accountBackup'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    if (user.isGuest || user.id === 10)
      throw createError({
        statusCode: 401,
        message: 'Sign in to use the Deepheart archive.',
      })
    const row = await prisma.arcadeCabinetSave.findUnique({
      where: {
        userId_gameSlug: { userId: user.id, gameSlug: 'deepheart' },
      },
      select: { payload: true, revision: true, updatedAt: true },
    })
    if (!row) return { success: true, data: { save: null, revision: null } }
    const save = parseDeepheartBackup(row.payload, user.id)
    return {
      success: true,
      data: { save, revision: row.revision, updatedAt: row.updatedAt },
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
