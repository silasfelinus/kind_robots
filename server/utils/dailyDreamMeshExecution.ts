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
import { resolveDailyDreamChainCatalogSources } from './dailyDreamChainSourceCatalog'
import {
  assertDailyDreamRunReplay,
  dailyDreamRunRequestDigest,
} from './dailyDreamChainRunContract'
import {
  canRetryDailyDreamMeshJob,
  invalidMeshRun,
  meshRecipeShape,
  planDailyDreamMeshUnits,
  readMeshExecution,
  readMeshReferencePins,
  replaceFailedMeshUnit,
  type MeshExecution,
  type MeshReference,
  type MeshReferencePin,
  type MeshUnit,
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

/** True once a 3D run's next member action belongs to the mesh queue: an
 * object run from the start, a character run once every reference view is
 * delivered. */
export function meshPhaseReady(row: Run): boolean {
  const snapshot = row.snapshot as { recipe?: unknown } | null
  const shape = meshRecipeShape(snapshot?.recipe as never)
  if (!shape || row.status === 'CANCELLED') return false
  if (shape.subject === 'reward') return true
  if (row.status === 'PREPARED') return false
  const { units, execution } = readSheetSnapshot(row)
  return (
    !!execution &&
    execution.units.length === units.length &&
    execution.units.every((unit) => unit.deliveredArtImageId !== null)
  )
}

type Snapshot = Parameters<typeof planDailyDreamMeshUnits>[0] & {
  meshExecution?: unknown
}

function readMeshRun(row: Run) {
  const snapshot = row.snapshot as Snapshot
  const shape = meshRecipeShape(snapshot?.recipe)
  if (!shape) invalidMeshRun()
  const saved = snapshot.meshExecution as MeshExecution | undefined
  let references: MeshReference[] | null
  let frozen: Snapshot
  if (shape.subject === 'reward') {
    assertDailyDreamRunReplay(row, row.requestKey, row.requestDigest)
    if (
      snapshot.version !== 1 ||
      snapshot.requestKey !== row.requestKey ||
      canonicalJson(snapshot.scope) !==
        canonicalJson({
          userId: row.userId,
          isPublic: row.isPublic,
          isMature: row.isMature,
        }) ||
      dailyDreamRunRequestDigest(
        snapshot.scope,
        row.requestKey,
        snapshot.recipe,
      ) !== row.requestDigest
    )
      invalidMeshRun()
    frozen = snapshot
    const sourceIds =
      snapshot.sources[0]?.artifacts.map((artifact) => artifact.id) ?? []
    if (
      !sourceIds.length ||
      sourceIds.length > 5 ||
      sourceIds.length !== snapshot.maxArtifacts
    )
      invalidMeshRun()
    if (saved === undefined && !['PREPARED', 'CANCELLED'].includes(row.status))
      invalidMeshRun()
    if (saved !== undefined && row.status === 'PREPARED') invalidMeshRun()
    references =
      saved === undefined
        ? null
        : readMeshReferencePins(saved?.references, sourceIds)
  } else {
    const { snapshot: checked, execution: sheets } = readSheetSnapshot(row)
    if (!sheets || saved?.references !== undefined) invalidMeshRun()
    frozen = checked as Snapshot
    references = sheets.units.map((unit) => {
      if (unit.deliveredArtImageId === null) invalidMeshRun()
      return {
        subjectId: unit.receipt.tag.characterId,
        artImageId: unit.deliveredArtImageId,
      }
    })
  }
  const planned = references
    ? planDailyDreamMeshUnits(frozen, references)
    : null
  const execution = planned
    ? readMeshExecution(saved, planned, row.status)
    : null
  return { snapshot: frozen, shape, planned, execution }
}

/** The one undelivered mesh a run is waiting on, if any, with the job
 * fingerprint it must carry. Display only. */
export function outstandingDailyDreamMeshUnit(row: Run) {
  if (!meshPhaseReady(row) || row.status !== 'ACTIVE') return null
  const unit = readMeshRun(row).execution?.units.at(-1)
  return unit && unit.delivered === null
    ? { unit, fingerprint: fingerprintFor(unit.requestKey) }
    : null
}

/** Pin each reward's current art as its reference, once, after checking the
 * frozen sources are still the owner's to use in this run's scope. */
async function pinRewardReferences(
  auth: DailyDreamMemberAuth,
  snapshot: Snapshot,
): Promise<MeshReferencePin[]> {
  await resolveDailyDreamChainCatalogSources(
    snapshot.recipe,
    { user: auth.user, isAdmin: auth.isAdmin, ...snapshot.scope },
    snapshot.sources,
  )
  const pins: MeshReferencePin[] = []
  for (const { id } of snapshot.sources[0]!.artifacts) {
    const reward = await prisma.reward.findFirst({
      where: { id, isActive: true },
      select: { artImageId: true },
    })
    if (!reward?.artImageId)
      throw createError({
        statusCode: 409,
        message: 'Each object needs its own art before it can become 3D.',
      })
    pins.push({ rewardId: id, artImageId: reward.artImageId })
  }
  if (new Set(pins.map((pin) => pin.artImageId)).size !== pins.length)
    throw createError({
      statusCode: 409,
      message: 'Two objects share one image; choose distinct objects.',
    })
  return pins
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
  const read = readMeshRun(row)
  const { snapshot, shape, execution } = read
  // Only an object run starts in its mesh phase; it has no reference views.
  if (
    row.status !== 'ACTIVE' &&
    !(row.status === 'PREPARED' && shape.subject === 'reward')
  )
    changed()
  if (!auth.isAdmin)
    throw createError({
      statusCode: 403,
      message:
        shape.subject === 'reward'
          ? 'Mesh generation is admin-only while Holodeck capacity is piloted.'
          : 'Reference images are ready. Mesh generation is admin-only while Holodeck capacity is piloted.',
    })
  let pins: MeshReferencePin[] | undefined = execution?.references
  let planned = read.planned
  if (!planned) {
    pins = await pinRewardReferences(auth, snapshot)
    planned = planDailyDreamMeshUnits(
      snapshot,
      pins.map((pin) => ({
        subjectId: pin.rewardId,
        artImageId: pin.artImageId,
      })),
    )
  }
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
      ...execution!,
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
      const unit: MeshUnit = {
        ...(next.subject === 'reward'
          ? { rewardId: next.subjectId }
          : { characterId: next.subjectId }),
        referenceArtImageId: next.referenceArtImageId,
        requestKey: submission.requestKey,
        jobId: job.id,
        delivered: null,
      }
      await tx.dailyDreamRecipeRun.update({
        where: { id: row.id },
        data: {
          ...nextSnapshot(snapshot, {
            version: 1,
            units: [...units, unit],
            ...(pins ? { references: pins } : {}),
          }),
          status: 'ACTIVE',
        },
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

/** Explicit admin recovery for a failed mesh. The failed job stays as
 * evidence; a new ArtJob with the same frozen request replaces it in the
 * ledger, so a late completion of the old job can never be adopted. */
export async function retryDailyDreamMeshRun(
  auth: DailyDreamMemberAuth,
  id: number,
  revision: number,
) {
  const row = await readDailyDreamRecipeRun(auth, id)
  if (row.status !== 'ACTIVE' || row.revision !== revision) changed()
  if (!auth.isAdmin)
    throw createError({
      statusCode: 403,
      message:
        'Mesh generation is admin-only while Holodeck capacity is piloted.',
    })
  const { snapshot, planned, execution } = readMeshRun(row)
  const unit = execution?.units.at(-1)
  if (!planned || !execution || !unit || unit.delivered !== null) changed()
  const plan = planned[execution.units.length - 1]!
  const fingerprint = fingerprintFor(unit.requestKey)
  const job = await prisma.artJob.findFirst({
    where: {
      id: unit.jobId,
      userId: row.userId,
      projectSlug: 'holodeck',
      attemptFingerprint: fingerprint,
    },
  })
  if (!job || !canRetryDailyDreamMeshJob(job, unit))
    throw createError({
      statusCode: 409,
      message:
        'Only an unclaimed failed 3D model can be retried (up to three explicit retries).',
    })
  if (!sameMesh3dSubmission(parseArtJobPayload(job.payload), plan.submission))
    invalidMeshRun()
  if (process.env.KR_MESH3D_QUEUE_ENABLED !== 'true')
    throw createError({
      statusCode: 503,
      message: 'Mesh job admission is not enabled.',
    })
  const image = await prisma.artImage.findUnique({
    where: { id: unit.referenceArtImageId },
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
  const jobId = await prisma.$transaction(
    async (tx) => {
      const won = await tx.dailyDreamRecipeRun.updateMany({
        where: { ...fence(row), ...dailyDreamDraftWhere(auth) },
        data: { revision: { increment: 1 } },
      })
      if (won.count !== 1) changed()
      // Lock and compare the exact failed row without resetting or erasing it.
      const failed = await tx.artJob.updateMany({
        where: {
          id: job.id,
          userId: row.userId,
          projectSlug: 'holodeck',
          status: 'FAILED',
          attempts: job.attempts,
          payload: job.payload,
          claimedAt: null,
          claimedBy: null,
          artImageId: null,
        },
        data: { status: 'FAILED' },
      })
      if (failed.count !== 1) changed()
      const history = [...(unit.supersededJobIds ?? []), job.id]
      const matching = await tx.artJob.findMany({
        where: { userId: row.userId, attemptFingerprint: fingerprint },
        select: {
          id: true,
          status: true,
          projectSlug: true,
          claimedAt: true,
          claimedBy: true,
        },
        take: history.length + 1,
      })
      if (
        matching.length !== history.length ||
        matching.some(
          (old) =>
            !history.includes(old.id) ||
            old.projectSlug !== 'holodeck' ||
            old.status !== 'FAILED' ||
            old.claimedAt !== null ||
            old.claimedBy !== null,
        )
      )
        changed()
      const replacement = await tx.artJob.create({
        data: {
          userId: row.userId,
          engine: 'COMFY',
          projectSlug: 'holodeck',
          priority: plan.submission.priority,
          attemptFingerprint: fingerprint,
          payload: serializeArtJobPayload({
            ...plan.submission.payload,
            meshRequestKey: plan.submission.requestKey,
            attemptFingerprint: fingerprint,
            save: { isPublic: false, isMature: image.isMature !== false },
          }),
        },
        select: { id: true },
      })
      await tx.dailyDreamRecipeRun.update({
        where: { id: row.id },
        data: nextSnapshot(
          snapshot,
          replaceFailedMeshUnit(execution, job.id, replacement.id),
        ),
      })
      return replacement.id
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
