import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { requireApiUser } from '@/server/utils/authGuard'
import { userHasRole } from '@/server/utils/authUser'
import { errorHandler } from '@/server/utils/error'
import {
  parseWorkOrders,
  workOrderHash,
  workOrderKey,
} from '@/server/utils/serendipityWorkOrders'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireApiUser(event)
    if (
      auth.kind !== 'jwt' ||
      (!auth.isAdmin && !userHasRole(auth.user, 'FAMILY'))
    )
      throw createError({
        statusCode: 403,
        message: 'Family or administrator session required.',
      })

    // Keep dispatch disabled until the deployed Worker pickup and completion
    // protocol is verified. Never accept work that nobody can retrieve.
    if (process.env.SERENDIPITY_AGENT_DISPATCH_ENABLED !== 'true')
      throw createError({
        statusCode: 503,
        message: 'Agent dispatch is not enabled yet.',
      })

    let batch: ReturnType<typeof parseWorkOrders>
    try {
      batch = parseWorkOrders(await readBody(event))
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Invalid or unconfirmed work order batch.',
      })
    }
    const userId = auth.user.id
    const hash = workOrderHash(batch.orders)
    const keys = batch.orders.map((_, index) =>
      workOrderKey(userId, batch.requestId, index),
    )
    const select = {
      id: true,
      userId: true,
      status: true,
      serendipityRequestKey: true,
      serendipityRequestHash: true,
    } as const

    const receipt = (
      rows: Array<{
        id: number
        userId: number | null
        status: string
        serendipityRequestKey: string | null
        serendipityRequestHash: string | null
      }>,
    ) => {
      if (
        rows.length !== keys.length ||
        rows.some(
          (row) =>
            row.userId !== userId ||
            row.serendipityRequestHash !== hash ||
            !row.serendipityRequestKey ||
            !keys.includes(row.serendipityRequestKey),
        )
      )
        throw createError({
          statusCode: 409,
          message: 'Request ID already used for different work.',
        })
      return keys.map((key) => {
        const row = rows.find((item) => item.serendipityRequestKey === key)!
        return { id: row.id, status: row.status }
      })
    }

    // First key exists for every batch. Never accept a changed batch size.
    const existing = await prisma.todo.findMany({
      where: { serendipityRequestKey: { in: keys } },
      select,
    })
    if (existing.length)
      return {
        success: true,
        data: {
          userId,
          requestId: batch.requestId,
          todos: receipt(existing),
          deduplicated: true,
        },
      }

    // Reuse the existing Project ownership rule for linked work orders. Family
    // users may submit an unlinked request describing the project in prose.
    const projectIds = [
      ...new Set(
        batch.orders.flatMap((order) =>
          order.projectId === null ? [] : [order.projectId],
        ),
      ),
    ]
    if (projectIds.length) {
      const projects = await prisma.project.findMany({
        where: { id: { in: projectIds } },
        select: { id: true, userId: true },
      })
      if (
        projects.length !== projectIds.length ||
        (!auth.isAdmin && projects.some((project) => project.userId !== userId))
      )
        throw createError({
          statusCode: 403,
          message: 'Project is unavailable for this account.',
        })
    }

    try {
      const rows = await prisma.$transaction(
        batch.orders.map((order, index) =>
          prisma.todo.create({
            data: {
              ...order,
              userId,
              status: 'OPEN',
              category: 'AGENT',
              serendipityRequestKey: keys[index]!,
              serendipityRequestHash: hash,
            },
            select,
          }),
        ),
      )
      event.node.res.statusCode = 201
      return {
        success: true,
        data: {
          userId,
          requestId: batch.requestId,
          todos: receipt(rows),
          deduplicated: false,
        },
      }
    } catch (error) {
      // A simultaneous retry may hit the unique constraint. Only return the
      // persisted exact batch; never create a second batch on timeout.
      const rows = await prisma.todo.findMany({
        where: { serendipityRequestKey: { in: keys } },
        select,
      })
      if (rows.length)
        return {
          success: true,
          data: {
            userId,
            requestId: batch.requestId,
            todos: receipt(rows),
            deduplicated: true,
          },
        }
      throw error
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Agent work order submission not confirmed.',
      statusCode: event.node.res.statusCode,
    }
  }
})
