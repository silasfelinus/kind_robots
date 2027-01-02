import {
  createError,
  defineEventHandler,
  getHeader,
  getQuery,
  setHeader,
} from 'h3'
import { getOptionalApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { userHasRole } from '~/server/utils/authUser'
import prisma from '~/server/utils/prisma'
import {
  DECK_CATALOG_PAGE_SIZE,
  deckCatalogFilter,
  deckCatalogPage,
  parseDeckCatalogQuery,
} from '~/server/utils/holodeckDeckCatalog'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const query = parseDeckCatalogQuery(getQuery(event))
    if (!query)
      throw createError({
        statusCode: 400,
        message: 'Invalid card catalog request.',
      })

    let actorId: number | null = null
    if (getHeader(event, 'authorization') !== undefined) {
      const auth = await getOptionalApiUser(event)
      if (!auth)
        throw createError({ statusCode: 401, message: 'Invalid session.' })
      if (
        auth.kind !== 'jwt' ||
        auth.isServerKey ||
        !auth.user.isActive ||
        auth.user.isRestricted ||
        auth.user.isGuest ||
        auth.user.id === 10 ||
        (!auth.isAdmin && !userHasRole(auth.user, 'FAMILY'))
      )
        throw createError({
          statusCode: 403,
          message: 'Personal Holodeck session required.',
        })

      actorId = auth.user.id
    }

    // Never select source text, notes, user metadata, prompts, or asset paths.
    // The canonical tables and their visibility columns remain the authority.
    const where = deckCatalogFilter(actorId, query.after)
    const orderBy = { id: 'asc' as const }
    const take = DECK_CATALOG_PAGE_SIZE + 1
    const rows =
      query.source === 'bots'
        ? (
            await prisma.bot.findMany({
              where,
              orderBy,
              take,
              select: { id: true, name: true },
            })
          ).map(({ id, name }) => ({ id, label: name }))
        : query.source === 'dream-locations'
          ? (
              await prisma.dream.findMany({
                where: { ...where, dreamType: 'LOCATION' },
                orderBy,
                take,
                select: { id: true, title: true },
              })
            ).map(({ id, title }) => ({ id, label: title }))
          : (
              await prisma.scenario.findMany({
                where,
                orderBy,
                take,
                select: { id: true, title: true },
              })
            ).map(({ id, title }) => ({ id, label: title }))
    return { success: true, data: deckCatalogPage(rows, query.source, actorId) }
  } catch (error) {
    const statusCode = errorHandler(error).statusCode || 500
    event.node.res.statusCode = statusCode
    return { success: false, message: 'Card catalog unavailable.', statusCode }
  }
})
