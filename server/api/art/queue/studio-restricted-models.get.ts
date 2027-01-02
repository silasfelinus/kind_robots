import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import { parseArtJobPayload } from '~/server/utils/artJobPayload'
import { requireChatMeshAdmin } from '~/server/utils/chatMeshAvailability'
import { errorHandler } from '~/server/utils/error'
import { meshRigEntry } from '~/server/utils/meshyRig'
import {
  MESH_NOT_DELETED,
  MESH_SHOWCASE_SELECT,
  mayReviewMesh,
  meshShowcaseItem,
} from '~/server/utils/meshShowcase'
import prisma from '~/server/utils/prisma'
import { MESH3D_FINGERPRINT_PREFIX } from '~/utils/mesh3dArtJob'

const PAGE = 24

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatMeshAdmin(event)
    const owner = auth.user.id
    if (!mayReviewMesh(auth, owner, true))
      throw createError({
        statusCode: 404,
        message: 'Private shelf unavailable.',
      })
    const before = getQuery(event).before
    if (
      before !== undefined &&
      (typeof before !== 'string' ||
        !/^[1-9]\d{0,9}$/.test(before) ||
        Number(before) > 2_147_483_647)
    )
      throw createError({ statusCode: 400, message: 'Invalid model page.' })
    const rows = await prisma.artJob.findMany({
      where: {
        ...MESH_NOT_DELETED,
        userId: owner,
        projectSlug: 'holodeck',
        status: 'DONE',
        artImageId: null,
        attemptFingerprint: { startsWith: MESH3D_FINGERPRINT_PREFIX },
        payload: { contains: '"isMature":true' },
        ...(before ? { id: { lt: Number(before) } } : {}),
      },
      orderBy: { id: 'desc' },
      take: PAGE + 1,
      select: MESH_SHOWCASE_SELECT,
    })
    const latest = await requireChatMeshAdmin(event)
    if (!mayReviewMesh(latest, owner, true))
      throw createError({
        statusCode: 404,
        message: 'Private shelf unavailable.',
      })
    const page = rows.slice(0, PAGE)
    const items = page.flatMap((row) => {
      const item = meshShowcaseItem(row)
      const fields = parseArtJobPayload(row.payload) as {
        save?: { isMature?: boolean }
        meshRig?: unknown
      } | null
      if (
        row.userId !== owner ||
        !item?.isMature ||
        fields?.save?.isMature !== true ||
        item.catalog?.isPublic
      )
        return []
      return [
        {
          jobId: item.jobId,
          title: item.catalog?.title || 'Private model #' + item.jobId,
          profile: item.profile,
          rigRecorded: Boolean(
            meshRigEntry(fields.meshRig, item.sha256)?.taskId,
          ),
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
