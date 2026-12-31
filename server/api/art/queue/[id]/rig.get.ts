import {
  createError,
  defineEventHandler,
  getQuery,
  getRouterParam,
  setHeader,
} from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { parseArtJobPayload } from '~/server/utils/artJobPayload'
import { findMeshShowcaseItem } from '~/server/utils/meshShowcase'
import {
  assertRiggableMesh,
  meshRigEntry,
  readMeshyRig,
} from '~/server/utils/meshyRig'
import { MESH_RIG_MAX_BYTES } from '~/utils/meshRig'
import { effectiveShowMature } from '~/server/utils/contentAccess'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireAdminApiUser(event)
    const { job, item } = await findMeshShowcaseItem(
      Number(getRouterParam(event, 'id')),
    )
    assertRiggableMesh(item, effectiveShowMature(auth.user))
    const rig = meshRigEntry(
      (parseArtJobPayload(job.payload) as Record<string, unknown>).meshRig,
      item.sha256,
    )
    if (!rig) return { success: true, data: null, statusCode: 200 }
    if (!rig.taskId)
      return {
        success: true,
        data: { status: 'STARTING', progress: 0, message: null },
        statusCode: 200,
      }
    const { url, ...view } = await readMeshyRig(rig.taskId)
    if (getQuery(event).file !== '1')
      return { success: true, data: view, statusCode: 200 }

    if (view.status !== 'SUCCEEDED' || !url)
      throw createError({ statusCode: 409, message: 'The rig is not ready.' })
    const file = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(60_000),
    })
    const length = Number(file.headers.get('content-length') ?? 0)
    if (!file.ok || length > MESH_RIG_MAX_BYTES)
      throw createError({
        statusCode: 502,
        message: 'The rigged model could not be downloaded.',
      })
    const bytes = Buffer.from(await file.arrayBuffer())
    if (bytes.subarray(0, 4).toString('latin1') !== 'glTF')
      throw createError({
        statusCode: 502,
        message: 'The rigged model is not a GLB.',
      })
    setHeader(event, 'Content-Type', 'model/gltf-binary')
    setHeader(event, 'X-Content-Type-Options', 'nosniff')
    return bytes
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
