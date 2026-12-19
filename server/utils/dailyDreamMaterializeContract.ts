import { createError } from 'h3'
import { canonicalJson } from './artJobProvenance'
import {
  assertDailyDreamRunReplay,
  dailyDreamRunRequestDigest,
  planInitialDailyDreamMaterializeUnits,
  type FrozenDailyDreamRun,
} from './dailyDreamChainRunContract'
import type { DailyDreamReferenceKind } from '~/utils/dailyDreamIdentity'
import { isChainedMeshRecipe } from './dailyDreamMeshContract'

/** The catalog table a delivered Dream Studio output of each kind lands in. */
export const DAILY_DREAM_MATERIALIZE_ENTITY_TYPES: Partial<
  Record<DailyDreamReferenceKind, string>
> = {
  vibe: 'dream',
  location: 'dream',
  character: 'character',
  reward: 'reward',
  scenario: 'scenario',
}

export type MaterializedUnit = {
  requestKey: string
  pitchId: number
  entityType: string
  entityId: number
}
export type MaterializeExecution = { version: 1; units: MaterializedUnit[] }
export type MaterializeSnapshot = FrozenDailyDreamRun & {
  materialization?: MaterializeExecution
}

export function invalidMaterializeRun(): never {
  throw createError({
    statusCode: 400,
    message: 'Approved-pitch run is unsupported, unavailable or changed.',
  })
}

const positive = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value > 0 &&
  value <= 2147483647

/** One approved-pitch source feeding one materialize step, one resource per
 * pitch. Nothing is generated: each pitch's own Dream Studio request creates
 * its resource, and the run adopts that result, so a pitch can never be
 * materialized twice. Variants, ingredients and review stay fail-closed. */
function materializesFirst(
  recipe: FrozenDailyDreamRun['recipe'] | undefined,
  steps: number,
): boolean {
  const step = recipe?.steps?.[0]
  const source = recipe?.sources?.[0]
  return Boolean(
    recipe &&
    recipe.steps.length === steps &&
    recipe.sources.length === 1 &&
    step &&
    source &&
    step.operation === 'materialize' &&
    step.subject.from === 'source' &&
    step.subject.key === source.key &&
    source.mode === 'approved-pitches' &&
    DAILY_DREAM_MATERIALIZE_ENTITY_TYPES[source.kind] !== undefined &&
    step.profile.lane === 'text' &&
    step.variants === 1 &&
    !step.ingredients.length &&
    !step.assets.length &&
    !step.review,
  )
}
export function isDirectMaterializeRecipe(
  recipe: FrozenDailyDreamRun['recipe'] | undefined,
): boolean {
  return materializesFirst(recipe, 1)
}

/** Approved character pitches, created by their own requests, then turned
 * into character-sheet views by the existing sheet executor. */
export function isChainedSheetRecipe(
  recipe: FrozenDailyDreamRun['recipe'] | undefined,
): boolean {
  if (!materializesFirst(recipe, 2)) return false
  const [first, sheet] = recipe!.steps
  return Boolean(
    recipe!.sources[0]!.kind === 'character' &&
    first &&
    sheet &&
    sheet.operation === 'character-sheet' &&
    sheet.subject.from === 'step' &&
    sheet.subject.key === first.key &&
    sheet.profile.lane === 'image' &&
    sheet.profile.engine === 'comfy' &&
    !sheet.ingredients.length &&
    !sheet.assets.length &&
    !sheet.review,
  )
}

/** Any recipe whose created resources feed later image or mesh steps. */
export function isChainedMaterializeRecipe(
  recipe: FrozenDailyDreamRun['recipe'] | undefined,
): boolean {
  return isChainedSheetRecipe(recipe) || isChainedMeshRecipe(recipe)
}

export function directMaterializePlan(snapshot: FrozenDailyDreamRun) {
  const chained = isChainedMaterializeRecipe(snapshot.recipe)
  if (!chained && !isDirectMaterializeRecipe(snapshot.recipe))
    invalidMaterializeRun()
  const source = snapshot.recipe.sources[0]!
  const units = planInitialDailyDreamMaterializeUnits(snapshot)
  const views = chained ? units.length * snapshot.recipe.steps[1]!.variants : 0
  // A chained 3D run owes one mesh per reference view after its views.
  const meshes = isChainedMeshRecipe(snapshot.recipe) ? views : 0
  if (
    !units.length ||
    units.length > (chained ? 5 : 100) ||
    views > 20 ||
    units.length + views + meshes !== snapshot.maxArtifacts ||
    new Set(units.map((unit) => unit.pitchId)).size !== units.length
  )
    invalidMaterializeRun()
  return {
    kind: source.kind,
    entityType: DAILY_DREAM_MATERIALIZE_ENTITY_TYPES[source.kind]!,
    units,
    chained,
  }
}

/** Checks the immutable preparation digest and the appended adoption ledger.
 * The ledger is an ordered prefix of the planned units. */
export function readMaterializeSnapshot(row: {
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
  const snapshot = row.snapshot as MaterializeSnapshot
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
    invalidMaterializeRun()
  const plan = directMaterializePlan(snapshot)
  const execution = snapshot.materialization
  if (!execution) {
    if (row.status !== 'PREPARED' && row.status !== 'CANCELLED')
      invalidMaterializeRun()
    return { snapshot, ...plan, execution: null }
  }
  if (
    !['ACTIVE', 'DELIVERED', 'CANCELLED'].includes(row.status) ||
    execution.version !== 1 ||
    !Array.isArray(execution.units) ||
    !execution.units.length ||
    execution.units.length > plan.units.length ||
    new Set(execution.units.map((unit) => unit.entityId)).size !==
      execution.units.length
  )
    invalidMaterializeRun()
  for (const [index, unit] of execution.units.entries()) {
    const planned = plan.units[index]!
    if (
      unit.requestKey !== planned.requestKey ||
      unit.pitchId !== planned.pitchId ||
      unit.entityType !== plan.entityType ||
      !positive(unit.entityId)
    )
      invalidMaterializeRun()
  }
  const complete = execution.units.length === plan.units.length
  // A chained run stays ACTIVE after its last adoption: its views follow.
  if (plan.chained) {
    if (row.status === 'DELIVERED' && !complete) invalidMaterializeRun()
  } else {
    if ((row.status === 'DELIVERED') !== complete && row.status !== 'CANCELLED')
      invalidMaterializeRun()
    if (row.status === 'CANCELLED' && complete) invalidMaterializeRun()
  }
  return { snapshot, ...plan, execution }
}
