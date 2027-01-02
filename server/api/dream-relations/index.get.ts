// GET /api/dream-relations — list DreamRelation edges, optionally filtered.
// Query: dreamId (either side), fromDreamId, toDreamId, relationType.
import { defineEventHandler, getQuery } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireApiUser } from '~/server/utils/authGuard'
import { visibilityWhere } from '~/server/utils/contentAccess'
import {
  buildDreamRelationListWhere,
  dreamRelationSelect,
  type DreamRelationListQuery,
} from './index'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireApiUser(event)
    const query = getQuery<DreamRelationListQuery>(event)
    const dreamVisibility = (await visibilityWhere(
      auth.user,
      { isPublic: true, isMature: true, packGated: true },
      auth.isAdmin,
    )) as Prisma.DreamWhereInput
    const where = buildDreamRelationListWhere(query, dreamVisibility)

    const relations = await prisma.dreamRelation.findMany({
      where,
      select: dreamRelationSelect,
      orderBy: { createdAt: 'desc' },
      take: 200,
    })

    event.node.res.statusCode = 200
    return {
      success: true,
      message: 'Dream relations fetched successfully.',
      data: relations,
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode ?? 500
    event.node.res.statusCode = statusCode
    return { ...handled, statusCode }
  }
})
