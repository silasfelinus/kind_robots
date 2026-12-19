import { createError } from 'h3'
import { canonicalJson, sha256 } from './artJobProvenance'
import type { FrozenDailyDreamRun } from './dailyDreamChainRunContract'
import type { DailyDreamCurrentView } from '~/utils/dailyDreamPreparedRuns'
import {
  MESH3D_REVISION,
  isMesh3dProfile,
  type Mesh3dProfile,
  type Mesh3dSubmission,
} from '~/utils/mesh3dArtJob'

export type MeshDelivery = {
  sha256: string
  bytes: number
  deliveryReceiptSha256: string
}
/** Character runs name the character a reference view was rendered for;
 * object runs name the reward whose own art is the reference. */
export type MeshUnit = {
  characterId?: number
  rewardId?: number
  referenceArtImageId: number
  requestKey: string
  jobId: number
  /** Failed mesh jobs an explicit retry replaced, oldest first. */
  supersededJobIds?: number[]
  delivered: MeshDelivery | null
}
export type MeshReferencePin = { rewardId: number; artImageId: number }
export type MeshExecution = {
  version: 1
  units: MeshUnit[]
  /** Object runs only: each reward's art, pinned on the first mesh. */
  references?: MeshReferencePin[]
}
export type MeshReference = { subjectId: number; artImageId: number }
export const MAX_EXPLICIT_MESH_RETRIES = 3

export function invalidMeshRun(): never {
  throw createError({
    statusCode: 400,
    message: '3D run is unsupported, unavailable or changed.',
  })
}

const positive = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value > 0 &&
  value <= 2147483647
const digest = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)

type Recipe = FrozenDailyDreamRun['recipe']
type Step = Recipe['steps'][number]
export type MeshShape = {
  subject: 'character' | 'reward'
  /** Approved character pitches adopted first, then referenced. */
  chained: boolean
  reference: Step | null
  mesh: Step
}

const plain = (step: Step) =>
  !step.ingredients.length && !step.assets.length && !step.review

function referenceStep(
  step: Step | undefined,
  from: 'source' | 'step',
  key: string,
) {
  return Boolean(
    step &&
    step.operation === 'reference-image' &&
    step.subject.from === from &&
    step.subject.key === key &&
    step.profile.lane === 'image' &&
    step.profile.engine === 'comfy' &&
    plain(step),
  )
}
function meshStep(
  step: Step | undefined,
  from: 'source' | 'step',
  key: string,
) {
  return Boolean(
    step &&
    step.operation === 'mesh' &&
    step.subject.from === from &&
    step.subject.key === key &&
    step.profile.lane === 'mesh' &&
    isMesh3dProfile(step.profile.profileKey) &&
    step.variants === 1 &&
    plain(step),
  )
}

/** The three supported 3D shapes. Existing characters get one reference view
 * each, then one static mesh per view. Approved character pitches are first
 * adopted as the characters their own requests created, then the same. A
 * reward is an object whose own art is the reference, so it is meshed
 * directly. Locations, ingredients, review and rigging stay fail-closed. */
export function meshRecipeShape(recipe: Recipe | undefined): MeshShape | null {
  const source = recipe?.sources?.[0]
  const steps = recipe?.steps ?? []
  if (!recipe || recipe.sources.length !== 1 || !source) return null
  const [first, second, third] = steps
  if (
    steps.length === 1 &&
    source.kind === 'reward' &&
    source.mode !== 'approved-pitches' &&
    meshStep(first, 'source', source.key)
  )
    return { subject: 'reward', chained: false, reference: null, mesh: first! }
  if (source.kind !== 'character') return null
  if (
    steps.length === 2 &&
    source.mode !== 'approved-pitches' &&
    referenceStep(first, 'source', source.key) &&
    meshStep(second, 'step', first!.key)
  )
    return {
      subject: 'character',
      chained: false,
      reference: first!,
      mesh: second!,
    }
  if (
    steps.length === 3 &&
    source.mode === 'approved-pitches' &&
    first?.operation === 'materialize' &&
    first.subject.from === 'source' &&
    first.subject.key === source.key &&
    first.profile.lane === 'text' &&
    first.variants === 1 &&
    plain(first) &&
    referenceStep(second, 'step', first.key) &&
    second!.variants === 1 &&
    meshStep(third, 'step', second!.key)
  )
    return {
      subject: 'character',
      chained: true,
      reference: second!,
      mesh: third!,
    }
  return null
}

export function isMeshRecipe(recipe: Recipe | undefined): boolean {
  return meshRecipeShape(recipe) !== null
}
export function isChainedMeshRecipe(recipe: Recipe | undefined): boolean {
  return meshRecipeShape(recipe)?.chained === true
}
/** Character 3D runs render their references through the sheet path first. */
export function meshNeedsReferenceViews(recipe: Recipe | undefined): boolean {
  return meshRecipeShape(recipe)?.subject === 'character'
}

/** One mesh request per reference image, in reference order. The key and
 * seed derive only from frozen identities, so a replay names the same ArtJob
 * instead of spending the GPU twice. */
