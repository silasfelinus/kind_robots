import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAvatarUser } from '~/server/utils/holodeckAvatar'
import { parseAvatarUpdate } from '~/utils/holodeck/playerAvatar'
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
    const { baseRevision, appearance } = input
    const payload = JSON.stringify(appearance)
    const revision = baseRevision + 1
    if (baseRevision === 0) {
      await prisma.holodeckPlayerAvatar.create({
        data: { userId, revision, payload },
      })
    } else {
      const result = await prisma.holodeckPlayerAvatar.updateMany({
        where: { userId, revision: baseRevision },
        data: { revision, payload },
      })
      if (result.count !== 1)
        throw createError({
          statusCode: 409,
          message: 'Avatar changed on another device. Reload before saving.',
        })
    }
    return { success: true, data: { version: 1, revision, appearance } }
  } catch (error) {
    const code = (error as { code?: string } | null)?.code
    if (code === 'P2002') {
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
      message: failure.statusCode === 409 ? failure.message : 'Avatar not saved.',
      statusCode: event.node.res.statusCode,
    }
  }
})
