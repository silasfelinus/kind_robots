import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
} from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import {
  MESH_IMPORT_PREFIX,
  importedMeshStorage,
} from '~/server/utils/meshImportReceipt'
import { privateStudioStage } from '~/server/utils/studioPrivateStage'
import { MESH_NOT_DELETED } from '~/server/utils/meshShowcase'
import {
  inspectStudioImport,
  STUDIO_IMPORT_SELECT,
  studioImportCursor,
} from '~/server/utils/studioMeshImport'
import { parseStudioImportClass } from '~/utils/studioImportClassification'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireHumanApiUser(event)
  if (
    !auth.isAdmin ||
    auth.kind !== 'jwt' ||
    auth.user.isGuest ||
    auth.user.isRestricted
  )
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin access required.',
    })
  const id = studioImportCursor(getRouterParam(event, 'id'))
  const body = await readBody(event)
  const classification = parseStudioImportClass(body?.classification)
  if (id === null || !classification || Object.keys(body).length !== 1)
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid import classification.',
    })

  const storage = importedMeshStorage()
  const readPrivate = privateStudioStage()
  const where = {
    ...MESH_NOT_DELETED,
    id,
    userId: auth.user.id,
    projectSlug: 'holodeck',
    engine: 'CUSTOM' as const,
    status: 'DONE' as const,
    artImageId: null,
    attemptFingerprint: { startsWith: MESH_IMPORT_PREFIX },
  }
  const row = await prisma.artJob.findFirst({
    where,
    select: { ...STUDIO_IMPORT_SELECT, updatedAt: true },
  })
  if (
    !row ||
    !(await inspectStudioImport(row, auth.user.id, storage, { readPrivate }))
  )
    throw createError({ statusCode: 404, statusMessage: 'Import not found.' })

  const payload = JSON.parse(row.payload)
  const studioDraft = { classification }
  const result = await prisma.artJob.updateMany({
    where: { AND: [where, { updatedAt: row.updatedAt, payload: row.payload }] },
    data: { payload: JSON.stringify({ ...payload, studioDraft }) },
  })
  if (result.count !== 1)
    throw createError({
      statusCode: 409,
      statusMessage: 'Import changed. Refresh and try again.',
    })
  return { success: true, data: studioDraft }
})
