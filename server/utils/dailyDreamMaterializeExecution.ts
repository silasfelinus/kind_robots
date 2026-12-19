import {
  advanceDailyDreamMeshRun,
  cancelDailyDreamMeshRun,
  meshPhaseReady,
  retryDailyDreamMeshRun,
} from './dailyDreamMeshExecution'
import { createError } from 'h3'
import prisma from './prisma'
import { canonicalJson, sha256 } from './artJobProvenance'
import {
  dailyDreamDraftWhere,
  type DailyDreamMemberAuth,
} from './dailyDreamRequests'
import {
  cancelPreparedDailyDreamRecipeRun,
  readDailyDreamRecipeRun,
} from './dailyDreamChainRuns'
import { resolveDailyDreamChainCatalogSources } from './dailyDreamChainSourceCatalog'
import { resolveDailyDreamChainProfiles } from './dailyDreamChainProfiles'
import { resolveDailyDreamReferenceCard } from './dailyDreamReferences'
import { textJobDefaultsFromEnv } from './textJobContract'
import { resolveDailyDreamImageModel } from './dailyDreamImageModels'
import {
  advanceDailyDreamSheetRun,
  cancelDailyDreamSheetRun,
  retryDailyDreamSheetRun,
} from './dailyDreamSheetExecution'
import {
  invalidMaterializeRun,
  isChainedMaterializeRecipe,
  isDirectMaterializeRecipe,
  readMaterializeSnapshot,
  type MaterializeExecution,
  type MaterializeSnapshot,
  type MaterializedUnit,
} from './dailyDreamMaterializeContract'
import { DAILY_DREAM_RECIPE_TAXONOMIES } from '~/utils/dailyDreamRequest'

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
function nextSnapshot(
  snapshot: MaterializeSnapshot,
  materialization: MaterializeExecution,
) {
  const value = { ...snapshot, materialization }
  return { snapshot: value, snapshotDigest: sha256(canonicalJson(value)) }
}

/** The frozen pitches must still be the owner's current approved selections
 * with unchanged content, and the frozen text profile must still resolve. */
async function revalidate(
  snapshot: MaterializeSnapshot,
  auth: DailyDreamMemberAuth,
) {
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
    invalidMaterializeRun()
}

/** Explicit member action. Adopts, in frozen order, the catalog resource each
 * approved pitch's own request has delivered. Creates no catalog row, TextJob
 * or ArtJob: a pitch still being created simply reports WAITING. */
export async function advanceDailyDreamMaterializeRun(
  auth: DailyDreamMemberAuth,
  id: number,
  revision: number,
) {
  const row = await readDailyDreamRecipeRun(auth, id)
  if (row.revision !== revision) changed()
  const { snapshot, kind, entityType, units, execution, chained } =
    readMaterializeSnapshot(row)
  if (row.status === 'DELIVERED') return { state: 'DELIVERED', run: row }
  if (row.status !== 'PREPARED' && row.status !== 'ACTIVE') changed()
  if (execution?.units.length === units.length) changed()
  await revalidate(snapshot, auth)
  const scope = snapshot.scope
  const adopted: MaterializedUnit[] = [...(execution?.units ?? [])]
  const taken = new Set(adopted.map((unit) => unit.entityId))
  for (const planned of units.slice(adopted.length)) {
    const pitch = await prisma.dailyDreamPitch.findFirst({
      where: {
        id: planned.pitchId,
        Request: { userId: scope.userId },
        Output: { selectedPitchId: planned.pitchId },
      },
      select: {
        round: true,
        Output: {
          select: {
            status: true,
            pitchRound: true,
            entityType: true,
            entityId: true,
          },
        },
      },
    })
    if (!pitch || pitch.round !== pitch.Output.pitchRound)
      invalidMaterializeRun()
    const output = pitch.Output
    if (output.status !== 'DELIVERED') break
    const entityId = output.entityId
    if (
      output.entityType !== entityType ||
      typeof entityId !== 'number' ||
      taken.has(entityId)
    )
      invalidMaterializeRun()
    // The created resource must itself still be visible in the run's scope.
    const card = await resolveDailyDreamReferenceCard(
      kind,
      { user: auth.user, isAdmin: auth.isAdmin, ...scope },
      entityId,
    )
    if (card.id !== entityId) invalidMaterializeRun()
    taken.add(entityId)
    adopted.push({
      requestKey: planned.requestKey,
      pitchId: planned.pitchId,
      entityType,
      entityId,
    })
  }
  if (adopted.length === (execution?.units.length ?? 0))
    return { state: 'WAITING', run: row }
  // A chained run's views are still to come after its last adoption.
  const complete = !chained && adopted.length === units.length
  const won = await prisma.dailyDreamRecipeRun.updateMany({
    where: { ...fence(row), ...dailyDreamDraftWhere(auth) },
    data: {
      ...nextSnapshot(snapshot, { version: 1, units: adopted }),
      status: complete ? 'DELIVERED' : 'ACTIVE',
      revision: { increment: 1 },
    },
  })
  if (won.count !== 1) changed()
  return {
    state: complete ? 'DELIVERED' : 'MATERIALIZED',
    run: await readDailyDreamRecipeRun(auth, id),
  }
}

