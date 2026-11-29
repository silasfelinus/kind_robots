import { defineEventHandler, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  ABODE_REQUEST_PREFIX,
  kindOfTitle,
  requesterTag,
  requireAbodeDesk,
  workerUserId,
} from '~/server/utils/bespokeAbodeDesk'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Vary', 'Authorization')
  try {
    const auth = await requireHumanApiUser(event)
    requireAbodeDesk(auth)
    const rows = await prisma.todo.findMany({
      where: {
        userId: workerUserId(),
        title: { startsWith: ABODE_REQUEST_PREFIX },
        ...(auth.isAdmin
          ? {}
          : { description: { contains: requesterTag(auth) } }),
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
        description: true,
      },
    })
    return {
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        title: row.title
          .slice(ABODE_REQUEST_PREFIX.length)
          .replace(/^\s*\[\w+\]\s*/, ''),
        kind: kindOfTitle(row.title),
        status:
          row.status === 'DONE'
            ? 'shipped'
            : row.status === 'ARCHIVED'
              ? 'closed'
              : /^(Roadmap|Ledger): \S+/m.test(row.description ?? '')
                ? 'on roadmap'
                : 'received',
        createdAt: row.createdAt.toISOString(),
        requester:
          /Requested by: ([^(\n]+)/.exec(row.description ?? '')?.[1]?.trim() ??
          '',
      })),
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
