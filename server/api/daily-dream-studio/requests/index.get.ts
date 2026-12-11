import { createError, defineEventHandler, getQuery } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import {
  dailyDreamDraftWhere,
  requireDailyDreamMember,
} from '~/server/utils/dailyDreamRequests'
import { dailyDreamRequestInclude } from '~/server/utils/dailyDreamRequestState'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireDailyDreamMember(event)
    const before = Number(getQuery(event).before ?? 0)
    if (!Number.isSafeInteger(before) || before < 0) {
      throw createError({ statusCode: 400, message: 'Invalid page cursor.' })
    }
    const rows = await prisma.dailyDreamRequest.findMany({
      where: {
        ...dailyDreamDraftWhere(auth),
        ...(before ? { id: { lt: before } } : {}),
      },
      orderBy: { id: 'desc' },
      include: dailyDreamRequestInclude,
      take: 51,
    })
    const items = rows.slice(0, 50)
    return {
      success: true,
      message: 'Your creative requests.',
      data: { items, nextBefore: rows.length > 50 ? items.at(-1)?.id : null },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
