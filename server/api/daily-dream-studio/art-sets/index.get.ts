import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { viewerShowsMature } from '~/server/utils/contentAccess'
import { normalizeDreamArtSet } from '~/utils/dreamArtSet'

/** Owner-only bounded receipt directory. Do not return the frozen plan,
 * input prompt, private reference snapshots or model paths. */
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const before = Number(getQuery(event).before ?? 0)
    if (!Number.isSafeInteger(before) || before < 0 || before > 2147483647)
      throw createError({ statusCode: 400, message: 'Invalid Art Set cursor.' })
    const rows = await prisma.dailyDreamArtSet.findMany({
      where: {
        userId: auth.user.id,
        ...(viewerShowsMature(auth.user) ? {} : { isMature: false }),
        ...(before ? { id: { lt: before } } : {}),
      },
      orderBy: { id: 'desc' },
      take: 26,
      select: {
        id: true,
        isPublic: true,
        isMature: true,
        createdAt: true,
        input: true,
      },
    })
    const items = rows.slice(0, 25).flatMap((row) => {
      try {
        const input = normalizeDreamArtSet(row.input)
        if (input.isPublic !== row.isPublic || input.isMature !== row.isMature)
          return []
        return [
          {
            id: row.id,
            count: input.count,
            engine: input.engine,
            isPublic: row.isPublic,
            isMature: row.isMature,
            createdAt: row.createdAt,
          },
        ]
      } catch {
        return []
      }
    })
    return {
      success: true,
      data: {
        items,
        nextBefore: rows.length > 25 ? (rows[24]?.id ?? null) : null,
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
