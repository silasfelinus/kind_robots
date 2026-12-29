import { createError, defineEventHandler } from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { getOptionalApiUser } from '../../utils/authGuard'
import { withholdMatureEntities } from '../../utils/matureArtRefs'
import {
  canViewWithMaturity,
  viewerShowsMature,
  viewablePackIds,
} from '../../utils/contentAccess'
import { characterBrowseSelect } from './selects'
import { forumBotBeliefPairs } from '~/utils/forumBotMind'

export default defineEventHandler(async (event) => {
  try {
    const id = event.context.params?.id ? Number(event.context.params.id) : null
    const auth = await getOptionalApiUser(event)
    const userId = auth?.user.id ?? null
    const isAdmin = auth?.isAdmin ?? false

    if (id !== null && (!Number.isInteger(id) || id <= 0)) {
      throw createError({
        statusCode: 400,
        message: 'Invalid ID. It must be a positive integer.',
      })
    }

    if (id !== null) {
      const data = await prisma.character.findUnique({ where: { id } })

      if (!data) {
        throw createError({
          statusCode: 404,
          message: `Character with ID ${id} not found.`,
        })
      }

      if (!(await canViewWithMaturity(data, null, auth?.user))) {
        throw createError({
          statusCode: auth ? 403 : 404,
          message: auth
            ? 'You do not have permission to view this Character.'
            : 'Character not found.',
        })
      }

      return {
        success: true,
        message: `Character with ID ${id} fetched successfully.`,
        data,
        statusCode: 200,
      }
    }

    const packIds = userId && !isAdmin ? await viewablePackIds(userId) : []
    const privacy = isAdmin
      ? undefined
      : userId
        ? {
            OR: [
              { isPublic: true },
              { userId },
              ...(packIds.length ? [{ packId: { in: packIds } }] : []),
            ],
          }
        : { isPublic: true }

    /*
     * Privacy was right; maturity was missing, so the catalog listed mature
     * Characters by name to a maturity-restricted account. Applied to an admin
     * too -- being an admin is not being an adult.
     */
    const matureFilter = !viewerShowsMature(auth?.user)
      ? { isMature: false }
      : undefined
    const where =
      privacy && matureFilter
        ? { AND: [privacy, matureFilter] }
        : (privacy ?? matureFilter)

    // The complete catalog is text-first/card-first. Long-form Character detail
    // is loaded explicitly from /api/characters/:id when a caller opens,
    // selects, edits, clones, or stages a Character.
    const rows = await prisma.character.findMany({
      where,
      select: { ...characterBrowseSelect, philosophies: true },
      orderBy: { name: 'asc' },
    })
    // Only what a belief is called: a card has no room for more.
    const data = rows.map(({ philosophies, ...row }) => ({
      ...row,
      beliefs: forumBotBeliefPairs(philosophies).map(({ name }) => name),
    }))

    return {
      success: true,
      message: 'All viewable character browse records fetched successfully.',
      data: await withholdMatureEntities(data, !viewerShowsMature(auth?.user)),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
