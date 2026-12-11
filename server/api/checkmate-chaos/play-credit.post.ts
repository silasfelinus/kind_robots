import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { creditChaosPlay } from '~/server/utils/checkmateChaosCollection'

const SOURCES = ['story', 'puzzle', 'run'] as const

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    if (user.isGuest || user.id === 10) {
      throw createError({
        statusCode: 401,
        message: 'Sign in to earn rewards.',
      })
    }
    const body = (await readBody(event)) as {
      source?: unknown
      journal?: unknown
    } | null
    const source = SOURCES.find((entry) => entry === body?.source)
    if (!source || typeof body?.journal !== 'string') {
      throw createError({ statusCode: 400, message: 'Invalid play credit' })
    }
    const data = await creditChaosPlay(
      prisma.arcadeCabinetSave,
      user.id,
      source,
      body.journal,
    )
    return { success: true, data }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
