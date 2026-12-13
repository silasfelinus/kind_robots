import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import {
  dailyDreamDraftWhere,
  requireDailyDreamMember,
} from '~/server/utils/dailyDreamRequests'
import {
  dailyDreamOwnerOmit,
  dailyDreamRequestInclude,
} from '~/server/utils/dailyDreamRequestState'
import { dailyDreamScheduleFor } from '~/server/utils/dailyDreamQueue'
import { readDailyDreamStoredInput } from '~/utils/dailyDreamStoredInput'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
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
      omit: dailyDreamOwnerOmit,
      take: 51,
    })
    const page = rows.slice(0, 50)
    const schedule = await dailyDreamScheduleFor(page.map((row) => row.id))
    const items = page.map((row) => ({
      ...row,
      input: readDailyDreamStoredInput(row.input).input,
      schedule: schedule.get(row.id) ?? null,
    }))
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
