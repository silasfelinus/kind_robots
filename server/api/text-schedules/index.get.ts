// GET /api/text-schedules — scheduled text duties with their latest receipts
// (text-generation/t-019). Admin only. Reading also materializes due
// occurrences (throttled), so the list reflects what has been enqueued.
import { defineEventHandler, setResponseHeader } from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { requireAdminApiUser } from '../../utils/authGuard'
import { maybeMaterializeTextSchedules } from '../../utils/textScheduleRunner'
import { publicTextSchedule } from '../../utils/textSchedulePublic'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    await maybeMaterializeTextSchedules()
    const schedules = await prisma.textSchedule.findMany({
      orderBy: { id: 'asc' },
      take: 100,
    })
    const runs = schedules.length
      ? await prisma.textScheduleRun.findMany({
          where: { scheduleId: { in: schedules.map((s) => s.id) } },
          orderBy: { occurrenceAt: 'desc' },
          take: 500,
        })
      : []
    return {
      success: true,
      data: {
        schedules: schedules.map((schedule) =>
          publicTextSchedule(
            schedule,
            runs.filter((run) => run.scheduleId === schedule.id).slice(0, 5),
          ),
        ),
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to list text schedules.',
      statusCode,
    }
  }
})
