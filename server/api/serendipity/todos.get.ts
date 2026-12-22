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
import { publicSerendipityRun } from '@/server/utils/serendipityWorkerRun'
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
    const dispatchPrefix = `serendipity:${auth.user.id}:`
    const runSelect = {
      select: { startedAt: true, stoppedAt: true, outcome: true },
    } as const
    const [groups, count, recentDone, activeRuns] = await Promise.all([
      Promise.all(
        (['HIGH', 'NORMAL', 'LOW'] as const).map((priority) =>
          prisma.todo.findMany({
            where: {
              ...where,
              priority,
              ...(kind === 'agent'
                ? { serendipityWorkerRun: { is: null } }
                : {}),
            },
            select: {
              id: true,
              title: true,
              priority: true,
              dueDate: true,
              projectId: true,
              ...(kind === 'agent' ? { serendipityRequestKey: true } : {}),
            },
            orderBy: [{ id: 'desc' }],
            take: 20,
          }),
        ),
      ),
      prisma.todo.count({ where }),
      kind === 'agent'
        ? prisma.todo.findMany({
            where: {
              ...where,
              status: 'DONE',
              serendipityRequestKey: { startsWith: dispatchPrefix },
            },
            select: {
              id: true,
              title: true,
              updatedAt: true,
              serendipityWorkerRun: runSelect,
            },
            orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
            take: 5,
          })
        : [],
      kind === 'agent'
        ? prisma.todo.findMany({
            where: {
              ...where,
              serendipityRequestKey: { startsWith: dispatchPrefix },
              serendipityWorkerRun: { isNot: null },
            },
            select: {
              id: true,
              title: true,
              serendipityWorkerRun: runSelect,
            },
            orderBy: [{ id: 'desc' }],
            take: 5,
          })
        : [],
    ])
    const openOrders = groups.flat().slice(0, 20)
    const now = new Date()
    return {
      success: true,
      data: {
        userId: auth.user.id,
        kind,
        todos: openOrders.map(({ serendipityRequestKey, ...row }) =>
          kind === 'agent'
            ? {
                ...row,
                destination: serendipityRequestKey?.startsWith(dispatchPrefix)
                  ? 'conductor'
                  : null,
              }
            : row,
        ),
        ...(kind === 'agent'
          ? {
              activeRuns: activeRuns.map(
                ({ serendipityWorkerRun, ...row }) => ({
                  ...row,
                  run: publicSerendipityRun(serendipityWorkerRun, now),
                }),
              ),
              recentDone: recentDone.map(
                ({ serendipityWorkerRun, ...row }) => ({
                  ...row,
                  run:
                    serendipityWorkerRun?.outcome === 'DONE'
                      ? publicSerendipityRun(serendipityWorkerRun, now)
                      : null,
                }),
              ),
            }
          : {}),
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
