import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { reconcileChaosAchievementRecords } from '~/server/utils/checkmateChaosAchievementRecords'
import {
  executeCollectionCommand,
  parseCollectionRequest,
} from '~/server/utils/checkmateChaosCollection'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    if (user.isGuest || user.id === 10) {
      throw createError({
        statusCode: 401,
        message: 'Sign in to collect cards.',
      })
    }
    const data = await executeCollectionCommand(
      prisma.arcadeCabinetSave,
      user.id,
      parseCollectionRequest(await readBody(event)),
    )
    if (data.claimedAwards.length) await reconcileChaosAchievementRecords(user)
    return { success: true, data }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
