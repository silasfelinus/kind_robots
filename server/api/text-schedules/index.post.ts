// POST /api/text-schedules — create a scheduled text duty (t-019). Admin
// only. The first occurrence is the next matching Pacific time after now; no
// past occurrence is ever backfilled at creation.
import { defineEventHandler, readBody, setResponseHeader } from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { requireAdminApiUser } from '../../utils/authGuard'
import {
  nextTextScheduleOccurrence,
  parseTextScheduleInput,
} from '../../utils/textScheduleRules'
import { assertTextScheduleEnqueueable } from '../../utils/textScheduleValidate'
import { publicTextSchedule } from '../../utils/textSchedulePublic'
import { assertCanAddProjectTodos } from '../../utils/todoProjectAccess'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const input = parseTextScheduleInput(await readBody(event))
    const now = new Date()
    assertTextScheduleEnqueueable(input, now)
    if (input.todoProjectId) {
      await assertCanAddProjectTodos(auth.user, input.todoProjectId)
    }
    const schedule = await prisma.textSchedule.create({
      data: {
        userId: auth.user.id,
        name: input.name,
        enabled: input.enabled,
        recurrence: JSON.stringify(input.recurrence),
        missedPolicy: input.missedPolicy,
        dueMinutes: input.dueMinutes,
        provider: input.provider,
        model: input.model,
        template: JSON.stringify(input.template),
        nextRunAt: nextTextScheduleOccurrence(input.recurrence, now),
        todoProjectId: input.todoProjectId,
        todoAutoCreate: input.todoAutoCreate,
      },
    })
    event.node.res.statusCode = 201
    return {
      success: true,
      data: { schedule: publicTextSchedule(schedule) },
      statusCode: 201,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to create text schedule.',
      statusCode,
    }
  }
})
