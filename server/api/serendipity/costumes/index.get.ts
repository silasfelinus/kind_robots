import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { MESH_SHOWCASE_SELECT } from '~/server/utils/meshShowcase'
import { MESH3D_FINGERPRINT_PREFIX } from '~/utils/mesh3dArtJob'
import {
  costumeCandidate,
  eidoverseCostumeSources,
  starterCostumeSources,
  requireCostumeAdmin,
} from '~/server/utils/costumeCatalog'

const PAGE_SIZE = 48

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireCostumeAdmin(event)
    const raw = getQuery(event).cursor
    const cursor = raw === undefined ? null : Number(raw)
    if (
      cursor !== null &&
      (!Number.isSafeInteger(cursor) || cursor < 1 || typeof raw !== 'string')
    )
      throw createError({ statusCode: 400, message: 'Invalid catalog cursor.' })
    const jobs = await prisma.artJob.findMany({
      where: {
        projectSlug: 'holodeck',
        status: 'DONE',
        artImageId: null,
        attemptFingerprint: { startsWith: MESH3D_FINGERPRINT_PREFIX },
        ...(cursor === null ? {} : { id: { lt: cursor } }),
      },
      orderBy: { id: 'desc' },
      take: PAGE_SIZE + 1,
      select: MESH_SHOWCASE_SELECT,
    })
    const page = jobs.slice(0, PAGE_SIZE)
    return {
      success: true,
      data: {
        candidates: page.flatMap((job) => {
          const candidate = costumeCandidate(job)
          return candidate ? [candidate] : []
        }),
        nextCursor: jobs.length > PAGE_SIZE ? page.at(-1)!.id : null,
        eidoverse: eidoverseCostumeSources,
        starter: starterCostumeSources,
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
