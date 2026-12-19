import { createError } from 'h3'
import { canonicalJson, sha256 } from './artJobProvenance'
import {
  planDailyDreamRecipeChain,
  type DailyDreamRecipeChain,
} from '~/utils/dailyDreamRecipeChain'
import { dailyDreamKey } from '~/utils/dailyDreamIdentity'
import type { ChainSourceReceipt } from './dailyDreamChainSources'
import type { DailyDreamChainProfileReceipt } from './dailyDreamChainProfiles'
import {
  directSheetIngredientStep,
  readSheetIngredientReceipt,
  type SheetIngredientReceipt,
} from './dailyDreamSheetIngredients'

type Scope = { userId: number; isPublic: boolean; isMature: boolean }
type IdentityProfile = Pick<
  DailyDreamChainProfileReceipt,
  'stepKey' | 'capability' | 'digest'
>
const isDigest = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const positiveId = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value > 0 &&
  value <= 2147483647

function invalid(): never {
  throw createError({
    statusCode: 400,
    message: 'Invalid recipe preparation or frozen receipt.',
  })
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid()
  return value as Record<string, unknown>
}
function exactKeys(row: Record<string, unknown>, keys: readonly string[]) {
  if (
    Object.keys(row).length !== keys.length ||
    Object.keys(row).some((key) => !keys.includes(key))
  )
    invalid()
}

export function normalizeDailyDreamRunPreparation(
  raw: unknown,
  taxonomies: readonly string[],
) {
  const row = record(raw)
  exactKeys(row, ['requestKey', 'recipe', 'isPublic', 'isMature'])
  if (typeof row.isPublic !== 'boolean' || typeof row.isMature !== 'boolean')
    invalid()
  try {
    return {
      requestKey: dailyDreamKey(row.requestKey),
      isPublic: row.isPublic,
      isMature: row.isMature,
      plan: planDailyDreamRecipeChain(row.recipe, taxonomies),
    }
  } catch {
    return invalid()
  }
}

export function dailyDreamRunRequestDigest(
  scope: Scope,
  requestKey: string,
  recipe: DailyDreamRecipeChain,
) {
  return sha256(canonicalJson({ version: 1, scope, requestKey, recipe }))
}

export function freezeDailyDreamRun(
  preparation: ReturnType<typeof normalizeDailyDreamRunPreparation>,
  userId: number,
  sources: readonly ChainSourceReceipt[],
  profiles: readonly DailyDreamChainProfileReceipt[],
  sheetIngredients?: SheetIngredientReceipt,
) {
  const { plan, requestKey, isPublic, isMature } = preparation
  if (
    !positiveId(userId) ||
    sources.length !== plan.recipe.sources.length ||
    profiles.length !== plan.steps.length
  )
    invalid()
  const frozenSources = plan.recipe.sources.map((source, index) => {
    const receipt = sources[index]
    const fixed =
      source.mode === 'fixed'
        ? [source.id]
        : source.mode === 'random'
          ? undefined
          : source.ids
    const expectedCount =
      source.mode === 'random' ? source.count : fixed!.length
    if (
      !receipt ||
      receipt.key !== source.key ||
      receipt.artifacts.length !== expectedCount ||
      new Set(receipt.artifacts.map(({ id }) => id)).size !== expectedCount ||
      receipt.artifacts.some(
        ({ id, digest }, ordinal) =>
          !positiveId(id) ||
          !isDigest(digest) ||
          (fixed && fixed[ordinal] !== id),
      )
    )
      invalid()
    return {
      key: source.key,
      artifacts: receipt.artifacts.map(({ id, digest }) => ({ id, digest })),
    }
  })
  const frozenProfiles: IdentityProfile[] = plan.steps.map((step, index) => {
    const row = profiles[index]
    if (
      !row ||
      row.stepKey !== step.key ||
      row.capability !== step.capability ||
      !isDigest(row.digest)
    )
      invalid()
    return {
      stepKey: row.stepKey,
      capability: row.capability,
      digest: row.digest,
    }
  })
  const scope = { userId, isPublic, isMature }
  const requestDigest = dailyDreamRunRequestDigest(
    scope,
    requestKey,
    plan.recipe,
  )
  const ingredientStep = directSheetIngredientStep(plan.recipe)
  if (sheetIngredients !== undefined && !ingredientStep) invalid()
  const frozenIngredients =
    sheetIngredients === undefined
      ? undefined
      : readSheetIngredientReceipt(ingredientStep!, sheetIngredients)
  const snapshot = {
    version: 1,
    requestKey,
    scope,
    recipe: plan.recipe,
    sources: frozenSources,
    profiles: frozenProfiles,
    maxArtifacts: plan.maxArtifacts,
    ...(frozenIngredients ? { sheetIngredients: frozenIngredients } : {}),
  }
  return {
    requestDigest,
    snapshot,
    snapshotDigest: sha256(canonicalJson(snapshot)),
  }
}

