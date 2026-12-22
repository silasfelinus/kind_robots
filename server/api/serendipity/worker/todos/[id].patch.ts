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

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireApiUser(event)
    if (auth.kind !== 'jwt' || !auth.isAdmin)
      throw createError({
        statusCode: 403,
        message: 'Administrator Worker session required.',
      })
    const raw = getRouterParam(event, 'id') ?? ''
    const id = Number(raw)
    const body = await readBody(event)
    if (
      !/^[1-9]\d*$/.test(raw) ||
      !Number.isSafeInteger(id) ||
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      body.status !== 'DONE'
    )
      throw createError({
        statusCode: 400,
        message: 'Only a valid Todo completion is permitted.',
      })
    const where = {
      id,
      category: 'AGENT' as const,
      serendipityRequestKey: { startsWith: 'serendipity:' },
    }
    const data = await prisma.$transaction(async (tx) => {
      const [locked] = await tx.$queryRaw<{ id: number }[]>`
        SELECT id FROM Todo WHERE id = ${id} AND category = 'AGENT'
          AND serendipityRequestKey LIKE 'serendipity:%' FOR UPDATE
      `
      if (
        !locked ||
        (await tx.serendipityWorkerRun.findUnique({
          where: { todoId: id },
          select: { todoId: true },
        }))
      )
        throw createError({
          statusCode: 404,
          message: 'Legacy dispatchable Todo not found.',
        })
      await tx.todo.updateMany({
        where: { ...where, status: 'OPEN' },
        data: { status: 'DONE' },
      })
      const row = await tx.todo.findFirst({
        where: { ...where, status: 'DONE' },
        select: { id: true, userId: true, title: true, status: true },
      })
      if (!row)
        throw createError({
          statusCode: 404,
          message: 'Dispatchable Todo not found.',
        })
      return row
    })
    return { success: true, data }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Worker completion not confirmed.',
      statusCode: event.node.res.statusCode,
    }
  }
})
