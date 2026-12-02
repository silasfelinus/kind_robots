// PUT /api/game-saves/[game] { save, expectedRevision }
//
// Compare-and-swap like the other account saves: null creates, an integer
// must match the stored revision, and any mismatch is a 409 so a second
// device re-reads before it overwrites.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
} from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { isExpectedRevision, writeAccountSave } from '~/server/utils/gameSaves'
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
    const body: unknown = await readBody(event)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw createError({ statusCode: 400, message: 'Invalid save request.' })
    }
    const input = body as { save?: unknown; expectedRevision?: unknown }
    if (!isExpectedRevision(input.expectedRevision)) {
      throw createError({
        statusCode: 400,
        message: 'Read the account save first.',
      })
    }
    let payload: string
    try {
      payload = JSON.stringify(parseGameSave(spec, input.save))
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Invalid or oversized save.',
      })
    }
    const written = await writeAccountSave(
      prisma.arcadeCabinetSave,
      user.id,
      gameSaveAccountSlug(spec.slug),
      payload,
      input.expectedRevision,
    )
    if (!written.ok) {
      throw createError({
        statusCode: 409,
        message: 'Another device saved first. Read the save and try again.',
      })
    }
    return { success: true, data: { revision: written.revision } }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
