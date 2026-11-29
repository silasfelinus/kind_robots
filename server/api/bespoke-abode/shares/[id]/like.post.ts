import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    if (user.isGuest || user.id === 10)
      throw createError({ statusCode: 401, message: 'Sign in to like rooms.' })
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id < 1)
      throw createError({ statusCode: 400, message: 'Invalid room.' })
    const share = await prisma.abodeShare.findFirst({
      where: { id, hiddenAt: null },
      select: { userId: true },
    })
    if (!share)
      throw createError({ statusCode: 404, message: 'That room is gone.' })
    if (share.userId === user.id)
      throw createError({
        statusCode: 400,
        message: 'You cannot like your own room.',
      })
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.abodeLike.findUnique({
        where: { userId_shareId: { userId: user.id, shareId: id } },
      })
      if (existing) {
        await tx.abodeLike.delete({
          where: { userId_shareId: { userId: user.id, shareId: id } },
        })
        const updated = await tx.abodeShare.update({
          where: { id },
          data: { likes: { decrement: 1 } },
          select: { likes: true },
        })
        return { liked: false, likes: Math.max(0, updated.likes) }
      }
      await tx.abodeLike.create({ data: { userId: user.id, shareId: id } })
      const updated = await tx.abodeShare.update({
        where: { id },
        data: { likes: { increment: 1 } },
        select: { likes: true },
      })
      return { liked: true, likes: updated.likes }
    })
    return { success: true, data: result }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
