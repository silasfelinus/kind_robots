import { createError } from 'h3'
import { canonicalJson, sha256 } from './artJobProvenance'
import {
  assertDailyDreamRunReplay,
  dailyDreamRunRequestDigest,
  planDailyDreamChainedSheetUnits,
  planInitialDailyDreamSheetUnits,
  type FrozenDailyDreamRun,
} from './dailyDreamChainRunContract'
import {
  isChainedMaterializeRecipe,
  readMaterializeSnapshot,
  type MaterializeExecution,
} from './dailyDreamMaterializeContract'
import { isMeshRecipe, meshRecipeShape } from './dailyDreamMeshContract'
import type { DreamDerivativeReceipt } from './dailyDreamDerivativeReceipt'
import { artRequestKeyFingerprint } from './artRequestKey'
import {
  MAX_EXPLICIT_SHEET_RETRIES,
  type DailyDreamCurrentView,
} from '~/utils/dailyDreamPreparedRuns'
import { readSheetIngredientReceipt } from './dailyDreamSheetIngredients'

export type SheetPin = {
  characterId: number
  sourceImageId: number
  sourceImageHash: string
  promptDigest: string
}
export type SheetUnit = {
  jobId: number
  supersededJobIds?: number[]
  receipt: DreamDerivativeReceipt
  deliveredArtImageId: number | null
}
export type SheetExecution = {
  version: 1
  pins: SheetPin[]
  units: SheetUnit[]
}
export type SheetSnapshot = FrozenDailyDreamRun & {
  sheetExecution?: SheetExecution
  materialization?: MaterializeExecution
}

export function invalidSheetRun(): never {
  throw createError({
    statusCode: 400,
    message: 'Character sheet run is unsupported, unavailable or changed.',
  })
}

const positive = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value > 0 &&
  value <= 2147483647
const digest = (value: unknown) =>
  typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)

/** First live execution slice: one direct character-sheet step, no implicit
 * review bypass or unimplemented ingredient/mesh/scene operations. */
export function directSheetPlan(snapshot: SheetSnapshot) {
  if (isChainedMaterializeRecipe(snapshot.recipe))
    return chainedSheetPlan(snapshot)
  const mesh = meshRecipeShape(snapshot.recipe)
  // An object run meshes its own art: it has no reference views to render.
  if (mesh?.subject === 'reward') invalidSheetRun()
  if (mesh) return meshReferencePlan(snapshot)
  const step = snapshot.recipe.steps[0]
  const source = snapshot.recipe.sources[0]
  if (
    snapshot.recipe.steps.length !== 1 ||
    snapshot.recipe.sources.length !== 1 ||
    !step ||
    !source ||
    step.operation !== 'character-sheet' ||
    step.subject.from !== 'source' ||
    step.subject.key !== source.key ||
    source.kind !== 'character' ||
    source.mode === 'approved-pitches' ||
    step.profile.lane !== 'image' ||
    step.profile.engine !== 'comfy' ||
    step.assets.length ||
    step.review
  )
    invalidSheetRun()
  readSheetIngredientReceipt(step, snapshot.sheetIngredients)
  const units = planInitialDailyDreamSheetUnits(snapshot)
  if (
    !units.length ||
    units.length !== snapshot.maxArtifacts ||
    units.length > 20 ||
    new Set(units.map((unit) => unit.characterId)).size > 5
  )
    invalidSheetRun()
  return { step, units, checkpointId: step.profile.checkpointId, ready: true }
}

/** Reference views for a 3D run: the same pinned, proof-bound render as a
 * sheet view, one mesh to follow per view. */
function meshReferencePlan(snapshot: SheetSnapshot) {
  const step = snapshot.recipe.steps[0]!
  if (
    step.profile.lane !== 'image' ||
    step.profile.engine !== 'comfy' ||
    snapshot.sheetIngredients !== undefined
  )
    invalidSheetRun()
  const units = planInitialDailyDreamSheetUnits(snapshot, 'reference-image')
  if (
    !units.length ||
    units.length * 2 !== snapshot.maxArtifacts ||
    units.length > 20 ||
    new Set(units.map((unit) => unit.characterId)).size > 5
  )
    invalidSheetRun()
  return { step, units, checkpointId: step.profile.checkpointId, ready: true }
}

/** Sheets over characters the run's own approved pitches produced. Until every
 * pitch is adopted there are no characters, so no view can be planned. */
