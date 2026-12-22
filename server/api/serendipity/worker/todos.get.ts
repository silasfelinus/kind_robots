import { createError, defineEventHandler, setResponseHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import { serendipityRunTrackingEnabled } from '@/server/utils/serendipityWorkerRun'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireApiUser(event)
    if (auth.kind !== 'jwt' || !auth.isAdmin)
      throw createError({
        statusCode: 403,
        message: 'Administrator Worker session required.',
      })
    const groups = await Promise.all(
      (['HIGH', 'NORMAL', 'LOW'] as const).map((priority) =>
        prisma.todo.findMany({
          where: {
            status: 'OPEN',
            category: 'AGENT',
            priority,
            serendipityWorkerRun: { is: null },
            serendipityRequestKey: { startsWith: 'serendipity:' },
          },
          select: {
            id: true,
            userId: true,
            title: true,
            description: true,
            priority: true,
            status: true,
            projectId: true,
            createdAt: true,
            serendipityRequestKey: true,
          },
          orderBy: { id: 'desc' },
          take: 100,
        }),
      ),
    )
    return {
      success: true,
      data: groups
        .flat()
        .slice(0, 100)
        .map(({ serendipityRequestKey, ...row }) => ({
          ...row,
          runTracking:
            serendipityRunTrackingEnabled() &&
            row.userId !== null &&
            Boolean(
              serendipityRequestKey?.startsWith(`serendipity:${row.userId}:`),
            ),
        })),
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Worker dispatch queue unavailable.',
      statusCode: event.node.res.statusCode,
    }
  }
})
