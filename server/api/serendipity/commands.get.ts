import { createError, defineEventHandler, setResponseHeader } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireApiUser } from '@/server/utils/authGuard'
import { userHasRole } from '@/server/utils/authUser'
import { errorHandler } from '@/server/utils/error'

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
    const commands = await prisma.serendipityCommand.findMany({
      where: { userId: auth.user.id },
      orderBy: { phrase: 'asc' },
      take: 101,
      select: { phrase: true, action: true, instruction: true },
    })
    if (commands.length > 100)
      throw createError({
        statusCode: 409,
        message: 'Command registry limit exceeded.',
      })
    return { success: true, data: { userId: auth.user.id, commands } }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Command registry unavailable.',
      statusCode: event.node.res.statusCode,
    }
  }
})
