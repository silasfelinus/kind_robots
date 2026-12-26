import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { filmSettings } from '@/server/utils/fifteenSecondsRunner'
import { FILM_DAILY_LIMIT_CHOICES } from '@/utils/fifteenSeconds'

export default defineEventHandler(async (event) => {
  try {
    const { user } = await requireAdminApiUser(event)
    const body = (await readBody<Record<string, unknown>>(event)) ?? {}
    const next = await filmSettings(user.id)
    for (const key of ['enabled', 'smooth', 'music', 'wide'] as const) {
      if (body[key] === undefined) continue
      if (typeof body[key] !== 'boolean') {
        throw createError({ statusCode: 400, message: `Invalid "${key}".` })
      }
      next[key] = body[key]
    }
    if (body.dailyLimit !== undefined) {
      const limit = Number(body.dailyLimit)
      if (!(FILM_DAILY_LIMIT_CHOICES as readonly number[]).includes(limit)) {
        throw createError({
          statusCode: 400,
          message: `Films a day must be one of ${FILM_DAILY_LIMIT_CHOICES.join(', ')}.`,
        })
      }
      next.dailyLimit = limit
    }
    await prisma.fifteenSecondsSettings.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...next },
      update: next,
    })
    return { success: true, data: next, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
