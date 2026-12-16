import { defineEventHandler, setHeader } from 'h3'
import { avatarStorage, requireAvatarUser } from '~/server/utils/holodeckAvatar'
import { loadPlayerAvatar } from '~/utils/holodeck/playerAvatar'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const userId = await requireAvatarUser(event)
    const data = await loadPlayerAvatar(avatarStorage, userId)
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
