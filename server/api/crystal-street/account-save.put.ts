import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { isExpectedRevision, writeAccountSave } from '~/server/utils/gameSaves'
import { parseCrystalStreetSave } from '~/utils/crystalStreet/accountSave'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Vary', 'Authorization')
  try {
    const { user } = await requireHumanApiUser(event)
    if (user.isGuest || user.id === 10)
      throw createError({
        statusCode: 401,
        message: 'Sign in to use the Crystal Street save.',
      })
    const body: unknown = await readBody(event)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      throw createError({
        statusCode: 400,
        message: 'Invalid archive request.',
      })
    const input = body as {
      ownerId?: unknown
      save?: unknown
      expectedRevision?: unknown
    }
    if (input.ownerId !== user.id)
      throw createError({
        statusCode: 403,
        message: 'Account changed. Read your own save first.',
      })
    if (!isExpectedRevision(input.expectedRevision))
      throw createError({
        statusCode: 400,
        message: 'Read the account archive first.',
      })
    let payload: string
    try {
      payload = JSON.stringify(
        parseCrystalStreetSave(JSON.stringify(input.save)),
      )
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Invalid or oversized Crystal Street save.',
      })
    }
    const gameSlug = 'crystal-street'
    const written = await writeAccountSave(
      prisma.arcadeCabinetSave,
      user.id,
      gameSlug,
      payload,
      input.expectedRevision,
    )
    if (!written.ok)
      throw createError({
        statusCode: 409,
        message: 'Another device saved first. Read the archive and try again.',
      })
    return { success: true, data: { revision: written.revision } }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
