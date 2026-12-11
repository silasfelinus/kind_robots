import { createError, defineEventHandler, setResponseHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireApiUser(event)
    if (auth.kind !== 'jwt') {
      throw createError({
        statusCode: 403,
        message: 'A signed-in user session is required.',
      })
    }
    const where = { userId: auth.user.id, status: 'OPEN' as const }
    const [todos, count] = await Promise.all([
      prisma.todo.findMany({
        where,
        select: {
          id: true,
          title: true,
          priority: true,
          dueDate: true,
          projectId: true,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 20,
      }),
      prisma.todo.count({ where }),
    ])
    return {
      success: true,
      data: {
        userId: auth.user.id,
        todos,
        count,
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Private task read unavailable.',
      statusCode: event.node.res.statusCode,
    }
  }
})
