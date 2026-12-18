import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { isExpectedRevision, writeAccountSave } from '~/server/utils/gameSaves'
import { monstriqueAudienceFor } from '~/server/utils/monstriqueAccess'
import {
  accountSaveSlot,
  parseAccountSave,
} from '~/utils/monstressConvention/accountSave'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Vary', 'Authorization')
  try {
    const auth = await requireHumanApiUser(event)
    if (auth.user.isGuest || auth.user.id === 10)
      throw createError({
        statusCode: 401,
        message: 'Sign in to keep MONSTRIQUE on every device.',
      })
    const edition = monstriqueAudienceFor(auth)
    const body: unknown = await readBody(event)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      throw createError({ statusCode: 400, message: 'Invalid save request.' })
    const input = body as {
      edition?: unknown
      save?: unknown
      expectedRevision?: unknown
    }
    if (input.edition !== edition)
      throw createError({
        statusCode: 409,
        message: 'This session is playing a different edition.',
      })
    if (!isExpectedRevision(input.expectedRevision))
      throw createError({
        statusCode: 400,
        message: 'Read the account save first.',
      })
    const save = parseAccountSave(input.save, edition)
    if (!save)
      throw createError({
        statusCode: 400,
        message: 'Invalid or oversized MONSTRIQUE save.',
      })
    const payload = JSON.stringify(save)
    const gameSlug = accountSaveSlot(edition)
    const written = await writeAccountSave(
      prisma.arcadeCabinetSave,
      auth.user.id,
      gameSlug,
      payload,
      input.expectedRevision,
    )
    if (!written.ok)
      throw createError({
        statusCode: 409,
        message: 'Another device saved first. Read the account save again.',
      })
    return { success: true, data: { edition, revision: written.revision } }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
