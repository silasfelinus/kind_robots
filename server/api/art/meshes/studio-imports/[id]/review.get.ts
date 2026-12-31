import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setHeader,
} from 'h3'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { meshDigest } from '~/server/utils/meshDeliveryReceipt'
import {
  importedMeshEntry,
  importedMeshFingerprint,
  importedMeshStorage,
  readImportedMesh,
  sameImportedReview,
} from '~/server/utils/meshImportReceipt'
import prisma from '~/server/utils/prisma'
import { studioRegistrationMatches } from '~/server/utils/studioMeshImport'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireHumanApiUser(event)
  if (!auth.isAdmin || auth.kind !== 'jwt')
    throw createError({
      statusCode: 403,
      statusMessage: 'Studio sign-in required.',
    })
  const source = getRouterParam(event, 'id')
  const storage = importedMeshStorage()
  const unavailable = () =>
    createError({
      statusCode: 404,
      statusMessage: 'Prepared Unreal import is unavailable.',
    })
  if (!meshDigest(source) || !storage) throw unavailable()
  const existing = await prisma.artJob.findFirst({
    where: {
      projectSlug: 'holodeck',
      attemptFingerprint: importedMeshFingerprint(source),
    },
    select: {
      id: true,
      userId: true,
      payload: true,
      engine: true,
      status: true,
      artImageId: true,
    },
  })
  const registration = existing && importedMeshEntry(existing.payload)
  if (
    existing &&
    (!registration ||
      !studioRegistrationMatches(existing, auth.user.id) ||
      existing.engine !== 'CUSTOM' ||
      existing.status !== 'DONE' ||
      existing.artImageId !== null)
  )
    throw unavailable()
  const preview = getQuery(event).view === 'preview'
  const checked = await readImportedMesh(
    storage,
    source,
    preview ? 'runtime' : 'metadata',
  ).catch(() => null)
  if (
    !checked ||
    (registration && !sameImportedReview(registration, checked.review))
  )
    throw unavailable()
  if (preview) {
    if (!checked.data) throw unavailable()
    setHeader(event, 'Content-Type', 'model/gltf-binary')
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    setHeader(event, 'ETag', `"${checked.review.runtimeSha256}"`)
    return checked.data
  }
  const name = checked.review.objectPath.split('/').at(-1)?.split('.')[0]
  return {
    success: true,
    data: {
      title: registration?.title || name?.slice(0, 80) || 'Unreal model',
      runtimeSha256: checked.review.runtimeSha256,
      bytes: checked.review.bytes,
      triangles: checked.review.triangles,
      catalogId: existing?.id ?? null,
    },
  }
})