/** Nothing is in flight for an approved-pitch run, so cancelling only closes
 * the ledger; resources already adopted stay recorded. */
export async function cancelDailyDreamMaterializeRun(
  auth: DailyDreamMemberAuth,
  id: number,
  revision: number,
) {
  const row = await readDailyDreamRecipeRun(auth, id)
  if (row.status === 'PREPARED' || row.status === 'CANCELLED')
    return cancelPreparedDailyDreamRecipeRun(auth, id, revision)
  if (row.status !== 'ACTIVE' || row.revision !== revision) changed()
  readMaterializeSnapshot(row)
  const won = await prisma.dailyDreamRecipeRun.updateMany({
    where: { ...fence(row), ...dailyDreamDraftWhere(auth) },
    data: { status: 'CANCELLED', revision: { increment: 1 } },
  })
  if (won.count !== 1) changed()
  return readDailyDreamRecipeRun(auth, id)
}

/** True while the run's next step is adopting an approved pitch's resource:
 * always for a direct run, and for a chained run until every pitch is in. */
async function isMaterializeRun(auth: DailyDreamMemberAuth, id: number) {
  const row = await readDailyDreamRecipeRun(auth, id)
  const snapshot = row.snapshot as MaterializeSnapshot | null
  if (isDirectMaterializeRecipe(snapshot?.recipe)) return true
  if (!isChainedMaterializeRecipe(snapshot?.recipe)) return false
  return (
    (snapshot!.materialization?.units.length ?? 0) <
    (snapshot!.sources[0]?.artifacts.length ?? 0)
  )
}

/** One member action per run, routed by the frozen recipe's shape. */
export async function advanceDailyDreamRecipeRun(
  auth: DailyDreamMemberAuth,
  id: number,
  revision: number,
) {
  if (await isMaterializeRun(auth, id))
    return advanceDailyDreamMaterializeRun(auth, id, revision)
  return meshPhaseReady(await readDailyDreamRecipeRun(auth, id))
    ? advanceDailyDreamMeshRun(auth, id, revision)
    : advanceDailyDreamSheetRun(auth, id, revision)
}
export async function cancelDailyDreamRecipeRun(
  auth: DailyDreamMemberAuth,
  id: number,
  revision: number,
) {
  if (await isMaterializeRun(auth, id))
    return cancelDailyDreamMaterializeRun(auth, id, revision)
  return meshPhaseReady(await readDailyDreamRecipeRun(auth, id))
    ? cancelDailyDreamMeshRun(auth, id, revision)
    : cancelDailyDreamSheetRun(auth, id, revision)
}
/** A retry replaces the one failed job a run is waiting on: a 3D model in
 * the mesh phase, otherwise a reference or sheet view. */
export async function retryDailyDreamRecipeRun(
  auth: DailyDreamMemberAuth,
  id: number,
  revision: number,
) {
  return meshPhaseReady(await readDailyDreamRecipeRun(auth, id))
    ? retryDailyDreamMeshRun(auth, id, revision)
    : retryDailyDreamSheetRun(auth, id, revision)
}
