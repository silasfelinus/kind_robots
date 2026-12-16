import { defineEventHandler, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAvatarUser } from '~/server/utils/holodeckAvatar'
import { defaultAvatar, parseAvatar } from '~/utils/holodeck/playerAvatar'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const userId = await requireAvatarUser(event)
    const row = await prisma.holodeckPlayerAvatar.findUnique({
      where: { userId },
      select: { revision: true, payload: true },
    })
    const data = row
      ? parseAvatar({
          version: 1,
          revision: row.revision,
          appearance: JSON.parse(row.payload),
        })
      : defaultAvatar()
    return { success: true, data }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message: 'Player avatar could not be loaded.',
      statusCode: event.node.res.statusCode,
    }
  }
})
