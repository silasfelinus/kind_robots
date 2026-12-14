import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { viewerShowsMature } from '~/server/utils/contentAccess'
import {
  dailyDreamSharedCard,
  dailyDreamSharedWhere,
} from '~/utils/dailyDreamShared'

const PAGE_SIZE = 24

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const raw = getQuery(event).before
    const before = raw === undefined ? 0 : Number(raw)
    if (
      Array.isArray(raw) ||
      !Number.isInteger(before) ||
      before < 0 ||
      before > 2147483647
    ) {
      throw createError({ statusCode: 400, message: 'Invalid page cursor.' })
    }
    const showMature = viewerShowsMature(auth.user)
    const rows = await prisma.dailyDreamRequest.findMany({
      where: {
        ...dailyDreamSharedWhere(showMature),
        ...(before ? { id: { lt: before } } : {}),
      },
      orderBy: { id: 'desc' },
      take: PAGE_SIZE + 1,
      select: {
        id: true,
        status: true,
        isPublic: true,
        isMature: true,
        submittedAt: true,
        input: true,
        User: { select: { username: true } },
        Outputs: {
          orderBy: { id: 'asc' },
          select: {
            kind: true,
            status: true,
            pitchRound: true,
            selectedPitchId: true,
            entityType: true,
            entityId: true,
            Pitches: {
              orderBy: [{ round: 'desc' }, { ordinal: 'asc' }],
              take: 10,
              select: { id: true, round: true, title: true, body: true },
            },
          },
        },
      },
    })
    const page = rows.slice(0, PAGE_SIZE)
    const items = page
      .map((row) => dailyDreamSharedCard(row, showMature))
      .filter((card) => card !== null)
    return {
      success: true,
      message: 'Shared creative requests.',
      data: {
        items,
        nextBefore: rows.length > PAGE_SIZE ? (page.at(-1)?.id ?? null) : null,
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
