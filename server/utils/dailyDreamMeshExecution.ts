import { createHash } from 'node:crypto'
import { createError } from 'h3'
import prisma from './prisma'
import { canonicalJson, sha256 } from './artJobProvenance'
import { parseArtJobPayload, serializeArtJobPayload } from './artJobPayload'
import { effectiveShowMature } from './contentAccess'
import {
  dailyDreamDraftWhere,
  type DailyDreamMemberAuth,
} from './dailyDreamRequests'
import {
  cancelPreparedDailyDreamRecipeRun,
  readDailyDreamRecipeRun,
} from './dailyDreamChainRuns'
import { readSheetSnapshot } from './dailyDreamSheetExecutionContract'
import {
  invalidMeshRun,
  isMeshRecipe,
  planDailyDreamMeshUnits,
  readMeshExecution,
  type MeshExecution,
} from './dailyDreamMeshContract'
import { MESH_SHOWCASE_SELECT, meshShowcaseItem } from './meshShowcase'
import {
  meshReferenceVisible,
  sameMesh3dSubmission,
} from '~/utils/mesh3dArtJob'

type Run = Awaited<ReturnType<typeof readDailyDreamRecipeRun>>

function changed(): never {
  throw createError({
    statusCode: 409,
    message: 'Recipe run changed. Refresh before advancing.',
  })
}
function fence(row: Run) {
  return {
    id: row.id,
    userId: row.userId,
    status: row.status,
    revision: row.revision,
    snapshotDigest: row.snapshotDigest,
  }
}
function fingerprintFor(requestKey: string) {
  const digest = createHash('sha256')
    .update(`mesh3d:v1:${requestKey}`)
    .digest('hex')
  return `mesh3d:${digest}`.slice(0, 64)
}

/** True once every reference view of a 3D run is delivered, so the next
 * member action belongs to the mesh queue rather than the sheet renderer. */
export function meshPhaseReady(row: Run): boolean {
  const snapshot = row.snapshot as { recipe?: unknown } | null
  if (!isMeshRecipe(snapshot?.recipe as never)) return false
  if (row.status === 'PREPARED' || row.status === 'CANCELLED') return false
  const { units, execution } = readSheetSnapshot(row)
  return (
    !!execution &&
    execution.units.length === units.length &&
    execution.units.every((unit) => unit.deliveredArtImageId !== null)
  )
}

function readMeshRun(row: Run) {
  const { snapshot, execution: sheets } = readSheetSnapshot(row)
  if (!sheets) invalidMeshRun()
  const planned = planDailyDreamMeshUnits(
    snapshot,
    sheets.units.map((unit) => {
      if (unit.deliveredArtImageId === null) invalidMeshRun()
      return {
        characterId: unit.receipt.tag.characterId,
        artImageId: unit.deliveredArtImageId,
      }
    }),
  )
  const execution = readMeshExecution(
    (snapshot as { meshExecution?: unknown }).meshExecution,
    planned,
    row.status,
  )
  return { snapshot, planned, execution }
}

function nextSnapshot(snapshot: object, meshExecution: MeshExecution) {
  const value = { ...snapshot, meshExecution }
  return { snapshot: value, snapshotDigest: sha256(canonicalJson(value)) }
}

/** Explicit admin action. Queue one static mesh at a time on the existing
 * leased Holodeck mesh queue, or record its digest-verified delivery. No
 * second queue, relay or storage authority; nothing is marked delivered
 * without the worker's validated delivery receipt. */
