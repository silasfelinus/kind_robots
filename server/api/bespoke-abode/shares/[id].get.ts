import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { SHARE_SELECT, shareCards } from '~/server/utils/bespokeAbodeShares'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id < 1)
      throw createError({ statusCode: 400, message: 'Invalid room.' })
    const share = await prisma.abodeShare.findFirst({
      where: { id, hiddenAt: null },
      select: SHARE_SELECT,
    })
    if (!share)
      throw createError({ statusCode: 404, message: 'That room is gone.' })
    if (share.userId !== user.id) {
      await prisma.abodeShare.update({
        where: { id },
        data: { visits: { increment: 1 } },
      })
      share.visits += 1
    }
    const [card] = await shareCards([share], user.id)
    return { success: true, data: card }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