function chainedSheetPlan(snapshot: SheetSnapshot) {
  const step = snapshot.recipe.steps[1]!
  const pitches = snapshot.sources[0]?.artifacts.length ?? 0
  const adopted = snapshot.materialization?.units ?? []
  if (
    step.profile.lane !== 'image' ||
    step.profile.engine !== 'comfy' ||
    snapshot.sheetIngredients !== undefined ||
    !pitches ||
    adopted.length > pitches
  )
    invalidSheetRun()
  const ready = adopted.length === pitches
  const units = ready
    ? planDailyDreamChainedSheetUnits(
        snapshot,
        adopted.map((unit) => unit.entityId),
      )
    : []
  // A chained 3D run also owes one mesh per reference view.
  const meshes = isMeshRecipe(snapshot.recipe) ? units.length : 0
  if (
    ready &&
    (!units.length ||
      units.length + pitches + meshes !== snapshot.maxArtifacts ||
      units.length > 20 ||
      pitches > 5)
  )
    invalidSheetRun()
  return { step, units, checkpointId: step.profile.checkpointId, ready }
}

export function assertSheetPin(
  pin: SheetPin,
  source: {
    characterId: number
    artImageId: number
    sourceImageHash: string
    compactPrompt: string
  },
) {
  if (
    pin.characterId !== source.characterId ||
    pin.sourceImageId !== source.artImageId ||
    pin.sourceImageHash !== source.sourceImageHash ||
    pin.promptDigest !== sha256(source.compactPrompt)
  )
    invalidSheetRun()
}

/** The run's immutable preparation digest and the appended execution receipt
 * are both checked. Existing prepared plans without this extension are valid.
 * The execution prefix contains at most one outstanding ArtJob. */
