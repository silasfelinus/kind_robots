import { createError } from 'h3'
import prisma from './prisma'
import { canonicalJson, sha256 } from './artJobProvenance'
import { parseArtJobPayload } from './artJobPayload'
import { userIsAdmin } from './authUser'
import {
  dailyDreamDraftWhere,
  type DailyDreamMemberAuth,
} from './dailyDreamRequests'
import {
  cancelPreparedDailyDreamRecipeRun,
  readDailyDreamRecipeRun,
} from './dailyDreamChainRuns'
import { resolveDailyDreamChainCatalogSources } from './dailyDreamChainSourceCatalog'
import { resolveDailyDreamSheetIngredients } from './dailyDreamSheetIngredientCatalog'
import {
  directSheetIngredientStep,
  readSheetIngredientReceipt,
} from './dailyDreamSheetIngredients'
import { resolveDailyDreamChainProfiles } from './dailyDreamChainProfiles'
import { resolveDailyDreamImageModel } from './dailyDreamImageModels'
import { textJobDefaultsFromEnv } from './textJobContract'
import { resolveDailyDreamOwnedSheetSource } from './dailyDreamSheetSource'
import { buildDailyDreamCharacterSheetPayload } from './dailyDreamCharacterSheetPayload'
import {
  dreamDerivativeRelayEligible,
  readFrozenDreamDerivativeClaim,
} from './dailyDreamDerivativeClaimContract'
import { appendDailyDreamDerivative } from './dailyDreamDerivativeDelivery'
import { AUDIO_RELAY_MAX_AGE_MS, listRelayAgents } from './relayAgentRegistry'
import { DAILY_DREAM_RECIPE_TAXONOMIES } from '~/utils/dailyDreamRequest'
import { isChainedSheetRecipe } from './dailyDreamMaterializeContract'
import { isMeshRecipe } from './dailyDreamMeshContract'
import {
  assertSheetPin,
  canCancelDailyDreamSheetJob,
  canRetryDailyDreamSheetJob,
  replaceFailedSheetUnit,
  invalidSheetRun,
  readSheetSnapshot,
  type SheetExecution,
  type SheetPin,
  type SheetSnapshot,
} from './dailyDreamSheetExecutionContract'

type Run = Awaited<ReturnType<typeof readDailyDreamRecipeRun>>
type Owned = Awaited<ReturnType<typeof resolveDailyDreamOwnedSheetSource>>
type ModelAuth = Parameters<typeof resolveDailyDreamImageModel>[0]

function changed(): never {
  throw createError({
    statusCode: 409,
    message: 'Recipe run changed. Refresh before advancing.',
  })
}

async function revalidatePlan(snapshot: SheetSnapshot, auth: ModelAuth) {
  const { scope } = snapshot
  await resolveDailyDreamChainCatalogSources(
    snapshot.recipe,
    { user: auth.user, isAdmin: auth.isAdmin, ...scope },
    snapshot.sources,
  )
  const { profiles } = await resolveDailyDreamChainProfiles(
    snapshot.recipe,
    DAILY_DREAM_RECIPE_TAXONOMIES,
    {
      resolveImage: (choice) =>
        resolveDailyDreamImageModel(auth, scope, choice),
      textDefaults: textJobDefaultsFromEnv(process.env),
      meshAdmissionEnabled: false,
    },
  )
  if (
    profiles.some((row) => !row.digest) ||
    canonicalJson(
      profiles.map(({ stepKey, capability, digest }) => ({
        stepKey,
        capability,
        digest,
      })),
    ) !== canonicalJson(snapshot.profiles)
  )
    invalidSheetRun()
  // Chained sheets carry no ingredients; the contract rejects a receipt.
  if (isChainedSheetRecipe(snapshot.recipe) || isMeshRecipe(snapshot.recipe))
    return []
  const step = directSheetIngredientStep(snapshot.recipe)
  if (!step) invalidSheetRun()
  const receipt = readSheetIngredientReceipt(step, snapshot.sheetIngredients)
  if (!receipt) return []
  return (
    await resolveDailyDreamSheetIngredients(
      step,
      { user: auth.user, isAdmin: auth.isAdmin, ...scope },
      receipt,
    )
  ).clauses
}

function pinFor(source: Owned['source']): SheetPin {
  return {
    characterId: source.characterId,
    sourceImageId: source.artImageId,
    sourceImageHash: source.sourceImageHash,
    promptDigest: sha256(source.compactPrompt),
  }
}

