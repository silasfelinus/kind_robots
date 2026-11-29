import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { isMaturityRestricted } from '~/server/utils/contentAccess'
import { SHARE_SELECT, shareCards } from '~/server/utils/bespokeAbodeShares'
import { ABODE_THEME_MAP } from '~/utils/bespokeAbode/catalog'
import {
  SHARES_PER_DAY,
  SHARE_PAYLOAD_MAX,
  cleanShareTitle,
} from '~/utils/bespokeAbode/community'
import { parseRoom } from '~/utils/bespokeAbode/save'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    if (user.isGuest || user.id === 10)
      throw createError({
        statusCode: 401,
        message: 'Sign in to share rooms to the gallery.',
      })
    const raw: unknown = await readBody(event)
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
      throw createError({ statusCode: 400, message: 'Invalid share.' })
    const input = raw as { title?: unknown; room?: unknown }
    const room = parseRoom(input.room)
    if (!room || !room.items.length)
      throw createError({
        statusCode: 400,
        message: 'Place at least one piece before sharing.',
      })
    const payload = JSON.stringify(room)
    if (payload.length > SHARE_PAYLOAD_MAX)
      throw createError({ statusCode: 413, message: 'This room is too big.' })
    const since = new Date(Date.now() - 86400000)
    const recent = await prisma.abodeShare.count({
      where: { userId: user.id, createdAt: { gte: since } },
    })
    if (recent >= SHARES_PER_DAY)
      throw createError({
        statusCode: 429,
        message: 'That is plenty of sharing for today. Try again tomorrow.',
      })
    const fallback = ABODE_THEME_MAP[room.theme].title
    const title = isMaturityRestricted(user)
      ? fallback
      : cleanShareTitle(input.title, room.name || fallback)
    const created = await prisma.abodeShare.create({
      data: {
        userId: user.id,
        title,
        theme: room.theme,
        pieces: room.items.length,
        payload,
      },
      select: SHARE_SELECT,
    })
    const [card] = await shareCards([created], user.id)
    return { success: true, data: card }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
