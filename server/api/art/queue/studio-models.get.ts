import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import { requireChatMeshAdmin } from '~/server/utils/chatMeshAvailability'
import { effectiveShowMature } from '~/server/utils/contentAccess'
import { errorHandler } from '~/server/utils/error'
import {
  MESH_NOT_DELETED,
  MESH_SHOWCASE_SELECT,
  meshShowcaseItem,
} from '~/server/utils/meshShowcase'
import prisma from '~/server/utils/prisma'
import { MESH3D_FINGERPRINT_PREFIX } from '~/utils/mesh3dArtJob'

const PAGE = 24

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireChatMeshAdmin(event)
    const showMature = effectiveShowMature(user)
    const raw = getQuery(event).before
    if (
      raw !== undefined &&
      (typeof raw !== 'string' ||
        !/^[1-9]\d{0,9}$/.test(raw) ||
        Number(raw) > 2_147_483_647)
    )
      throw createError({ statusCode: 400, message: 'Invalid model page.' })
    const rows = await prisma.artJob.findMany({
      where: {
        ...MESH_NOT_DELETED,
        projectSlug: 'holodeck',
        userId: user.id,
        status: 'DONE',
        artImageId: null,
        attemptFingerprint: { startsWith: MESH3D_FINGERPRINT_PREFIX },
        ...(!showMature ? { payload: { contains: '"isMature":false' } } : {}),
        ...(raw ? { id: { lt: Number(raw) } } : {}),
      },
      orderBy: { id: 'desc' },
      take: PAGE + 1,
      select: MESH_SHOWCASE_SELECT,
    })
    const page = rows.slice(0, PAGE)
    const items = page.flatMap((row) => {
      const item = meshShowcaseItem(row)
      if (!item || (item.isMature && !showMature)) return []
      return [
        {
          jobId: item.jobId,
          title: item.catalog?.title || 'Generated model #' + item.jobId,
          profile: item.profile,
          isMature: item.isMature,
          isPublic: Boolean(item.catalog?.isPublic) && !item.isMature,
        },
      ]
    })
    return {
      success: true,
      data: {
        items,
        nextCursor: rows.length > PAGE ? (page.at(-1)?.id ?? null) : null,
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
