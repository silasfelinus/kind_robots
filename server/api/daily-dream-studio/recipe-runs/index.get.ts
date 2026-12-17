import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  dailyDreamDraftWhere,
  requireDailyDreamMember,
} from '~/server/utils/dailyDreamRequests'
import { assertDailyDreamRunReplay } from '~/server/utils/dailyDreamChainRunContract'
import { summarizeDailyDreamPreparedRun } from '~/utils/dailyDreamPreparedRuns'
import { errorHandler } from '~/server/utils/error'

const PAGE_SIZE = 12

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const raw = getQuery(event).before
    const before = raw === undefined ? undefined : Number(raw)
    if (
      raw !== undefined &&
      (typeof raw !== 'string' ||
        !/^[1-9][0-9]*$/.test(raw) ||
        !Number.isSafeInteger(before) ||
        before! > 2147483647)
    )
      throw createError({
        statusCode: 400,
        message: 'Invalid recipe run cursor.',
      })
    const rows = await prisma.dailyDreamRecipeRun.findMany({
      where: {
        ...dailyDreamDraftWhere(auth),
        ...(before === undefined ? {} : { id: { lt: before } }),
      },
      orderBy: { id: 'desc' },
      take: PAGE_SIZE + 1,
    })
    const items = rows.slice(0, PAGE_SIZE).map((row) => {
      assertDailyDreamRunReplay(row, row.requestKey, row.requestDigest)
      return summarizeDailyDreamPreparedRun(row)
    })
    return {
      success: true,
      data: {
        items,
        nextBefore: rows.length > PAGE_SIZE ? items.at(-1)!.id : null,
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