function nextSnapshot(snapshot: SheetSnapshot, execution: SheetExecution) {
  const value = { ...snapshot, sheetExecution: execution }
  return { snapshot: value, snapshotDigest: sha256(canonicalJson(value)) }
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

function assertSheetRendererAvailable(payload: unknown) {
  const now = Date.now()
  if (
    !listRelayAgents().some(
      (relay) =>
        now - relay.lastSeenAt.getTime() >= 0 &&
        now - relay.lastSeenAt.getTime() <= AUDIO_RELAY_MAX_AGE_MS &&
        dreamDerivativeRelayEligible(
          payload,
          {
            ...relay,
            checkpointInventory: relay.checkpointInventory ?? null,
            supportsCompletionProof: relay.supportsCompletionProof === true,
            supportsDerivativeAttemptReceipt:
              relay.supportsDerivativeAttemptReceipt === true,
          },
          now,
        ),
    )
  )
    throw createError({
      statusCode: 409,
      message:
        'Waiting for an exact compatible renderer with completion proof and attempt receipts.',
    })
}

/** Explicit member action: queue only one view at a time, or reconcile its
 * genuinely completed image. All prior views must be delivered before more
 * work is admitted. No autonomous generation or second worker queue. */
export async function advanceDailyDreamSheetRun(
  auth: DailyDreamMemberAuth,
  id: number,
  revision: number,
) {
  const row = await readDailyDreamRecipeRun(auth, id)
  if (row.revision !== revision) changed()
  const {
    snapshot,
    units,
    checkpointId,
    execution: saved,
    ready,
  } = readSheetSnapshot(row)
  if (row.status === 'DELIVERED') return { state: 'DELIVERED', run: row }
  if (!ready || !units.length) invalidSheetRun()
  const scope = snapshot.scope
  const ingredients = await revalidatePlan(snapshot, auth)
  let execution = saved
  if (!execution) {
    const pins: SheetPin[] = []
    for (const characterId of new Set(units.map((unit) => unit.characterId))) {
      const { source } = await resolveDailyDreamOwnedSheetSource(
        scope,
        characterId,
      )
      pins.push(pinFor(source))
    }
    execution = { version: 1, pins, units: [] }
  }
  const pending = execution.units.at(-1)
  if (pending && pending.deliveredArtImageId === null) {
    const job = await prisma.artJob.findFirst({
      where: {
        id: pending.jobId,
        userId: scope.userId,
        projectSlug: 'daily-dream-studio',
      },
    })
    if (!job) invalidSheetRun()
    const claim = readFrozenDreamDerivativeClaim(job.payload, job)
    if (
      !claim ||
      canonicalJson(parseArtJobPayload(job.payload).dreamStudioDerivative) !==
        canonicalJson(pending.receipt.tag)
    )
      invalidSheetRun()
    if (job.status !== 'DONE')
      return { state: job.status, jobId: job.id, run: row }
    // Attachment is itself idempotent. If the ledger CAS loses a race after
    // the link is added, a fresh advance verifies and adopts the same link.
    const result = await appendDailyDreamDerivative(
      auth,
      pending.receipt,
      job.id,
    )
    const updated: SheetExecution = {
      ...execution,
      units: execution.units.map((unit) =>
        unit.jobId === job.id
          ? { ...unit, deliveredArtImageId: result.artImageId }
          : unit,
      ),
    }
    // A 3D run's meshes are still to come after its last reference view.
    const complete =
      updated.units.length === units.length && !isMeshRecipe(snapshot.recipe)
    const won = await prisma.dailyDreamRecipeRun.updateMany({
      where: fence(row),
      data: {
        ...nextSnapshot(snapshot, updated),
        status: complete ? 'DELIVERED' : 'ACTIVE',
        revision: { increment: 1 },
      },
    })
    if (won.count !== 1) changed()
    return {
      state: complete ? 'DELIVERED' : 'VIEW_DELIVERED',
      jobId: job.id,
      artImageId: result.artImageId,
      run: await readDailyDreamRecipeRun(auth, id),
    }
  }
  const planned = units[execution.units.length]
  if (!planned?.profileDigest) invalidSheetRun()
  const pin = execution.pins.find(
    (item) => item.characterId === planned.characterId,
  )
  if (!pin) invalidSheetRun()
  const { source } = await resolveDailyDreamOwnedSheetSource(
    scope,
    planned.characterId,
    pin,
  )
  assertSheetPin(pin, source)
  const model = await resolveDailyDreamImageModel(auth, scope, {
    engine: 'comfy',
    checkpointId,
  })
  const built = await buildDailyDreamCharacterSheetPayload({
    scope,
    runKey: snapshot.requestKey,
    stepKey: planned.stepKey,
    ordinal: planned.ordinal,
    source,
    model,
    profileDigest: planned.profileDigest,
    ingredients,
  })
  if (built.receipt.requestKey !== planned.requestKey) invalidSheetRun()
  assertSheetRendererAvailable(built.payload)

  const frozenExecution = execution
  const { receipt, ...data } = built
  const jobId = await prisma.$transaction(
    async (tx) => {
      // The row CAS is the exclusive admission fence. Concurrent advances
      // cannot queue the same unit; ledger and ArtJob commit together.
      const won = await tx.dailyDreamRecipeRun.updateMany({
        where: { ...fence(row), ...dailyDreamDraftWhere(auth) },
        data: { revision: { increment: 1 } },
      })
      if (won.count !== 1) changed()
      const duplicate = await tx.artJob.findFirst({
        where: {
          userId: scope.userId,
          attemptFingerprint: built.attemptFingerprint,
        },
        select: { id: true },
      })
      if (duplicate) changed()
      const job = await tx.artJob.create({ data, select: { id: true } })
      await tx.dailyDreamRecipeRun.update({
        where: { id: row.id },
        data: {
          ...nextSnapshot(snapshot, {
            ...frozenExecution,
            units: [
              ...frozenExecution.units,
              { jobId: job.id, receipt, deliveredArtImageId: null },
            ],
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

/** Explicit member recovery: preserve the failed job and frozen view identity.
 * A new ArtJob ID prevents late completions from touching the replacement. */
export async function retryDailyDreamSheetRun(
  auth: DailyDreamMemberAuth,
  id: number,
  revision: number,
) {
  const row = await readDailyDreamRecipeRun(auth, id)
  if (row.status !== 'ACTIVE' || row.revision !== revision) changed()
  const { snapshot, checkpointId, execution } = readSheetSnapshot(row)
  const unit = execution?.units.at(-1)
  if (!execution || !unit || unit.deliveredArtImageId !== null) changed()
  const job = await prisma.artJob.findFirst({
    where: {
      id: unit.jobId,
      userId: row.userId,
      projectSlug: 'daily-dream-studio',
    },
  })
  if (!job || !canRetryDailyDreamSheetJob(job, unit))
    throw createError({
      statusCode: 409,
      message:
        'Only an unclaimed failed view can be retried (up to three explicit retries).',
    })
  // Revalidate original owner, source image bytes, profile, frozen graph and ledger binding.
  await revalidateDailyDreamSheetClaim(job)
  const ingredients = await revalidatePlan(snapshot, auth)
  const pin = execution.pins.find(
    (item) => item.characterId === unit.receipt.tag.characterId,
  )
  if (!pin) invalidSheetRun()
  const { source } = await resolveDailyDreamOwnedSheetSource(
    snapshot.scope,
    pin.characterId,
    pin,
  )
  assertSheetPin(pin, source)
  const model = await resolveDailyDreamImageModel(auth, snapshot.scope, {
    engine: 'comfy',
    checkpointId,
  })
  const built = await buildDailyDreamCharacterSheetPayload({
    scope: snapshot.scope,
    runKey: unit.receipt.tag.runKey,
    stepKey: unit.receipt.tag.stepKey,
    ordinal: unit.receipt.tag.ordinal,
    source,
    model,
    profileDigest: unit.receipt.tag.profileDigest,
    ingredients,
  })
  if (canonicalJson(built.receipt) !== canonicalJson(unit.receipt))
    invalidSheetRun()
  assertSheetRendererAvailable(built.payload)
  const { receipt, ...data } = built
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
          projectSlug: 'daily-dream-studio',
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
        where: {
          userId: row.userId,
          attemptFingerprint: built.attemptFingerprint,
        },
        select: {
          id: true,
          status: true,
          projectSlug: true,
          claimedAt: true,
          claimedBy: true,
          artImageId: true,
        },
        take: history.length + 1,
      })
      if (
        matching.length !== history.length ||
        matching.some(
          (old) =>
            !history.includes(old.id) ||
            old.projectSlug !== 'daily-dream-studio' ||
            old.status !== 'FAILED' ||
            !canCancelDailyDreamSheetJob(old),
        )
      )
        changed()
      const replacement = await tx.artJob.create({ data, select: { id: true } })
      await tx.dailyDreamRecipeRun.update({
        where: { id: row.id },
        data: nextSnapshot(
          snapshot,
          replaceFailedSheetUnit(execution, job.id, replacement.id),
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

export async function cancelDailyDreamSheetRun(
  auth: DailyDreamMemberAuth,
  id: number,
  revision: number,
) {
  const row = await readDailyDreamRecipeRun(auth, id)
  if (row.status === 'PREPARED' || row.status === 'CANCELLED')
    return cancelPreparedDailyDreamRecipeRun(auth, id, revision)
  if (row.status !== 'ACTIVE' || row.revision !== revision) changed()

  const { snapshot, execution } = readSheetSnapshot(row)
  const outstanding = execution?.units.at(-1)
  const job =
    outstanding?.deliveredArtImageId === null
      ? await prisma.artJob.findFirst({
          where: {
            id: outstanding.jobId,
            userId: snapshot.scope.userId,
            projectSlug: 'daily-dream-studio',
          },
        })
      : null

  if (outstanding?.deliveredArtImageId === null) {
    if (!job) invalidSheetRun()
    const claim = readFrozenDreamDerivativeClaim(job.payload, job)
    if (
      !claim ||
      claim.requestKey !== outstanding.receipt.requestKey ||
      canonicalJson(claim.scope) !== canonicalJson(outstanding.receipt.scope) ||
      canonicalJson(parseArtJobPayload(job.payload).dreamStudioDerivative) !==
        canonicalJson(outstanding.receipt.tag)
    )
      invalidSheetRun()
    // A finished render (DONE with an image) may be left behind: closing the
    // run is the only way out when that image can never be attached.
    if (
      !canCancelDailyDreamSheetJob(job) &&
      !(job.status === 'DONE' && job.artImageId !== null)
    )
      throw createError({
        statusCode: 409,
        message: 'A view is rendering. Advance it before cancelling.',
      })
  }

  await prisma.$transaction(
    async (tx) => {
      const won = await tx.dailyDreamRecipeRun.updateMany({
        where: { ...fence(row), ...dailyDreamDraftWhere(auth) },
        data: { status: 'CANCELLED', revision: { increment: 1 } },
      })
      if (won.count !== 1) changed()
      if (job && job.status !== 'DONE') {
        const cancelled = await tx.artJob.updateMany({
          where: {
            id: job.id,
            userId: row.userId,
            projectSlug: 'daily-dream-studio',
            status: job.status,
            attempts: job.attempts,
            payload: job.payload,
            claimedAt: null,
            claimedBy: null,
            artImageId: null,
          },
          data: {
            status: 'CANCELLED',
            error: job.error || 'Cancelled by Dream Studio member.',
          },
        })
        if (cancelled.count !== 1) changed()
      }
    },
    { isolationLevel: 'Serializable', timeout: 15000 },
  )
  return readDailyDreamRecipeRun(auth, id)
}

/** Called only by the existing ArtJob claim handler. Rebuild the exact
 * payload from the original owner's current authorized, pinned inputs.
 * Never accept a derivative tag without its persisted run/job receipt. */
export async function revalidateDailyDreamSheetClaim(job: {
  id: number
  userId: number
  engine: string
  projectSlug: string | null
  attemptFingerprint: string | null
  payload: unknown
}) {
  const claim = readFrozenDreamDerivativeClaim(job.payload, job)
  if (!claim) invalidSheetRun()
  const row = await prisma.dailyDreamRecipeRun.findUnique({
    where: {
      userId_requestKey: { userId: job.userId, requestKey: claim.runKey },
    },
  })
  if (!row || row.status !== 'ACTIVE') invalidSheetRun()
  const { snapshot, checkpointId, execution } = readSheetSnapshot(row)
  const unit = execution?.units.at(-1)
  if (
    !unit ||
    unit.jobId !== job.id ||
    unit.deliveredArtImageId !== null ||
    canonicalJson(unit.receipt.tag) !==
      canonicalJson(parseArtJobPayload(job.payload).dreamStudioDerivative) ||
    unit.receipt.requestKey !== claim.requestKey ||
    canonicalJson(unit.receipt.scope) !== canonicalJson(claim.scope) ||
    checkpointId !== claim.checkpointId
  )
    invalidSheetRun()
  const pin = execution!.pins.find(
    (item) => item.characterId === claim.characterId,
  )
  if (!pin) invalidSheetRun()
  const { owner, source } = await resolveDailyDreamOwnedSheetSource(
    snapshot.scope,
    claim.characterId,
    pin,
  )
  assertSheetPin(pin, source)
  const auth = { user: owner, isAdmin: userIsAdmin(owner) }
  const ingredients = await revalidatePlan(snapshot, auth)
  const model = await resolveDailyDreamImageModel(auth, snapshot.scope, {
    engine: 'comfy',
    checkpointId,
  })
  const rebuilt = await buildDailyDreamCharacterSheetPayload({
    scope: snapshot.scope,
    runKey: claim.runKey,
    stepKey: claim.stepKey,
    ordinal: claim.ordinal,
    source,
    model,
    profileDigest: claim.profileDigest,
    ingredients,
  })
  const expected = parseArtJobPayload(rebuilt.payload)
  const actual = parseArtJobPayload(job.payload)
  if (
    canonicalJson(rebuilt.receipt) !== canonicalJson(unit.receipt) ||
    ['promptString', 'workflow', 'images', 'resources', 'save'].some(
      (key) => canonicalJson(actual[key]) !== canonicalJson(expected[key]),
    )
  )
    invalidSheetRun()
}