export async function advanceDailyDreamMeshRun(
  auth: DailyDreamMemberAuth,
  id: number,
  revision: number,
) {
  const row = await readDailyDreamRecipeRun(auth, id)
  if (row.revision !== revision) changed()
  if (row.status === 'DELIVERED') return { state: 'DELIVERED', run: row }
  if (row.status !== 'ACTIVE') changed()
  const { snapshot, planned, execution } = readMeshRun(row)
  if (!auth.isAdmin)
    throw createError({
      statusCode: 403,
      message:
        'Reference images are ready. Mesh generation is admin-only while Holodeck capacity is piloted.',
    })
  const units = execution?.units ?? []
  const pending = units.at(-1)
  if (pending && pending.delivered === null) {
    const job = await prisma.artJob.findFirst({
      where: {
        id: pending.jobId,
        userId: row.userId,
        projectSlug: 'holodeck',
        attemptFingerprint: fingerprintFor(pending.requestKey),
      },
      select: MESH_SHOWCASE_SELECT,
    })
    if (!job) invalidMeshRun()
    if (job.status !== 'DONE')
      return { state: job.status, jobId: job.id, run: row }
    const item = meshShowcaseItem(job)
    if (
      !item ||
      item.requestKey !== pending.requestKey ||
      item.referenceArtImageId !== pending.referenceArtImageId
    )
      throw createError({
        statusCode: 409,
        message: 'Mesh finished without a verifiable delivery receipt.',
      })
    const updated: MeshExecution = {
      version: 1,
      units: units.map((unit) =>
        unit.jobId === job.id
          ? {
              ...unit,
              delivered: {
                sha256: item.sha256,
                bytes: item.bytes,
                deliveryReceiptSha256: item.deliveryReceiptSha256,
              },
            }
          : unit,
      ),
    }
    const complete = updated.units.length === planned.length
    const won = await prisma.dailyDreamRecipeRun.updateMany({
      where: { ...fence(row), ...dailyDreamDraftWhere(auth) },
      data: {
        ...nextSnapshot(snapshot, updated),
        status: complete ? 'DELIVERED' : 'ACTIVE',
        revision: { increment: 1 },
      },
    })
    if (won.count !== 1) changed()
    return {
      state: complete ? 'DELIVERED' : 'MESH_DELIVERED',
      jobId: job.id,
      run: await readDailyDreamRecipeRun(auth, id),
    }
  }

  const next = planned[units.length]
  if (!next) invalidMeshRun()
  if (process.env.KR_MESH3D_QUEUE_ENABLED !== 'true')
    throw createError({
      statusCode: 503,
      message: 'Mesh job admission is not enabled.',
    })
  const image = await prisma.artImage.findUnique({
    where: { id: next.referenceArtImageId },
    select: {
      userId: true,
      isActive: true,
      isPublic: true,
      isMature: true,
      fileType: true,
    },
  })
  if (
    !image ||
    !meshReferenceVisible(image, {
      id: auth.user.id,
      isActive: auth.user.isActive,
      showMature: effectiveShowMature(auth.user),
    }) ||
    !['png', 'jpg', 'jpeg', 'webp'].includes(image.fileType.toLowerCase())
  )
    throw createError({
      statusCode: 409,
      message: 'The reference image is no longer available for meshing.',
    })
  const { submission } = next
  const fingerprint = fingerprintFor(submission.requestKey)
  const jobId = await prisma.$transaction(
    async (tx) => {
      // The row CAS is the admission fence: concurrent advances cannot queue
      // the same mesh, and the ledger and ArtJob commit together.
      const won = await tx.dailyDreamRecipeRun.updateMany({
        where: { ...fence(row), ...dailyDreamDraftWhere(auth) },
        data: { revision: { increment: 1 } },
      })
      if (won.count !== 1) changed()
      const existing = await tx.artJob.findFirst({
        where: { userId: row.userId, attemptFingerprint: fingerprint },
        orderBy: { id: 'desc' },
        select: { id: true, engine: true, projectSlug: true, payload: true },
      })
      if (
        existing &&
        (existing.engine !== 'COMFY' ||
          existing.projectSlug !== 'holodeck' ||
          !sameMesh3dSubmission(
            parseArtJobPayload(existing.payload),
            submission,
          ))
      )
        changed()
      const job =
        existing ??
        (await tx.artJob.create({
          data: {
            userId: row.userId,
            engine: 'COMFY',
            projectSlug: 'holodeck',
            priority: submission.priority,
            attemptFingerprint: fingerprint,
            payload: serializeArtJobPayload({
              ...submission.payload,
              meshRequestKey: submission.requestKey,
              attemptFingerprint: fingerprint,
              save: { isPublic: false, isMature: image.isMature !== false },
            }),
          },
          select: { id: true },
        }))
      await tx.dailyDreamRecipeRun.update({
        where: { id: row.id },
        data: nextSnapshot(snapshot, {
          version: 1,
          units: [
            ...units,
            {
              characterId: next.characterId,
              referenceArtImageId: next.referenceArtImageId,
              requestKey: submission.requestKey,
              jobId: job.id,
              delivered: null,
            },
          ],
        }),
      })
      return job.id
    },
    { isolationLevel: 'Serializable', timeout: 15000 },
  )
  return {
    state: 'PENDING',
    jobId,
    run: await readDailyDreamRecipeRun(auth, id),
  }
}

/** Close a 3D run in its mesh phase. A still-queued mesh job is cancelled
 * with it; a mesh that is generating must finish or fail first. Delivered
 * meshes and reference images stay where they are. */
export async function cancelDailyDreamMeshRun(
  auth: DailyDreamMemberAuth,
  id: number,
  revision: number,
) {
  const row = await readDailyDreamRecipeRun(auth, id)
  if (row.status === 'PREPARED' || row.status === 'CANCELLED')
    return cancelPreparedDailyDreamRecipeRun(auth, id, revision)
  if (row.status !== 'ACTIVE' || row.revision !== revision) changed()
  const { execution } = readMeshRun(row)
  const outstanding = execution?.units.at(-1)
  const job =
    outstanding?.delivered === null
      ? await prisma.artJob.findFirst({
          where: {
            id: outstanding.jobId,
            userId: row.userId,
            projectSlug: 'holodeck',
          },
        })
      : null
  if (outstanding?.delivered === null && !job) invalidMeshRun()
  if (job?.status === 'RUNNING')
    throw createError({
      statusCode: 409,
      message: 'A mesh is generating. Check it again before cancelling.',
    })
  await prisma.$transaction(
    async (tx) => {
      const won = await tx.dailyDreamRecipeRun.updateMany({
        where: { ...fence(row), ...dailyDreamDraftWhere(auth) },
        data: { status: 'CANCELLED', revision: { increment: 1 } },
      })
      if (won.count !== 1) changed()
      if (job?.status === 'PENDING') {
        const cancelled = await tx.artJob.updateMany({
          where: {
            id: job.id,
            status: 'PENDING',
            attempts: job.attempts,
            claimedAt: null,
            claimedBy: null,
          },
          data: {
            status: 'CANCELLED',
            error: 'Cancelled by Dream Studio member.',
          },
        })
        if (cancelled.count !== 1) changed()
      }
    },
    { isolationLevel: 'Serializable', timeout: 15000 },
  )
  return readDailyDreamRecipeRun(auth, id)
}
