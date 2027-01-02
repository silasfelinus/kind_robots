import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
} from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  parseArtJobPayload,
  serializeArtJobPayload,
} from '~/server/utils/artJobPayload'
import {
  findAdminMeshShowcaseItem,
  readShowcaseMeshBytes,
} from '~/server/utils/meshShowcase'
import {
  assertMeshyKey,
  assertRiggableMesh,
  meshRigEntry,
  MESH_RIG_CLAIM_MS,
  readMeshyRig,
  startMeshyRig,
  type MeshRigEntry,
} from '~/server/utils/meshyRig'
import { MESH_RIG_CREDITS } from '~/utils/meshRig'
import { effectiveShowMature } from '~/server/utils/contentAccess'

async function saveRig(id: number, before: string, rig: MeshRigEntry | null) {
  const fields = { ...parseArtJobPayload(before) } as Record<string, unknown>
  if (rig) fields.meshRig = rig
  else delete fields.meshRig
  const payload = serializeArtJobPayload(fields)
  const updated = await prisma.artJob.updateMany({
    where: { id, status: 'DONE', payload: before },
    data: { payload },
  })
  return updated.count === 1 ? payload : null
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    const body = await readBody<{ credits?: unknown }>(event)
    if (body?.credits !== MESH_RIG_CREDITS)
      throw createError({
        statusCode: 400,
        message: `Rigging costs ${MESH_RIG_CREDITS} Meshy credits; confirm the price first.`,
      })
    setHeader(event, 'Cache-Control', 'private, no-store')
    const { job, item } = await findAdminMeshShowcaseItem(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    assertRiggableMesh(item, effectiveShowMature(auth.user))
    assertMeshyKey()

    const checkMatureReview = async () => {
      if (!item.isMature) return
      const latest = await findAdminMeshShowcaseItem(
        await requireAdminApiUser(event),
        item.jobId,
      )
      if (
        latest.item.sha256 !== item.sha256 ||
        latest.item.deliveryReceiptSha256 !== item.deliveryReceiptSha256
      )
        throw createError({
          statusCode: 404,
          message: 'No delivered mesh for this job.',
        })
    }
    const before = String(job.payload)
    const existing = meshRigEntry(
      (parseArtJobPayload(before) as Record<string, unknown>).meshRig,
      item.sha256,
    )
    if (existing?.taskId) {
      const { status, progress, message } = await readMeshyRig(existing.taskId)
      await checkMatureReview()
      if (!['FAILED', 'CANCELED', 'EXPIRED'].includes(status))
        return {
          success: true,
          data: { status, progress, message },
          statusCode: 200,
        }
    } else if (
      existing &&
      Date.now() - Date.parse(existing.startedAt) < MESH_RIG_CLAIM_MS
    )
      throw createError({
        statusCode: 409,
        message:
          'A rig was just requested. Check Meshy before paying for another.',
      })

    const bytes = await readShowcaseMeshBytes(item)
    await checkMatureReview()
    const entry: MeshRigEntry = {
      schemaVersion: 1,
      sha256: item.sha256,
      taskId: null,
      startedAt: new Date().toISOString(),
      startedBy: auth.user.id,
    }
    const claimed = await saveRig(job.id, before, entry)
    if (!claimed)
      throw createError({
        statusCode: 409,
        message: 'Mesh job changed; reload and try again.',
      })

    let taskId: string
    try {
      taskId = await startMeshyRig(bytes)
    } catch (error) {
      const refused = [402, 422].includes(
        (error as { statusCode?: number }).statusCode ?? 0,
      )
      if (refused) await saveRig(job.id, claimed, null)
      throw error
    }
    if (!(await saveRig(job.id, claimed, { ...entry, taskId })))
      throw createError({
        statusCode: 409,
        message: `Rig ${taskId} started at Meshy but could not be saved here.`,
      })
    event.node.res.statusCode = 201
    return {
      success: true,
      data: { status: 'PENDING', progress: 0, message: null },
      statusCode: 201,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
