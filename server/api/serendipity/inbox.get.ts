import { defineEventHandler, setResponseHeader } from 'h3'
import { requireAdminApiUser } from '../../utils/authGuard'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireAdminApiUser(event)
    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: user.id, type: { in: ['ADMIN', 'SYSTEM'] } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 50,
        select: {
          id: true,
          title: true,
          body: true,
          type: true,
          isRead: true,
          createdAt: true,
        },
      }),
      prisma.notification.count({
        where: {
          userId: user.id,
          type: { in: ['ADMIN', 'SYSTEM'] },
          isRead: false,
        },
      }),
    ])
    return { success: true, data: { userId: user.id, items, unreadCount } }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: 'Resolution inbox unavailable.' }
  }
})
