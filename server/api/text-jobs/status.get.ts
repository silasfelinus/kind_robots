// GET /api/text-jobs/status — text lane overview for the admin console
// (text-generation/t-018): lane and art pause flags, counts per status, the
// oldest runnable job, and live GPU status reported by local text workers on
// their summary polls. Admin only; no prompts or results.
import { defineEventHandler, setResponseHeader } from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { requireAdminApiUser } from '../../utils/authGuard'
import { getQueueControl, getTextLaneControl } from '../../utils/queueControl'
import { TEXT_JOB_STATUSES } from '../../utils/textJobContract'
import { listTextWorkers } from '../../utils/textWorkerRegistry'
import { maybeMaterializeTextSchedules } from '../../utils/textScheduleRunner'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    await maybeMaterializeTextSchedules()
    const [lane, art, grouped, oldest] = await Promise.all([
      getTextLaneControl(),
      getQueueControl(),
      prisma.textJob.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.textJob.findFirst({
        where: { status: 'PENDING', cancelRequestedAt: null },
        orderBy: { id: 'asc' },
        select: { id: true, createdAt: true },
      }),
    ])
    const counts = Object.fromEntries(
      TEXT_JOB_STATUSES.map((status) => [
        status,
        grouped.find((row) => row.status === status)?._count._all ?? 0,
      ]),
    )
    return {
      success: true,
      data: {
        lane,
        artPaused: art.paused,
        counts,
        oldestPending: oldest
          ? {
              id: oldest.id,
              ageSeconds: Math.max(
                0,
                Math.round((Date.now() - oldest.createdAt.getTime()) / 1000),
              ),
            }
          : null,
        workers: listTextWorkers(),
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to load text lane status.',
      statusCode,
    }
  }
})
