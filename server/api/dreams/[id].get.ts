// /server/api/dreams/[id].get.ts
import { defineEventHandler, createError } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { getOptionalApiUser } from '@/server/utils/authGuard'
import {
  existsActiveGrant,
  viewerShowsMature,
} from '@/server/utils/contentAccess'
import { withholdMatureEntities } from '@/server/utils/matureArtRefs'
import { assertDreamAccess, dreamInclude, getDreamId } from './index'

export default defineEventHandler(async (event) => {
  let id = 0

  try {
    id = getDreamId(event)

    const auth = await getOptionalApiUser(event)
    const user = auth?.user ?? null
    const userId = user?.id ?? null
    const userRole = user?.Role ?? null
    const isAdmin = auth?.isAdmin ?? false

    const data = await prisma.dream.findUnique({
      where: { id },
      include: dreamInclude,
    })

    if (!data) {
      throw createError({
        statusCode: 404,
        message: `Dream with ID ${id} not found.`,
      })
    }

    try {
      assertDreamAccess({
        dream: data,
        userId,
        userRole,
        isAdmin,
        action: 'view',
      })
    } catch (accessError) {
      // Not the owner, not admin, not public -- last chance is an active
      // PACK Grant on this Dream's packId (digital-storefront/t-004: DLC
      // catalog wiring). Only checked once assertDreamAccess has already
      // ruled out every other path, so its own error/message stays the
      // fallback for every case this doesn't cover.
      const packGranted =
        data.packId != null &&
        userId != null &&
        (await existsActiveGrant(userId, 'PACK', data.packId))
      if (!packGranted) throw accessError
    }

    /*
     * assertDreamAccess answers privacy (owner, admin, public) and the Pack
     * grant answers purchase, but neither says anything about maturity -- so a
     * CHILD account could read a mature Dream straight off its id. Checked
     * after access, and it applies to an admin too: a CHILD who also holds
     * ADMIN is still a child.
     */
    if (data.isMature && !viewerShowsMature(user)) {
      throw createError({
        statusCode: 404,
        message: `Dream with ID ${id} not found.`,
      })
    }

    event.node.res.statusCode = 200

    return {
      success: true,
      message: 'Dream fetched successfully.',
      data: await withholdMatureEntities(data, !viewerShowsMature(user)),
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500

    event.node.res.statusCode = statusCode

    return {
      success: false,
      message: handled.message || `Failed to fetch Dream with ID ${id}.`,
      data: null,
      statusCode,
    }
  }
})
