import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import {
  viewerShowsMature,
  visibilityWhere,
} from '~/server/utils/contentAccess'
import { detectCheckpointFamily } from '~/utils/artGeneratorPresets'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const query = getQuery(event)
    const mature = query.mature === 'true'
    const publicOnly = query.public === 'true'
    if (mature && !viewerShowsMature(auth.user))
      throw createError({
        statusCode: 403,
        message: 'Mature checkpoints unavailable.',
      })
    const after = Number(query.after ?? 0)
    if (!Number.isSafeInteger(after) || after < 0 || after > 2147483647)
      throw createError({
        statusCode: 400,
        message: 'Invalid checkpoint cursor.',
      })
    const visibility = await visibilityWhere(
      auth.user,
      { isPublic: true, isMature: true, grantSubject: 'RESOURCE' },
      auth.isAdmin,
      mature,
    )
    const rows = await prisma.resource.findMany({
      where: {
        AND: [
          visibility,
          {
            id: { gt: after },
            isActive: true,
            resourceType: 'CHECKPOINT',
            localPath: { not: null },
            ...(publicOnly ? { isPublic: true } : {}),
            ...(mature ? {} : { isMature: false }),
          },
        ],
      },
      orderBy: { id: 'asc' },
      take: 51,
      select: {
        id: true,
        name: true,
        customLabel: true,
        generation: true,
        localPath: true,
      },
    })
    const items = rows.slice(0, 50).flatMap((row) => {
      const family = detectCheckpointFamily(row)
      if (
        !row.localPath?.trim() ||
        !['sdxl', 'sdxl-distilled', 'pony', 'illustrious', 'sd15'].includes(
          family,
        )
      )
        return []
      return [{ id: row.id, label: row.customLabel || row.name, family }]
    })
    return {
      success: true,
      data: {
        items,
        nextAfter: rows.length > 50 ? (rows[49]?.id ?? null) : null,
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