export function readSheetSnapshot(row: {
  userId: number
  requestKey: string
  requestDigest: string
  snapshotDigest: string
  snapshot: unknown
  isPublic: boolean
  isMature: boolean
  status: string
}) {
  assertDailyDreamRunReplay(row, row.requestKey, row.requestDigest)
  const snapshot = row.snapshot as SheetSnapshot
  if (
    !snapshot ||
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
    invalidSheetRun()
  const chained = isChainedMaterializeRecipe(snapshot.recipe)
  // The adoption ledger that names a chained run's characters is validated
  // by its own contract before any view is planned from it.
  if (chained) readMaterializeSnapshot(row)
  const plan = directSheetPlan(snapshot)
  const execution = snapshot.sheetExecution
  if (!execution) {
    if (
      chained
        ? row.status === 'DELIVERED' ||
          (row.status === 'PREPARED') !== !snapshot.materialization
        : row.status !== 'PREPARED'
    )
      invalidSheetRun()
    return { snapshot, ...plan, execution: null }
  }
  if (!plan.ready || (row.status !== 'ACTIVE' && row.status !== 'DELIVERED'))
    invalidSheetRun()
  const ids = [...new Set(plan.units.map((unit) => unit.characterId))]
  if (
    execution.version !== 1 ||
    !Array.isArray(execution.pins) ||
    !Array.isArray(execution.units) ||
    execution.pins.length !== ids.length ||
    execution.units.length > plan.units.length ||
    execution.pins.some(
      (pin, i) =>
        pin.characterId !== ids[i] ||
        !positive(pin.sourceImageId) ||
        !digest(pin.sourceImageHash) ||
        !digest(pin.promptDigest),
    ) ||
    new Set(execution.units.map((unit) => unit.jobId)).size !==
      execution.units.length
  )
    invalidSheetRun()
  const allJobIds = new Set<number>()
  for (const [index, unit] of execution.units.entries()) {
    const history =
      unit.supersededJobIds === undefined ? [] : unit.supersededJobIds
    if (!Array.isArray(history) || history.length > MAX_EXPLICIT_SHEET_RETRIES)
      invalidSheetRun()
    for (const id of [...history, unit.jobId]) {
      if (!positive(id) || allJobIds.has(id)) invalidSheetRun()
      allJobIds.add(id)
    }
    const planned = plan.units[index]!
    const tag = unit.receipt.tag
    const pin = execution.pins.find(
      (item) => item.characterId === planned.characterId,
    )!
    if (
      !positive(unit.jobId) ||
      unit.receipt.requestKey !== planned.requestKey ||
      canonicalJson(unit.receipt.scope) !== canonicalJson(snapshot.scope) ||
      tag.version !== 1 ||
      tag.runKey !== snapshot.requestKey ||
      tag.stepKey !== planned.stepKey ||
      tag.characterId !== planned.characterId ||
      tag.ordinal !== planned.ordinal ||
      tag.profileDigest !== planned.profileDigest ||
      tag.sourceImageId !== pin.sourceImageId ||
      tag.sourceImageHash !== pin.sourceImageHash ||
      !digest(tag.workflowDigest) ||
      tag.seed !==
        Number.parseInt(sha256(planned.requestKey).slice(0, 7), 16) ||
      (unit.deliveredArtImageId !== null &&
        !positive(unit.deliveredArtImageId)) ||
      (unit.deliveredArtImageId === null &&
        index !== execution.units.length - 1)
    )
      invalidSheetRun()
  }
  const complete =
    execution.units.length === plan.units.length &&
    execution.units.every((unit) => unit.deliveredArtImageId !== null)
  // A 3D run stays ACTIVE after its last reference view: its meshes follow.
  if (
    isMeshRecipe(snapshot.recipe)
      ? row.status === 'DELIVERED' && !complete
      : (row.status === 'DELIVERED') !== complete
  )
    invalidSheetRun()
  return { snapshot, ...plan, execution }
}

export function canCancelDailyDreamSheetJob(job: {
  status: string
  claimedAt: unknown
  claimedBy: unknown
  artImageId: unknown
}): boolean {
  return (
    ['PENDING', 'FAILED', 'CANCELLED'].includes(job.status) &&
    job.claimedAt === null &&
    job.claimedBy === null &&
    job.artImageId === null
  )
}

/** A manual retry replaces only the last undelivered, terminal failed job.
 * Keep prior job IDs as durable evidence; never reset an attempt counter. */
export function canRetryDailyDreamSheetJob(
  job: {
    status: string
    claimedAt: unknown
    claimedBy: unknown
    artImageId: unknown
  },
  unit: SheetUnit,
): boolean {
  return (
    job.status === 'FAILED' &&
    canCancelDailyDreamSheetJob(job) &&
    unit.deliveredArtImageId === null &&
    (unit.supersededJobIds?.length ?? 0) < MAX_EXPLICIT_SHEET_RETRIES
  )
}
export function replaceFailedSheetUnit(
  execution: SheetExecution,
  oldId: number,
  newId: number,
): SheetExecution {
  const unit = execution.units.at(-1)
  if (
    !unit ||
    unit.jobId !== oldId ||
    unit.deliveredArtImageId !== null ||
    !positive(newId) ||
    (unit.supersededJobIds?.length ?? 0) >= MAX_EXPLICIT_SHEET_RETRIES ||
    execution.units.some(
      (row) => row.jobId === newId || row.supersededJobIds?.includes(newId),
    )
  )
    invalidSheetRun()
  return {
    ...execution,
    units: [
      ...execution.units.slice(0, -1),
      {
        ...unit,
        jobId: newId,
        supersededJobIds: [...(unit.supersededJobIds ?? []), oldId],
      },
    ],
  }
}

/** Bounded telemetry only, never authority to attach or admit work. The
 * full payload and current source ACL are revalidated by the write endpoints. */
export function projectDailyDreamCurrentView(
  unit: SheetUnit,
  job:
    | {
        id: number
        userId: number
        projectSlug: string | null
        engine: string
        attemptFingerprint: string | null
        status: string
        claimedAt: unknown
        claimedBy: unknown
        artImageId: unknown
      }
    | undefined,
): DailyDreamCurrentView {
  const unavailable: DailyDreamCurrentView = {
    state: 'UNAVAILABLE',
    retryAllowed: false,
    cancelAllowed: false,
  }
  if (
    !job ||
    unit.deliveredArtImageId !== null ||
    job.id !== unit.jobId ||
    job.userId !== unit.receipt.scope.userId ||
    job.projectSlug !== 'daily-dream-studio' ||
    job.engine !== 'COMFY' ||
    job.attemptFingerprint !== artRequestKeyFingerprint(unit.receipt.requestKey)
  )
    return unavailable
  // A finished render that cannot be attached must not strand its run: the
  // member may still close the run, leaving the image as ordinary art.
  if (job.status === 'DONE')
    return positive(job.artImageId)
      ? { ...unavailable, state: 'AWAITING_DELIVERY', cancelAllowed: true }
      : unavailable
  if (
    job.status !== 'PENDING' &&
    job.status !== 'RUNNING' &&
    job.status !== 'FAILED' &&
    job.status !== 'CANCELLED'
  )
    return unavailable
  return {
    state: job.status,
    retryAllowed: canRetryDailyDreamSheetJob(job, unit),
    cancelAllowed: canCancelDailyDreamSheetJob(job),
  }
}
