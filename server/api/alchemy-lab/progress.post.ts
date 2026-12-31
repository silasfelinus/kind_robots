// POST /api/alchemy-lab/progress { progress } -- adds what this device has found
// to the account and answers with everything the account now holds. Sending the
// same progress twice changes nothing.
import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { joinLab } from '~/server/utils/alchemyLabSaves'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { PROGRESS_LIMIT_BYTES } from '~/utils/alchemyLab'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    if (user.isGuest || user.id === 10)
      throw createError({
        statusCode: 401,
        message: 'Sign in to keep your laboratory on every device.',
      })
    const body: unknown = await readBody(event)
    const progress =
      body && typeof body === 'object' && 'progress' in body
        ? body.progress
        : null
    if (
      !progress ||
      typeof progress !== 'object' ||
      !('version' in progress) ||
      progress.version !== 1
    )
      throw createError({
        statusCode: 400,
        message: 'Invalid laboratory save.',
      })
    const size = new TextEncoder().encode(JSON.stringify(progress)).byteLength
    if (size > PROGRESS_LIMIT_BYTES)
      throw createError({ statusCode: 413, message: 'Save too large.' })
    const data = await joinLab(prisma.arcadeCabinetSave, user.id, progress)
    if (!data)
      throw createError({
        statusCode: 409,
        message: 'Other devices are saving. Try again in a moment.',
      })
    return { success: true, data }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
