import { defineEventHandler, getQuery } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireApiUser } from '~/server/utils/authGuard'
import { hybridizerFusionCards } from '~/server/utils/hybridizerGallery'

// The signed-in player's own gallery: every fusion they asked for, the most
// recently requested or finished first.
export default defineEventHandler(async (event) => {
  try {
    const auth = await requireApiUser(event)
    const query = getQuery(event)
    const take = Math.min(200, Math.max(1, Number(query.take) || 50))
    const skip = Math.max(0, Math.floor(Number(query.skip) || 0))
    const search =
      typeof query.search === 'string' ? query.search.trim().slice(0, 100) : ''
    const visible = {
      OR: [{ isPublic: true }, { creatorUserId: auth.user.id }],
      ...(search ? { title: { contains: search } } : {}),
    }
    const requests = await prisma.hybridizerRequest.findMany({
      where: { userId: auth.user.id },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      select: { fusionId: true },
    })
    const order = requests.map((request) => request.fusionId)
    const fusions = order.length
      ? await prisma.hybridizerFusion.findMany({
          where: { AND: [{ id: { in: order } }, visible] },
        })
      : []
    const byId = new Map(fusions.map((fusion) => [fusion.id, fusion]))
    const ordered = order.flatMap((id) => byId.get(id) ?? [])
    const page = ordered.slice(skip, skip + take)
    const ready = ordered.filter(
      (fusion) => fusion.status === 'READY' && fusion.artImageId,
    ).length
    const rendering = ordered.filter((fusion) =>
      ['QUEUED', 'RENDERING', 'DELIVERING'].includes(fusion.status),
    ).length
    return {
      success: true,
      meta: {
        total: ordered.length,
        filteredTotal: ordered.length,
        ready,
        rendering,
      },
      data: await hybridizerFusionCards(event, page, auth.user.id),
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
