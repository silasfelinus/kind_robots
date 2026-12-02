// GET /api/game-saves/[game] -- the signed-in player's shared save for a
// registered game (utils/gameSaves/registry.ts).
import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { readAccountSave } from '~/server/utils/gameSaves'
import { parseGameSave } from '~/utils/gameSaves/envelope'
import { gameSaveAccountSlug, gameSaveBySlug } from '~/utils/gameSaves/registry'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const spec = gameSaveBySlug(getRouterParam(event, 'game') ?? '')
    if (!spec) {
      throw createError({
        statusCode: 404,
        message: 'This game has no shared save.',
      })
    }
    const { user } = await requireHumanApiUser(event)
    if (user.isGuest || user.id === 10) {
      throw createError({
        statusCode: 401,
        message: 'Sign in to keep your progress in your account.',
      })
    }
    const row = await readAccountSave(
      prisma.arcadeCabinetSave,
      user.id,
      gameSaveAccountSlug(spec.slug),
    )
    if (!row) return { success: true, data: { save: null, revision: null } }
    return {
      success: true,
      data: {
        save: parseGameSave(spec, row.payload),
        revision: row.revision,
        updatedAt: row.updatedAt,
      },
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
