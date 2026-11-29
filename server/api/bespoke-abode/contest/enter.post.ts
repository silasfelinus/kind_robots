import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { roomFromPayload } from '~/server/utils/bespokeAbodeShares'
import {
  briefFor,
  contestKey,
  meetsBrief,
} from '~/utils/bespokeAbode/community'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    if (user.isGuest || user.id === 10)
      throw createError({ statusCode: 401, message: 'Sign in to enter.' })
    const body = (await readBody<{ shareId?: unknown }>(event)) ?? {}
    const shareId = Number(body.shareId)
    if (!Number.isSafeInteger(shareId) || shareId < 1)
      throw createError({ statusCode: 400, message: 'Pick a shared room.' })
    const share = await prisma.abodeShare.findFirst({
      where: { id: shareId, userId: user.id, hiddenAt: null },
      select: { id: true, payload: true },
    })
    if (!share)
      throw createError({
        statusCode: 404,
        message: 'Share the room to the gallery first.',
      })
    const key = contestKey()
    const room = roomFromPayload(share.payload)
    const check = room ? meetsBrief(briefFor(key), room) : null
    if (!check?.ok)
      throw createError({
        statusCode: 400,
        message:
          'This room does not fit the brief yet: ' +
          (check?.missing.join(', ') || 'room'),
      })
    await prisma.$transaction([
      prisma.abodeShare.updateMany({
        where: { userId: user.id, contestKey: key },
        data: { contestKey: null },
      }),
      prisma.abodeShare.update({
        where: { id: share.id },
        data: { contestKey: key, rating: 1000, matches: 0 },
      }),
    ])
    return { success: true, data: { shareId: share.id, key } }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