/** Run creation is a preparation receipt only. Reused keys never reroll,
 * mutate the saved plan, or implicitly restart a cancelled run. */
export function assertDailyDreamRunReplay(
  row: {
    requestKey: string
    requestDigest: string
    snapshot: unknown
    snapshotDigest: string
  },
  requestKey: string,
  expectedDigest: string,
) {
  if (
    row.requestKey !== requestKey ||
    row.requestDigest !== expectedDigest ||
    sha256(canonicalJson(row.snapshot)) !== row.snapshotDigest
  )
    throw createError({
      statusCode: 409,
      message: 'Recipe request key or frozen snapshot has changed.',
    })
}

export type FrozenDailyDreamRun = ReturnType<
  typeof freezeDailyDreamRun
>['snapshot']

export type DailyDreamMaterializeUnit = {
  version: 1
  runKey: string
  stepKey: string
  sourceKey: string
  pitchId: number
  ordinal: number
  kind: DailyDreamRecipeChain['sources'][number]['kind']
  sourceDigest: string
  profileDigest: string
  requestKey: string
}

/** Plan the first independently resumable approved-pitch materializations.
 * This is identity only: no catalog row, TextJob or ArtJob exists until an
 * executor revalidates the frozen pitch/profile and appends a durable result.
 * Step-produced subjects remain blocked on their upstream receipts. */
export function planInitialDailyDreamMaterializeUnits(
  snapshot: FrozenDailyDreamRun,
): DailyDreamMaterializeUnit[] {
  return snapshot.recipe.steps.flatMap((step) => {
    if (step.operation !== 'materialize' || step.subject.from !== 'source')
      return []
    const subject = snapshot.recipe.sources.find(
      (source) => source.key === step.subject.key,
    )
    const source = snapshot.sources.find(
      (receipt) => receipt.key === step.subject.key,
    )
    const profile = snapshot.profiles.find(
      (receipt) => receipt.stepKey === step.key,
    )
    if (
      !subject ||
      subject.mode !== 'approved-pitches' ||
      !source ||
      !profile ||
      profile.capability !== 'catalog-creation' ||
      !isDigest(profile.digest) ||
      step.ingredients.length ||
      step.assets.length ||
      step.review
    )
      invalid()
    const profileDigest = profile.digest
    return source.artifacts.flatMap((artifact) => {
      if (!positiveId(artifact.id) || !isDigest(artifact.digest)) invalid()
      return Array.from({ length: step.variants }, (_, index) => {
        const identity = {
          version: 1 as const,
          runKey: snapshot.requestKey,
          stepKey: step.key,
          sourceKey: source.key,
          pitchId: artifact.id,
          ordinal: index + 1,
          kind: subject.kind,
          sourceDigest: artifact.digest,
          profileDigest,
        }
        return {
          ...identity,
          requestKey:
            'ddmaterialize:' +
            sha256(
              canonicalJson({ userId: snapshot.scope.userId, ...identity }),
            ),
        }
      })
    })
  })
}

