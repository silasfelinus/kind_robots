import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import { avatarStorage, requireAvatarUser } from '~/server/utils/holodeckAvatar'
import {
  AvatarConflict,
  parseAvatarUpdate,
  savePlayerAvatar,
} from '~/utils/holodeck/playerAvatar'
import { errorHandler } from '~/server/utils/error'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const userId = await requireAvatarUser(event)
    let input: ReturnType<typeof parseAvatarUpdate>
    try {
      input = parseAvatarUpdate(await readBody(event))
    } catch {
      throw createError({ statusCode: 400, message: 'Invalid avatar update.' })
    }
    const data = await savePlayerAvatar(avatarStorage, userId, input)
    return { success: true, data }
  } catch (error) {
    if (error instanceof AvatarConflict) {
      event.node.res.statusCode = 409
      return {
        success: false,
        message: 'Avatar changed on another device. Reload before saving.',
        statusCode: 409,
      }
    }
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message: 'Avatar not saved.',
      statusCode: event.node.res.statusCode,
    }
  }
})
