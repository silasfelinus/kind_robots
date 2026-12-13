import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setHeader,
} from 'h3'
import prisma from '~/server/utils/prisma'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { loadOwnedDreamArtSet } from '~/server/utils/dreamArtSetDispatch'
import { dailyDreamRequestId } from '~/server/utils/dailyDreamWorkerInput'
import { errorHandler } from '~/server/utils/error'

/** A destination gallery is narrower than a reference gallery: even an
 * administrator must own it, with the exact frozen set visibility. */
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const id = dailyDreamRequestId(getRouterParam(event, 'id'))
    const { row } = await loadOwnedDreamArtSet(id, auth)
    const query = getQuery(event)
    const type = query.type
    const term = query.search ?? ''
    const after = Number(query.after ?? 0)
    if (
      typeof term !== 'string' ||
      term.length > 80 ||
      !Number.isSafeInteger(after) ||
      after < 0 ||
      after > 2147483647
    )
      throw createError({ statusCode: 400, message: 'Invalid gallery search.' })
    const where = {
      id: { gt: after },
      userId: auth.user.id,
      isActive: true,
      isPublic: row.isPublic,
      isMature: row.isMature,
    }
    const paging = { orderBy: { id: 'asc' as const }, take: 26 }
    const title = { contains: term.trim() }
    let rows: { id: number; label: string; artCollectionId?: number | null }[]
    switch (type) {
      case 'character':
        rows = (
          await prisma.character.findMany({
            where: { ...where, name: title },
            ...paging,
            select: { id: true, name: true },
          })
        ).map((r) => ({ id: r.id, label: r.name }))
        break
      case 'scenario':
        rows = (
          await prisma.scenario.findMany({
            where: { ...where, title },
            ...paging,
            select: { id: true, title: true },
          })
        ).map((r) => ({ id: r.id, label: r.title }))
        break
      case 'reward':
        rows = (
          await prisma.reward.findMany({
            where: { ...where, name: title },
            ...paging,
            select: { id: true, name: true },
          })
        ).map((r) => ({ id: r.id, label: r.name }))
        break
      case 'dream':
      case 'location':
        rows = (
          await prisma.dream.findMany({
            where: {
              ...where,
              title,
              ...(type === 'location'
                ? { dreamType: 'LOCATION' as const }
                : {}),
            },
            ...paging,
            select: { id: true, title: true, artCollectionId: true },
          })
        ).map((r) => ({
          id: r.id,
          label: r.title,
          artCollectionId: r.artCollectionId,
        }))
        break
      case 'bot':
        rows = (
          await prisma.bot.findMany({
            where: { ...where, name: title },
            ...paging,
            select: { id: true, name: true },
          })
        ).map((r) => ({ id: r.id, label: r.name }))
        break
      case 'project':
        rows = (
          await prisma.project.findMany({
            where: { ...where, title },
            ...paging,
            select: { id: true, title: true, artCollectionId: true },
          })
        ).map((r) => ({
          id: r.id,
          label: r.title,
          artCollectionId: r.artCollectionId,
        }))
        break
      case 'facet':
        rows = (
          await prisma.facet.findMany({
            where: { ...where, title },
            ...paging,
            select: { id: true, title: true, artCollectionId: true },
          })
        ).map((r) => ({
          id: r.id,
          label: r.title,
          artCollectionId: r.artCollectionId,
        }))
        break
      case 'resource':
        rows = (
          await prisma.resource.findMany({
            where: { ...where, name: title },
            ...paging,
            select: { id: true, name: true },
          })
        ).map((r) => ({ id: r.id, label: r.name }))
        break
      default:
        throw createError({ statusCode: 400, message: 'Invalid gallery type.' })
    }
    const page = rows.slice(0, 25)
    const collections = await prisma.artCollection.findMany({
      where: {
        id: {
          in: page.flatMap((r) =>
            r.artCollectionId ? [r.artCollectionId] : [],
          ),
        },
        userId: auth.user.id,
        isActive: true,
        isPublic: row.isPublic,
        isMature: row.isMature,
      },
      select: { id: true },
    })
    const allowed = new Set(collections.map((r) => r.id))
    const items = page
      .filter((r) => !r.artCollectionId || allowed.has(r.artCollectionId))
      .map(({ id, label }) => ({ id, label }))
    return {
      success: true,
      data: {
        items,
        nextAfter: rows.length > 25 ? (page[24]?.id ?? null) : null,
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