/** Derive the initial independently resumable sheet work from a trusted
 * immutable snapshot. Step-produced subjects are not ready merely because
 * their upper bound exists; they require actual upstream receipts. */
export function planInitialDailyDreamSheetUnits(
  snapshot: FrozenDailyDreamRun,
  operation: 'character-sheet' | 'reference-image' = 'character-sheet',
) {
  return snapshot.recipe.steps.flatMap((step) => {
    if (step.operation !== operation || step.subject.from !== 'source')
      return []
    const subject = snapshot.recipe.sources.find(
      (source) => source.key === step.subject.key,
    )
    const source = snapshot.sources.find(
      (receipt) => receipt.key === step.subject.key,
    )
    const profile = snapshot.profiles.find(
      (receipt) => receipt.stepKey === step.key,
    )
    if (
      !subject ||
      subject.kind !== 'character' ||
      subject.mode === 'approved-pitches' ||
      !source ||
      !profile ||
      !isDigest(profile.digest)
    )
      invalid()
    return source.artifacts.flatMap((artifact) => {
      if (!positiveId(artifact.id) || !isDigest(artifact.digest)) invalid()
      return Array.from({ length: step.variants }, (_, index) => {
        const identity = {
          version: 1,
          runKey: snapshot.requestKey,
          stepKey: step.key,
          characterId: artifact.id,
          ordinal: index + 1,
        }
        return {
          ...identity,
          requestKey:
            'ddsheet:' +
            sha256(
              canonicalJson({ userId: snapshot.scope.userId, ...identity }),
            ),
          sourceKey: source.key,
          sourceDigest: artifact.digest,
          profileDigest: profile.digest,
          // A fresh caller must resolve this source/profile and the frozen
          // portrait/ingredient data before any actual ArtJob admission.
          capability: profile.capability,
        }
      })
    })
  })
}

/** Sheet units for characters a prior materialize step produced. The caller
 * supplies the adopted character IDs from the run's own completed ledger, in
 * the frozen pitch order; identities bind each view to its pitch receipt. */
export function planDailyDreamChainedSheetUnits(
  snapshot: FrozenDailyDreamRun,
  characterIds: readonly number[],
) {
  const [materialize, step, mesh] = snapshot.recipe.steps
  const source = snapshot.sources[0]
  const profile = snapshot.profiles.find(
    (receipt) => receipt.stepKey === step?.key,
  )
  // Sheets end the chain; a 3D chain's reference views feed one mesh step.
  const shape =
    snapshot.recipe.steps.length === 2
      ? step?.operation === 'character-sheet'
      : snapshot.recipe.steps.length === 3 &&
        step?.operation === 'reference-image' &&
        mesh?.operation === 'mesh' &&
        mesh.subject.from === 'step' &&
        mesh.subject.key === step.key
  if (
    !shape ||
    snapshot.sources.length !== 1 ||
    !materialize ||
    !step ||
    !source ||
    step.subject.from !== 'step' ||
    step.subject.key !== materialize.key ||
    !profile ||
    !isDigest(profile.digest) ||
    characterIds.length !== source.artifacts.length ||
    new Set(characterIds).size !== characterIds.length
  )
    invalid()
  const profileDigest = profile.digest
  return characterIds.flatMap((characterId, index) => {
    const artifact = source.artifacts[index]!
    if (!positiveId(characterId) || !isDigest(artifact.digest)) invalid()
    return Array.from({ length: step.variants }, (_, variant) => {
      const identity = {
        version: 1,
        runKey: snapshot.requestKey,
        stepKey: step.key,
        characterId,
        ordinal: variant + 1,
      }
      return {
        ...identity,
        requestKey:
          'ddsheet:' +
          sha256(canonicalJson({ userId: snapshot.scope.userId, ...identity })),
        sourceKey: materialize.key,
        sourceDigest: artifact.digest,
        profileDigest,
        capability: profile.capability,
      }
    })
  })
}
