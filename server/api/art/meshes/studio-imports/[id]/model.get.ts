import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import {
  importedMeshStorage,
  MESH_IMPORT_PREFIX,
} from '~/server/utils/meshImportReceipt'
import { privateStudioStage } from '~/server/utils/studioPrivateStage'
import { MESH_NOT_DELETED } from '~/server/utils/meshShowcase'
import {
  inspectStudioImport,
  STUDIO_IMPORT_SELECT,
  studioImportCursor,
} from '~/server/utils/studioMeshImport'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireHumanApiUser(event)
  if (!auth.isAdmin || auth.kind !== 'jwt')
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin access required.',
    })
  const id = studioImportCursor(getRouterParam(event, 'id'))
  const storage = importedMeshStorage()
  const readPrivate = privateStudioStage()
  const unavailable = () =>
    createError({ statusCode: 404, statusMessage: 'Import not found.' })
  if (id === null || (!storage && !readPrivate)) throw unavailable()
  const row = await prisma.artJob.findFirst({
    where: {
      ...MESH_NOT_DELETED,
      id,
      userId: auth.user.id,
      projectSlug: 'holodeck',
      engine: 'CUSTOM',
      status: 'DONE',
      artImageId: null,
      attemptFingerprint: { startsWith: MESH_IMPORT_PREFIX },
    },
    select: STUDIO_IMPORT_SELECT,
  })
  const checked =
    row &&
    (await inspectStudioImport(row, auth.user.id, storage, {
      runtime: true,
      readPrivate,
    }))
  if (!checked?.data) throw unavailable()
  setHeader(event, 'Content-Type', 'model/gltf-binary')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  return checked.data
})
