import { createError } from 'h3'
import { canonicalJson, sha256 } from './artJobProvenance'
import type { FrozenDailyDreamRun } from './dailyDreamChainRunContract'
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
export type MeshUnit = {
  characterId: number
  referenceArtImageId: number
  requestKey: string
  jobId: number
  delivered: MeshDelivery | null
}
export type MeshExecution = { version: 1; units: MeshUnit[] }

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

/** Existing characters, one reference-image step on a named checkpoint, then
 * one static mesh per reference. Rewards, locations, approved pitches,
 * ingredients, review and rigging stay fail-closed. */
export function isMeshRecipe(
  recipe: FrozenDailyDreamRun['recipe'] | undefined,
): boolean {
  const source = recipe?.sources?.[0]
  const [reference, mesh] = recipe?.steps ?? []
  return Boolean(
    recipe &&
    recipe.sources.length === 1 &&
    recipe.steps.length === 2 &&
    source &&
    reference &&
    mesh &&
    source.kind === 'character' &&
    source.mode !== 'approved-pitches' &&
    reference.operation === 'reference-image' &&
    reference.subject.from === 'source' &&
    reference.subject.key === source.key &&
    reference.profile.lane === 'image' &&
    reference.profile.engine === 'comfy' &&
    !reference.ingredients.length &&
    !reference.assets.length &&
    !reference.review &&
    mesh.operation === 'mesh' &&
    mesh.subject.from === 'step' &&
    mesh.subject.key === reference.key &&
    mesh.profile.lane === 'mesh' &&
    isMesh3dProfile(mesh.profile.profileKey) &&
    mesh.variants === 1 &&
    !mesh.ingredients.length &&
    !mesh.assets.length &&
    !mesh.review,
  )
}

/** One mesh request per delivered reference image, in reference order. The
 * key and seed derive only from frozen identities, so a replay names the same
 * ArtJob instead of spending the GPU twice. */
export function planDailyDreamMeshUnits(
  snapshot: FrozenDailyDreamRun,
  references: readonly { characterId: number; artImageId: number }[],
) {
  if (!isMeshRecipe(snapshot.recipe)) invalidMeshRun()
  const step = snapshot.recipe.steps[1]!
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
  return references.map(({ characterId, artImageId }) => {
    if (!positive(characterId) || !positive(artImageId)) invalidMeshRun()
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
    return { characterId, referenceArtImageId: artImageId, submission }
  })
}

/** The mesh ledger is an ordered prefix of the planned units with at most one
 * undelivered job, always the last. */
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
    execution.units.length > planned.length ||
    new Set(execution.units.map((unit) => unit.jobId)).size !==
      execution.units.length
  )
    invalidMeshRun()
  for (const [index, unit] of execution.units.entries()) {
    const plan = planned[index]!
    const delivered = unit.delivered
    if (
      !positive(unit.jobId) ||
      unit.characterId !== plan.characterId ||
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
