import { defineEventHandler, getQuery } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { getOptionalApiUser } from '~/server/utils/authGuard'
import { hybridizerArtFirstPage } from '~/server/utils/hybridizerArt'
import { hybridizerFusionCards } from '~/server/utils/hybridizerGallery'
import type {
  HybridizerFusion,
  Prisma,
} from '~/prisma/generated/prisma/client'

export default defineEventHandler(async (event) => {
  try {
    const auth = await getOptionalApiUser(event)
    const query = getQuery(event)
    const take = Math.min(1000, Math.max(1, Number(query.take) || 50))
    const skip = Math.max(0, Math.floor(Number(query.skip) || 0))
    const visibility: Prisma.HybridizerFusionWhereInput = auth
      ? { OR: [{ isPublic: true }, { creatorUserId: auth.user.id }] }
      : { isPublic: true }
    const recent = query.sort === 'recent'
    const status = recent
      ? 'READY'
      : typeof query.status === 'string'
        ? query.status
        : 'ALL'
    const search =
      typeof query.search === 'string' ? query.search.trim().slice(0, 100) : ''
    const ids =
      typeof query.ids === 'string'
        ? [
            ...new Set(
              query.ids.split(',').filter((id) => /^[a-f0-9]{64}$/.test(id)),
            ),
          ].slice(0, 100)
        : null
    const maxDepth = Number(query.maxDepth)
    const filters: Prisma.HybridizerFusionWhereInput[] = [visibility]
    if (status === 'READY')
      filters.push({ status: 'READY', artImageId: { not: null } })
    else if (status === 'IN_PROGRESS')
      filters.push({ status: { in: ['QUEUED', 'RENDERING', 'DELIVERING'] } })
    else if (status === 'OTHER')
      filters.push({
        OR: [
          { status: { notIn: ['READY', 'QUEUED', 'RENDERING', 'DELIVERING'] } },
          { status: 'READY', artImageId: null },
        ],
      })
    if (search) filters.push({ title: { contains: search } })
    if (ids !== null) filters.push({ id: { in: ids } })
    if (
      query.maxDepth !== undefined &&
      Number.isInteger(maxDepth) &&
      maxDepth >= 0 &&
      maxDepth <= 4
    )
      filters.push({ depth: { lte: maxDepth } })
    const where: Prisma.HybridizerFusionWhereInput = { AND: filters }
    const illustratedWhere: Prisma.HybridizerFusionWhereInput = {
      AND: [...filters, { artImageId: { not: null } }],
    }
    const artlessWhere: Prisma.HybridizerFusionWhereInput = {
      AND: [...filters, { artImageId: null }],
    }
    // Recently painted first: a fusion's updatedAt moves when its newest
    // render is delivered, so the recent sort is the lab's generation feed.
    async function pageRecords(): Promise<HybridizerFusion[]> {
      if (recent)
        return prisma.hybridizerFusion.findMany({
          where: illustratedWhere,
          orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
          skip,
          take,
        })
      const page = hybridizerArtFirstPage(
        await prisma.hybridizerFusion.count({ where: illustratedWhere }),
        skip,
        take,
      )
      const pageOf = (
        slice: (typeof page)['illustrated'],
        sliceWhere: Prisma.HybridizerFusionWhereInput,
      ) =>
        slice
          ? prisma.hybridizerFusion.findMany({
              where: sliceWhere,
              orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
              ...slice,
            })
          : Promise.resolve([])
      const [illustrated, artless] = await Promise.all([
        pageOf(page.illustrated, illustratedWhere),
        pageOf(page.artless, artlessWhere),
      ])
      return [...illustrated, ...artless]
    }
    const [records, grouped, filteredTotal] = await Promise.all([
      pageRecords(),
      prisma.hybridizerFusion.groupBy({
        by: ['status'],
        where: visibility,
        _count: { _all: true },
      }),
      prisma.hybridizerFusion.count({ where }),
    ])
    const countFor = (status: string) =>
      grouped.find((item) => item.status === status)?._count._all ?? 0
    const total = grouped.reduce((sum, item) => sum + item._count._all, 0)
    const stats = {
      total,
      filteredTotal,
      ready: countFor('READY'),
      rendering:
        countFor('QUEUED') + countFor('RENDERING') + countFor('DELIVERING'),
    }

    return {
      success: true,
      meta: stats,
      data: await hybridizerFusionCards(event, records, auth?.user.id),
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode ?? 500
    return {
      success: false,
      message: handled.message,
      statusCode: event.node.res.statusCode,
    }
  }
})
