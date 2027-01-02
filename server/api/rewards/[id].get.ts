// /server/api/rewards/[id].get.ts
import { defineEventHandler, createError } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import { fetchRewardById } from './index'
import { errorHandler } from '../../utils/error'
import { getOptionalApiUser } from '../../utils/authGuard'
import {
  canView,
  viewerShowsMature,
  visibilityWhere,
} from '../../utils/contentAccess'
import { withholdMatureEntities } from '../../utils/matureArtRefs'

export default defineEventHandler(async (event) => {
  const id = Number(event.context.params?.id)

  try {
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({
        statusCode: 400,
        message: 'Invalid ID format. ID must be a positive integer.',
      })
    }

    const auth = await getOptionalApiUser(event)
    const hideMature = !viewerShowsMature(auth?.user)
    const privacyWhere = await visibilityWhere(
      auth?.user,
      { isPublic: true, isMature: false, packGated: true },
      auth?.isAdmin ?? false,
    )
    const relationWhere = hideMature
      ? Object.keys(privacyWhere).length
        ? { AND: [privacyWhere, { isMature: false }] }
        : { isMature: false }
      : privacyWhere

    const data = await fetchRewardById(id, {
      characterWhere: relationWhere as Prisma.CharacterWhereInput,
      dreamWhere: relationWhere as Prisma.DreamWhereInput,
    })

    if (!data) {
      throw createError({
        statusCode: 404,
        message: 'Reward not found.',
      })
    }

    if (!(await canView(data, null, auth?.user))) {
      throw createError({
        statusCode: auth ? 403 : 404,
        message: auth
          ? 'You do not have permission to view this Reward.'
          : 'Reward not found.',
      })
    }

    event.node.res.statusCode = 200

    const shown = await withholdMatureEntities(data, hideMature)

    return {
      success: true,
      data: shown,
      reward: shown,
      statusCode: 200,
    }
  } catch (error: unknown) {
    const { message, statusCode } = errorHandler(error)

    event.node.res.statusCode = statusCode || 500

    return {
      success: false,
      message: message || 'Failed to fetch the reward.',
      statusCode: event.node.res.statusCode,
    }
  }
})
