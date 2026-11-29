import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireHumanApiUser(event)
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id < 1)
      throw createError({ statusCode: 400, message: 'Invalid room.' })
    const share = await prisma.abodeShare.findUnique({
      where: { id },
      select: { userId: true },
    })
    if (!share)
      throw createError({ statusCode: 404, message: 'That room is gone.' })
    if (share.userId !== auth.user.id && !auth.isAdmin)
      throw createError({
        statusCode: 403,
        message: 'Only the decorator can remove this room.',
      })
    if (share.userId === auth.user.id)
      await prisma.abodeShare.delete({ where: { id } })
    else
      await prisma.abodeShare.update({
        where: { id },
        data: { hiddenAt: new Date() },
      })
    return { success: true, data: { id } }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
