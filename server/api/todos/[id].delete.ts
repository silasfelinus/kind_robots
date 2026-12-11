// /server/api/todos/[id].delete.ts
import { defineEventHandler, createError, getRouterParam } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireApiUser } from '@/server/utils/authGuard'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireApiUser(event)
    const userId = auth.user.id

    const rawId = getRouterParam(event, 'id')
    const id = parseInt(rawId ?? '', 10)
    if (!id || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid todo id' })
    }

    // Preserve durable dispatch receipts; archive work orders instead.
    const dispatch = await prisma.todo.findFirst({
      where: { id, userId, serendipityRequestKey: { not: null } },
      select: { id: true },
    })
    if (dispatch) {
      throw createError({
        statusCode: 409,
        message:
          'Archive this agent work order to retain its dispatch receipt.',
      })
    }
    const result = await prisma.$executeRaw`
      DELETE FROM \`Todo\` WHERE id = ${id} AND userId = ${userId} AND serendipityRequestKey IS NULL
    `

    if (!result) {
      throw createError({ statusCode: 404, message: 'Todo not found' })
    }

    event.node.res.statusCode = 200
    return {
      success: true,
      message: 'Todo deleted.',
      data: null,
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500

    return {
      success: false,
      message: handled.message || 'Failed to delete Todo.',
      data: null,
      statusCode: event.node.res.statusCode,
    }
  }
})
