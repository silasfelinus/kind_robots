import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { requireApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import {
  parseSerendipityRun,
  serendipityRunTrackingEnabled,
} from '@/server/utils/serendipityWorkerRun'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireApiUser(event)
    if (auth.kind !== 'jwt' || !auth.isAdmin)
      throw createError({
        statusCode: 403,
        message: 'Worker session required.',
      })

    const raw = getRouterParam(event, 'id') ?? ''
    const id = Number(raw)
    const input = parseSerendipityRun(await readBody(event))
    if (!/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(id) || !input)
      throw createError({ statusCode: 400, message: 'Invalid Worker receipt.' })

    const { userId, attemptDigest, action } = input
    const workerId = auth.user.id
    if (action === 'start' && !serendipityRunTrackingEnabled())
      throw createError({
        statusCode: 503,
        message: 'Worker tracking is disabled.',
      })

    const data = await prisma.$transaction(async (tx) => {
      // All starts and outcomes serialize against the same parent row. An owner
      // may still manually change their Todo, but that is never a Worker receipt.
      const [todo] = await tx.$queryRaw<{ status: string }[]>`
        SELECT status FROM Todo
        WHERE id = ${id} AND userId = ${userId} AND category = 'AGENT'
          AND serendipityRequestKey LIKE CONCAT('serendipity:', ${userId}, ':%')
        FOR UPDATE
      `
      if (!todo)
        throw createError({ statusCode: 404, message: 'Work order not found.' })

      const previous = await tx.serendipityWorkerRun.findUnique({
        where: { todoId: id },
      })
      const same =
        previous?.workerId === workerId &&
        previous.attemptDigest === attemptDigest
      const conflict = () =>
        createError({ statusCode: 409, message: 'Worker receipt conflicts.' })
      const now = new Date()
      if (action === 'start') {
        if (todo.status !== 'OPEN' || (previous && (!same || previous.outcome)))
          throw conflict()
        const record =
          previous ??
          (await tx.serendipityWorkerRun.create({
            data: { todoId: id, workerId, attemptDigest, startedAt: now },
          }))
        return {
          id,
          userId,
          state: 'STARTED',
          at: record.startedAt,
        }
      }

      const outcome = action === 'done' ? 'DONE' : 'FAILED'
      if (!previous || !same) throw conflict()
      if (previous.outcome === outcome && previous.stoppedAt)
        return { id, userId, state: outcome, at: previous.stoppedAt }
      if (todo.status !== 'OPEN' || previous.outcome) throw conflict()
      if (outcome === 'DONE')
        await tx.todo.update({ where: { id }, data: { status: 'DONE' } })
      await tx.serendipityWorkerRun.update({
        where: { todoId: id },
        data: { stoppedAt: now, outcome },
      })
      return { id, userId, state: outcome, at: now }
    })
    return { success: true, data }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Worker receipt not confirmed.',
      statusCode: event.node.res.statusCode,
    }
  }
})
