import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import {
  importedMeshStorage,
  MESH_IMPORT_PREFIX,
} from '~/server/utils/meshImportReceipt'
import { privateStudioStage } from '~/server/utils/studioPrivateStage'
import { studioUploadRoot } from '~/server/utils/studioPrivateStageWriter'
import { MESH_NOT_DELETED } from '~/server/utils/meshShowcase'
import {
  inspectStudioImport,
  STUDIO_IMPORT_SELECT,
  studioImportCursor,
} from '~/server/utils/studioMeshImport'

const PAGE = 20

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireHumanApiUser(event)
  if (!auth.isAdmin || auth.kind !== 'jwt')
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin access required.',
    })
  const params = getQuery(event)
  const before = studioImportCursor(params.before)
  if (
    (params.before !== undefined && before === null) ||
    (params.q !== undefined &&
      (typeof params.q !== 'string' || params.q.length > 80))
  )
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid import filter.',
    })
  const storage = importedMeshStorage()
  const readPrivate = privateStudioStage()
  if (!storage && !readPrivate)
    throw createError({
      statusCode: 503,
      statusMessage: 'Import storage unavailable.',
    })
  const rows = await prisma.artJob.findMany({
    where: {
      ...MESH_NOT_DELETED,
      userId: auth.user.id,
      projectSlug: 'holodeck',
      engine: 'CUSTOM',
      status: 'DONE',
      artImageId: null,
      attemptFingerprint: { startsWith: MESH_IMPORT_PREFIX },
      ...(before === null ? {} : { id: { lt: before } }),
    },
    orderBy: { id: 'desc' },
    take: PAGE + 1,
    select: STUDIO_IMPORT_SELECT,
  })
  const query =
    typeof params.q === 'string' ? params.q.trim().toLowerCase() : undefined
  const items = []
  for (const row of rows.slice(0, PAGE)) {
    const found = await inspectStudioImport(row, auth.user.id, storage, {
      query,
      readPrivate,
    })
    if (found) items.push(found.item)
  }
  return {
    success: true,
    data: {
      items,
      canStagePrivate: Boolean(studioUploadRoot()),
      nextCursor: rows.length > PAGE ? rows[PAGE - 1]!.id : null,
    },
  }
})
