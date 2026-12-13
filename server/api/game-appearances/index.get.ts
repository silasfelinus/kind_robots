// GET /api/game-appearances?entityType=character&entityId=110
// Lists the Play games one resource appears in. A resource the viewer cannot
// see answers with an empty list, so the route never confirms a private row.
import { createError, defineEventHandler, getQuery } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { getOptionalApiUser } from '~/server/utils/authGuard'
import {
  canViewGameAppearanceSubject,
  gameAppearanceSelect,
  loadGameAppearanceSubject,
} from '~/server/utils/gameAppearance'
import { isGameAppearanceEntityType } from '~/utils/gameRegistry'

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event)
    const entityType = String(query.entityType ?? '')
    const entityId = Number(query.entityId)

    if (!isGameAppearanceEntityType(entityType)) {
      throw createError({
        statusCode: 400,
        message: 'entityType must be a resource type that can join a game.',
      })
    }
    if (!Number.isInteger(entityId) || entityId <= 0) {
      throw createError({
        statusCode: 400,
        message: 'entityId must be a positive integer.',
      })
    }

    const [subject, viewer] = await Promise.all([
      loadGameAppearanceSubject(entityType, entityId),
      getOptionalApiUser(event),
    ])

    const visible = subject && canViewGameAppearanceSubject(subject, viewer)
    const data = visible
      ? await prisma.gameAppearance.findMany({
          where: { entityType, entityId },
          select: gameAppearanceSelect,
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: 200,
        })
      : []

    event.node.res.statusCode = 200
    return {
      success: true,
      message: 'Game appearances fetched.',
      data,
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode ?? 500
    event.node.res.statusCode = statusCode
    return { ...handled, statusCode }
  }
})
