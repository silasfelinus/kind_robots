import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  isPublicMesh,
  MESH_NOT_DELETED,
  MESH_SHOWCASE_SELECT,
  meshShowcaseItem,
} from '~/server/utils/meshShowcase'
import { MESH3D_FINGERPRINT_PREFIX } from '~/utils/mesh3dArtJob'

const PAGE = 24
const MAX_BYTES = 16 * 1024 * 1024

function positiveId(value: unknown, label: string) {
  if (typeof value !== 'string' || !/^[1-9]\d{0,9}$/.test(value))
    throw createError({ statusCode: 400, message: `Invalid mesh ${label}.` })
  return Number(value)
}

// A bounded window of the existing reviewed public runtime catalogue. Converted
// private packs stay in the entitled Unreal media library and must not leak here.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireAdminApiUser(event)
    const query = getQuery(event)
    if (
      Object.keys(query).some((key) => key !== 'before' && key !== 'id') ||
      (query.before !== undefined && query.id !== undefined)
    )
      throw createError({ statusCode: 400, message: 'Invalid mesh query.' })
    const id =
      query.id === undefined ? undefined : positiveId(query.id, 'identifier')
    const before =
      query.before === undefined
        ? undefined
        : positiveId(query.before, 'catalogue position')
    const jobs = await prisma.artJob.findMany({
      where: {
        projectSlug: 'holodeck',
        status: 'DONE',
        artImageId: null,
        ...MESH_NOT_DELETED,
        attemptFingerprint: { startsWith: MESH3D_FINGERPRINT_PREFIX },
        ...(id !== undefined
          ? { id }
          : before !== undefined
            ? { id: { lt: before } }
            : {}),
      },
      orderBy: { id: 'desc' },
      take: id === undefined ? PAGE + 1 : 1,
      select: MESH_SHOWCASE_SELECT,
    })
    const window = jobs.slice(0, PAGE)
    const data = window.flatMap((job) => {
      const item = meshShowcaseItem(job)
      if (
        !item?.catalog ||
        !isPublicMesh(item) ||
        !item.runtime ||
        item.runtime.bytes > MAX_BYTES ||
        item.runtime.triangles > 10000
      )
        return []
      return [
        {
          id: item.jobId,
          title: item.catalog.title,
          runtime: {
            bytes: item.runtime.bytes,
            sha256: item.runtime.sha256,
            triangles: item.runtime.triangles,
          },
        },
      ]
    })
    return {
      success: true,
      data,
      next: jobs.length > PAGE ? window.at(-1)!.id : null,
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
