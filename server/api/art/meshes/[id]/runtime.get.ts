import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import {
  importedMeshEntry,
  importedMeshStorage,
  MESH_IMPORT_PREFIX,
  readImportedMesh,
  sameImportedReview,
} from '~/server/utils/meshImportReceipt'
import { errorHandler } from '~/server/utils/error'
import {
  MESH_SHOWCASE_SELECT,
  meshShowcaseItem,
  isPublicMesh,
} from '~/server/utils/meshShowcase'
import { readMeshRuntimeCandidate } from '~/server/utils/meshRuntime'

// Public headset-budget version of a public catalog mesh, served only once an
// admin has recorded the reviewed candidate's digest.
export default defineEventHandler(async (event) => {
  try {
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id <= 0)
      throw createError({ statusCode: 400, message: 'Invalid mesh job.' })
    const job = await prisma.artJob.findUnique({
      where: { id },
      select: { ...MESH_SHOWCASE_SELECT, projectSlug: true, engine: true },
    })
    if (job?.attemptFingerprint?.startsWith(MESH_IMPORT_PREFIX)) {
      setHeader(event, 'Cache-Control', 'private, no-store')
      await requireAdminApiUser(event)
      const item = importedMeshEntry(job.payload)
      const storage = importedMeshStorage()
      if (
        !item ||
        !storage ||
        job.status !== 'DONE' ||
        job.engine !== 'CUSTOM' ||
        job.projectSlug !== 'holodeck'
      )
        throw createError({ statusCode: 404, message: 'Mesh not found.' })
      const checked = await readImportedMesh(
        storage,
        item.sourceSha256,
        'runtime',
      ).catch(() => null)
      if (!checked?.data || !sameImportedReview(item, checked.review))
        throw createError({ statusCode: 404, message: 'Mesh not found.' })
      setHeader(event, 'Content-Type', 'model/gltf-binary')
      setHeader(event, 'ETag', `"${item.runtimeSha256}"`)
      setHeader(event, 'X-Content-Type-Options', 'nosniff')
      return checked.data
    }
    const item = job ? meshShowcaseItem(job) : null
    if (!item || !isPublicMesh(item) || !item.runtime)
      throw createError({ statusCode: 404, message: 'Mesh not found.' })
    const candidate = await readMeshRuntimeCandidate({
      jobId: item.jobId,
      attempt: item.attempt,
      sourceSha256: item.sha256,
    })
    if (
      candidate.sha256 !== item.runtime.sha256 ||
      candidate.bytes !== item.runtime.bytes
    )
      throw createError({
        statusCode: 409,
        message: 'Runtime mesh could not be verified.',
      })
    setHeader(event, 'Content-Type', 'model/gltf-binary')
    setHeader(event, 'Cache-Control', 'public, max-age=86400')
    setHeader(event, 'ETag', `"${candidate.sha256}"`)
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    return candidate.data
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
