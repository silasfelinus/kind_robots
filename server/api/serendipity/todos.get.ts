import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { requireApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import { userHasRole } from '@/server/utils/authUser'
import {
  personalTaskCategory,
  personalTaskQueueKind,
} from '@/utils/serendipityCommandCenter'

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
    if (!auth.isAdmin && !userHasRole(auth.user, 'FAMILY')) {
      throw createError({ statusCode: 403, message: 'Family access required.' })
    }
    const kind = personalTaskQueueKind(getQuery(event).kind)
    if (!kind)
      throw createError({
        statusCode: 400,
        message: 'Unknown personal task queue.',
      })
    const where = {
      userId: auth.user.id,
      status: 'OPEN' as const,
      category: personalTaskCategory(kind),
    }
    const [groups, count] = await Promise.all([
      Promise.all(
        (['HIGH', 'NORMAL', 'LOW'] as const).map((priority) =>
          prisma.todo.findMany({
            where: { ...where, priority },
            select: {
              id: true,
              title: true,
              priority: true,
              dueDate: true,
              projectId: true,
            },
            orderBy: [{ id: 'desc' }],
            take: 20,
          }),
        ),
      ),
      prisma.todo.count({ where }),
    ])
    return {
      success: true,
      data: {
        userId: auth.user.id,
        kind,
        todos: groups.flat().slice(0, 20),
        count,
        dispatchEnabled:
          kind === 'agent' &&
          process.env.SERENDIPITY_AGENT_DISPATCH_ENABLED === 'true',
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Agent work queue unavailable.',
      statusCode: event.node.res.statusCode,
    }
  }
})
