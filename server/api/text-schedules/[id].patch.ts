// PATCH /api/text-schedules/:id — edit or disable/enable a scheduled text
// duty (t-019). Admin only. The body's fields replace the stored ones; the
// result is validated as a whole. Changing the recurrence or re-enabling
// restarts the cursor at the next occurrence after now (an edit never
// backfills missed runs). Receipts are kept.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { requireAdminApiUser } from '../../utils/authGuard'
import {
  nextTextScheduleOccurrence,
  parseTextScheduleInput,
  storedTextSchedule,
} from '../../utils/textScheduleRules'
import { assertTextScheduleEnqueueable } from '../../utils/textScheduleValidate'
import { publicTextSchedule } from '../../utils/textSchedulePublic'
import { assertCanAddProjectTodos } from '../../utils/todoProjectAccess'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid schedule id.' })
    }
    const body = await readBody<Record<string, unknown>>(event)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw createError({ statusCode: 400, message: 'Invalid request.' })
    }
    const row = await prisma.textSchedule.findUnique({ where: { id } })
    if (!row) {
      throw createError({ statusCode: 404, message: 'Schedule not found.' })
    }
    let stored: ReturnType<typeof storedTextSchedule> | null = null
    try {
      stored = storedTextSchedule(row)
    } catch {
      stored = null // an invalid row must be fully replaced by the body
    }
    const input = parseTextScheduleInput({
      name: row.name,
      enabled: row.enabled,
      recurrence: stored?.recurrence,
      missedPolicy: stored?.policy,
      dueMinutes: row.dueMinutes,
      provider: row.provider,
      model: row.model,
      template: stored?.template,
      todoProjectId: row.todoProjectId,
      todoAutoCreate: row.todoAutoCreate,
      ...body,
    })
    const now = new Date()
    assertTextScheduleEnqueueable(input, now)
    if (input.todoProjectId) {
      await assertCanAddProjectTodos(auth.user, input.todoProjectId)
    }
    const restart =
      JSON.stringify(input.recurrence) !== row.recurrence ||
      (input.enabled && !row.enabled)
    const schedule = await prisma.textSchedule.update({
      where: { id },
      data: {
        name: input.name,
        enabled: input.enabled,
        recurrence: JSON.stringify(input.recurrence),
        missedPolicy: input.missedPolicy,
        dueMinutes: input.dueMinutes,
        provider: input.provider,
        model: input.model,
        template: JSON.stringify(input.template),
        todoProjectId: input.todoProjectId,
        todoAutoCreate: input.todoAutoCreate,
        ...(restart
          ? { nextRunAt: nextTextScheduleOccurrence(input.recurrence, now) }
          : {}),
      },
    })
    return {
      success: true,
      data: { schedule: publicTextSchedule(schedule) },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to update text schedule.',
      statusCode,
    }
  }
})