export function planDailyDreamMeshUnits(
  snapshot: FrozenDailyDreamRun,
  references: readonly MeshReference[],
) {
  const shape = meshRecipeShape(snapshot.recipe)
  if (!shape) invalidMeshRun()
  const step = shape.mesh
  const profile = (step.profile as { profileKey: string })
    .profileKey as Mesh3dProfile
  const frozen = snapshot.profiles.find((row) => row.stepKey === step.key)
  if (
    !frozen ||
    !digest(frozen.digest) ||
    !references.length ||
    references.length > 20 ||
    new Set(references.map((row) => row.artImageId)).size !== references.length
  )
    invalidMeshRun()
  return references.map(({ subjectId, artImageId }) => {
    if (!positive(subjectId) || !positive(artImageId)) invalidMeshRun()
    const requestKey =
      'ddmesh:' +
      sha256(
        canonicalJson({
          version: 1,
          userId: snapshot.scope.userId,
          runKey: snapshot.requestKey,
          stepKey: step.key,
          referenceArtImageId: artImageId,
          profileDigest: frozen.digest,
        }),
      )
    const submission: Mesh3dSubmission = {
      requestKey,
      priority: 0,
      payload: {
        media: 'mesh-3d',
        mesh3d: {
          schemaVersion: MESH3D_REVISION,
          profile,
          referenceArtImageId: artImageId,
          seed: Number.parseInt(sha256(requestKey).slice(0, 7), 16),
        },
      },
    }
    return {
      subject: shape.subject,
      subjectId,
      referenceArtImageId: artImageId,
      submission,
    }
  })
}

/** An object run's pinned rewards must be exactly its frozen sources, in
 * order, each with one distinct reference image. */
export function readMeshReferencePins(
  value: unknown,
  sourceIds: readonly number[],
): MeshReference[] {
  if (
    !Array.isArray(value) ||
    value.length !== sourceIds.length ||
    !value.length
  )
    invalidMeshRun()
  return value.map((pin, index) => {
    const row = pin as MeshReferencePin
    if (
      !row ||
      Object.keys(row).length !== 2 ||
      row.rewardId !== sourceIds[index] ||
      !positive(row.artImageId)
    )
      invalidMeshRun()
    return { subjectId: row.rewardId, artImageId: row.artImageId }
  })
}

/** The mesh ledger is an ordered prefix of the planned units with at most one
 * undelivered job, always the last. Retries keep every replaced job ID. */
export function readMeshExecution(
  value: unknown,
  planned: ReturnType<typeof planDailyDreamMeshUnits>,
  status: string,
): MeshExecution | null {
  if (value === undefined) {
    if (status === 'DELIVERED') invalidMeshRun()
    return null
  }
  const execution = value as MeshExecution
  if (
    !execution ||
    execution.version !== 1 ||
    !Array.isArray(execution.units) ||
    !execution.units.length ||
    execution.units.length > planned.length
  )
    invalidMeshRun()
  const jobs = new Set<number>()
  for (const [index, unit] of execution.units.entries()) {
    const plan = planned[index]!
    const delivered = unit.delivered
    const history = unit.supersededJobIds ?? []
    const named =
      plan.subject === 'reward'
        ? unit.rewardId === plan.subjectId && unit.characterId === undefined
        : unit.characterId === plan.subjectId && unit.rewardId === undefined
    if (!Array.isArray(history) || history.length > MAX_EXPLICIT_MESH_RETRIES)
      invalidMeshRun()
    for (const id of [...history, unit.jobId]) {
      if (!positive(id) || jobs.has(id)) invalidMeshRun()
      jobs.add(id)
    }
    if (
      !named ||
      unit.referenceArtImageId !== plan.referenceArtImageId ||
      unit.requestKey !== plan.submission.requestKey ||
      (delivered === null
        ? index !== execution.units.length - 1
        : !delivered ||
          !digest(delivered.sha256) ||
          !digest(delivered.deliveryReceiptSha256) ||
          !positive(delivered.bytes))
    )
      invalidMeshRun()
  }
  const complete =
    execution.units.length === planned.length &&
    execution.units.every((unit) => unit.delivered !== null)
  if ((status === 'DELIVERED') !== complete) invalidMeshRun()
  return execution
}

/** A retry replaces only the last undelivered, unclaimed, failed mesh job,
 * keeping the failed ID as evidence. */
export function canRetryDailyDreamMeshJob(
  job: {
    status: string
    claimedAt: unknown
    claimedBy: unknown
    artImageId: unknown
  },
  unit: MeshUnit,
): boolean {
  return (
    job.status === 'FAILED' &&
    job.claimedAt === null &&
    job.claimedBy === null &&
    job.artImageId === null &&
    unit.delivered === null &&
    (unit.supersededJobIds?.length ?? 0) < MAX_EXPLICIT_MESH_RETRIES
  )
}
export function replaceFailedMeshUnit(
  execution: MeshExecution,
  oldId: number,
  newId: number,
): MeshExecution {
  const unit = execution.units.at(-1)
  if (
    !unit ||
    unit.jobId !== oldId ||
    unit.delivered !== null ||
    !positive(newId) ||
    (unit.supersededJobIds?.length ?? 0) >= MAX_EXPLICIT_MESH_RETRIES ||
    execution.units.some(
      (row) => row.jobId === newId || row.supersededJobIds?.includes(newId),
    )
  )
    invalidMeshRun()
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

/** Bounded telemetry for the run list, never authority: a finished job still
 * needs an advance to verify and record its delivery receipt. */
export function projectDailyDreamMeshView(
  unit: MeshUnit,
  fingerprint: string,
  userId: number,
  job:
    | {
        id: number
        userId: number
        projectSlug: string | null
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
    unit.delivered !== null ||
    job.id !== unit.jobId ||
    job.userId !== userId ||
    job.projectSlug !== 'holodeck' ||
    job.attemptFingerprint !== fingerprint
  )
    return unavailable
  if (job.status === 'DONE')
    return {
      state: 'AWAITING_DELIVERY',
      retryAllowed: false,
      cancelAllowed: true,
    }
  if (!['PENDING', 'RUNNING', 'FAILED', 'CANCELLED'].includes(job.status))
    return unavailable
  return {
    state: job.status as DailyDreamCurrentView['state'],
    retryAllowed: canRetryDailyDreamMeshJob(job, unit),
    cancelAllowed: job.status !== 'RUNNING',
  }
}
