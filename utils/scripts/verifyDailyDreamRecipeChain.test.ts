import assert from 'node:assert/strict'
import {
  resolveDailyDreamChainSources,
  type ChainSourceArtifact,
} from '../../server/utils/dailyDreamChainSources'
import { planDailyDreamRecipeChain } from '../dailyDreamRecipeChain'
import { dailyDreamNamedCheckpoint } from '../dailyDreamImageModel'
import {
  assertDailyDreamChainProfileReceipts,
  resolveDailyDreamChainProfiles,
} from '../../server/utils/dailyDreamChainProfiles'
import { buildDailyDreamCharacterReferenceWorkflow } from '../../server/utils/dailyDreamImageWorkflow'
import type { DailyDreamResolvedImageModel } from '../../server/utils/dailyDreamImageWorkflow'

import {
  assertDailyDreamRunReplay,
  freezeDailyDreamRun,
  normalizeDailyDreamRunPreparation,
  planInitialDailyDreamSheetUnits,
} from '../../server/utils/dailyDreamChainRunContract'
import { readFileSync } from 'node:fs'

import {
  directSheetPlan,
  readSheetSnapshot,
  assertSheetPin,
  canCancelDailyDreamSheetJob,
  canRetryDailyDreamSheetJob,
  replaceFailedSheetUnit,
  projectDailyDreamCurrentView,
} from '../../server/utils/dailyDreamSheetExecutionContract'
import {
  resolveFrozenSheetIngredients,
  readSheetIngredientReceipt,
} from '../../server/utils/dailyDreamSheetIngredients'
import { canonicalJson, sha256 } from '../../server/utils/artJobProvenance'
import { derivativeCompletionAttemptMatches } from '../../server/utils/dailyDreamDerivativeClaimContract'

const taxonomies = ['GENRE', 'ANIMAL']
const text = { lane: 'text', provider: 'agent' }
const image = { lane: 'image', engine: 'comfy', checkpointId: 41 }
const mesh = { lane: 'mesh', profileKey: 'benchmark-approved' }
const scene = { lane: 'scene', profileKey: 'holodeck' }
const source = (key: string) => ({ from: 'source', key })
const prior = (key: string) => ({ from: 'step', key })

function plan(sources: unknown[], steps: unknown[]) {
  return planDailyDreamRecipeChain({ version: 1, sources, steps }, taxonomies)
}

const characters = {
  key: 'characters',
  mode: 'selected',
  kind: 'character',
  ids: [9, 7, 12],
}
const sheets = {
  key: 'sheets',
  operation: 'character-sheet',
  subject: source('characters'),
  profile: image,
  variants: 4,
}
const sheetPlan = plan([characters], [sheets])
assert.equal(sheetPlan.maxArtifacts, 12)
assert.equal(sheetPlan.steps[0]?.artifact.type, 'character-sheet')
assert.deepEqual(sheetPlan.steps[0]?.sourceKeys, ['characters'])
assert.deepEqual(
  planDailyDreamRecipeChain(sheetPlan.recipe, taxonomies),
  sheetPlan,
)
assert.deepEqual(sheetPlan.recipe.sources[0], characters)
assert.equal(sheetPlan.steps[0]?.capability, 'character-reference-image')

const random = {
  key: 'characters',
  mode: 'random',
  kind: 'character',
  count: 2,
}
const pitch = {
  key: 'pitch',
  operation: 'pitch',
  subject: source('characters'),
  profile: text,
  pitchesPerSource: 5,
  review: { maxSelectedPerInput: 2 },
  ingredients: [
    { key: 'animal', type: 'facet', mode: 'random', taxonomy: 'ANIMAL' },
    { key: 'phrase', type: 'phrase', text: 'vampire hunter' },
  ],
}
const create = {
  key: 'create',
  operation: 'materialize',
  subject: prior('pitch'),
  profile: text,
}
const references = {
  key: 'ref',
  operation: 'reference-image',
  subject: prior('create'),
  profile: image,
}
const model = {
  key: 'model',
  operation: 'mesh',
  subject: prior('ref'),
  profile: mesh,
}
const modelPlan = plan([random], [pitch, create, references, model])
assert.equal(modelPlan.steps[0]?.producedMaxItems, 10)
assert.equal(modelPlan.steps[0]?.maxItems, 4)
assert.equal(modelPlan.steps[0]?.reviewRequired, true)
assert.equal(modelPlan.steps[1]?.inputMaxItems, 4)
assert.equal(modelPlan.steps[3]?.artifact.type, 'mesh')
assert.equal(modelPlan.steps[3]?.capability, 'validated-static-glb')
assert.equal(modelPlan.maxArtifacts, 22)
assert.deepEqual(modelPlan.steps[3]?.sourceKeys, ['characters'])
assert.deepEqual(modelPlan.recipe.steps[0]?.ingredients, pitch.ingredients)

const location = { key: 'location', mode: 'fixed', kind: 'location', id: 21 }
const scenePlan = {
  key: 'plan',
  operation: 'scene-plan',
  subject: source('location'),
  profile: text,
}
const world = {
  key: 'world',
  operation: 'walkable-scene',
  subject: prior('plan'),
  assets: [prior('model')],
  profile: scene,
}
const worldPlan = plan(
  [random, location],
  [pitch, create, references, model, scenePlan, world],
)
assert.equal(worldPlan.steps[5]?.artifact.type, 'scene')
assert.equal(worldPlan.steps[5]?.maxItems, 1)
assert.equal(worldPlan.maxArtifacts, 24)
assert.deepEqual(worldPlan.steps[5]?.sourceKeys, ['location', 'characters'])
assert.deepEqual(worldPlan.steps[5]?.dependencies, [
  prior('plan'),
  prior('model'),
])

const approved = {
  key: 'approved',
  mode: 'approved-pitches',
  kind: 'character',
  ids: [51, 52],
}
assert.equal(
  plan([approved], [{ ...create, subject: source('approved') }]).maxArtifacts,
  2,
)
for (const bad of [
  { ...characters, ids: [1, 1] },
  { ...characters, ids: [0] },
  { ...characters, ids: [1.5] },
  { ...characters, ids: [] },
  { ...characters, ids: [2147483648] },
  { ...random, count: 101 },
  { ...random, count: 0 },
  { ...random, count: null },
  { ...random, mode: 'shell' },
  { ...random, command: 'no' },
])
  assert.throws(() => plan([bad], [sheets]))

for (const bad of [
  { ...sheets, operation: '__proto__' },
  { ...sheets, operation: 'shell' },
  { ...sheets, profile: text },
  { ...sheets, profile: { lane: 'image', engine: 'krea2' } },
  { ...sheets, profile: { ...image, path: 'model' } },
  { ...sheets, profile: { ...image, checkpointId: -1 } },
  { ...sheets, subject: prior('sheets') },
  { ...sheets, subject: source('missing') },
  { ...sheets, variants: 0 },
  { ...sheets, variants: 21 },
  { ...sheets, pitchesPerSource: 1 },
  { ...sheets, review: { maxSelectedPerInput: 5 } },
  { ...sheets, assets: [source('characters')] },
  {
    ...sheets,
    ingredients: [
      { key: 'bad', type: 'facet', mode: 'random', taxonomy: 'MISSING' },
    ],
  },
])
  assert.throws(() => plan([characters], [bad]))

assert.throws(() => plan([characters], [sheets, sheets]))
assert.throws(() => plan([characters, characters], [sheets]))
assert.throws(() => plan([characters], [{ ...sheets, key: 'characters' }]))
assert.throws(() => plan([characters], [create, pitch]))
assert.throws(() => plan([random], [{ ...pitch, review: undefined }, create]))
assert.throws(() => plan([random], [{ ...pitch, pitchesPerSource: 6 }]))
assert.throws(() =>
  plan([location], [{ ...sheets, subject: source('location') }]),
)
assert.throws(() =>
  plan(
    [random, location],
    [scenePlan, { ...world, assets: [source('characters')] }],
  ),
)
assert.throws(() =>
  plan(
    [random, location],
    [
      pitch,
      create,
      references,
      model,
      scenePlan,
      { ...world, assets: [prior('model'), prior('model')] },
    ],
  ),
)
assert.throws(() =>
  plan(
    [random],
    [
      pitch,
      {
        ...create,
        profile: { lane: 'text', provider: 'local', profileKey: '../../model' },
      },
    ],
  ),
)
assert.throws(() =>
  planDailyDreamRecipeChain(
    { version: 2, sources: [characters], steps: [sheets] },
    taxonomies,
  ),
)
assert.throws(() =>
  planDailyDreamRecipeChain(
    { version: 1, sources: [characters], steps: [sheets], script: 'no' },
    taxonomies,
  ),
)

const big = { ...random, count: 100 }
assert.throws(() =>
  plan(
    [big],
    [
      { ...pitch, review: { maxSelectedPerInput: 5 } },
      { ...create, variants: 20 },
      { ...sheets, subject: prior('create'), variants: 20 },
    ],
  ),
)

console.log(
  'Dream Studio typed recipe source, operation and dependency contracts passed.',
)

const named = dailyDreamNamedCheckpoint({
  localPath: 'pony/reference.safetensors',
})!
const resolvedModel = { engine: 'comfy' as const, checkpointId: 41, ...named }
const resolveImage = async (
  choice: unknown,
): Promise<DailyDreamResolvedImageModel> => {
  assert.deepEqual(choice, { engine: 'comfy', checkpointId: 41 })
  return resolvedModel
}
const dependencies = {
  resolveImage,
  textDefaults: {
    provider: 'ollama' as const,
    models: { ollama: 'qwen-test' },
  },
  meshAdmissionEnabled: false,
}
const sheetGraph = buildDailyDreamCharacterReferenceWorkflow(
  resolvedModel,
  'Same character, side view',
  17,
  'reference.png',
)
assert.equal(sheetGraph['1']?.inputs?.ckpt_name, named.checkpoint)
assert.equal(sheetGraph['4']?.inputs?.image, 'reference.png')
assert.equal(sheetGraph['6']?.inputs?.seed, 17)
assert.deepEqual(sheetGraph['6']?.inputs?.latent_image, ['5', 0])
assert.equal(
  sheetGraph['9']?.inputs?.stop_at_clip_layer,
  named.profile.clipSkip,
)
assert.deepEqual(sheetGraph['2']?.inputs?.clip, ['9', 0])
assert.throws(() =>
  buildDailyDreamCharacterReferenceWorkflow(
    resolvedModel,
    'Character',
    17,
    '../reference.png',
  ),
)
assert.throws(() =>
  buildDailyDreamCharacterReferenceWorkflow(
    { engine: 'krea2' },
    'Character',
    17,
    'reference.png',
  ),
)
const sheetProfiles = await resolveDailyDreamChainProfiles(
  sheetPlan.recipe,
  taxonomies,
  dependencies,
)
assert.equal(sheetProfiles.profiles[0]?.state, 'CONFIGURED_UNVERIFIED')
assert.match(sheetProfiles.profiles[0]?.digest ?? '', /^[a-f0-9]{64}$/)
const repeatedProfiles = await resolveDailyDreamChainProfiles(
  sheetPlan.recipe,
  taxonomies,
  dependencies,
)
assert.deepEqual(repeatedProfiles.profiles, sheetProfiles.profiles)
assertDailyDreamChainProfileReceipts(
  repeatedProfiles.profiles,
  sheetProfiles.profiles,
)
const changedProfiles = await resolveDailyDreamChainProfiles(
  sheetPlan.recipe,
  taxonomies,
  {
    ...dependencies,
    resolveImage: async () => ({
      ...resolvedModel,
      checkpoint: 'pony/changed.safetensors',
    }),
  },
)
assert.throws(() =>
  assertDailyDreamChainProfileReceipts(
    changedProfiles.profiles,
    sheetProfiles.profiles,
  ),
)
await assert.rejects(() =>
  resolveDailyDreamChainProfiles(sheetPlan.recipe, taxonomies, {
    ...dependencies,
    resolveImage: async () => ({ engine: 'krea2' }),
  }),
)
const actualMeshPlan = plan(
  [random, location],
  [
    { ...pitch, profile: { lane: 'text', provider: 'local' } },
    create,
    references,
    { ...model, profile: { lane: 'mesh', profileKey: 'mv-turbo' } },
    scenePlan,
    world,
  ],
)
const chainProfiles = await resolveDailyDreamChainProfiles(
  actualMeshPlan.recipe,
  taxonomies,
  dependencies,
)
assert.equal(chainProfiles.profiles[0]?.state, 'CONFIGURED_UNVERIFIED')
assert.equal(chainProfiles.profiles[3]?.state, 'DEPENDENCY_PENDING')
assert.equal(chainProfiles.profiles[5]?.state, 'DEPENDENCY_PENDING')
const unavailableText = await resolveDailyDreamChainProfiles(
  actualMeshPlan.recipe,
  taxonomies,
  {
    ...dependencies,
    textDefaults: { provider: 'comfy', models: { comfy: 'test' } },
  },
)
assert.equal(unavailableText.profiles[0]?.state, 'PROVIDER_UNAVAILABLE')
assert.equal(unavailableText.profiles[0]?.digest, null)
assert.throws(() =>
  assertDailyDreamChainProfileReceipts(
    unavailableText.profiles,
    unavailableText.profiles,
  ),
)
const enabledMesh = await resolveDailyDreamChainProfiles(
  actualMeshPlan.recipe,
  taxonomies,
  { ...dependencies, meshAdmissionEnabled: true },
)
assert.equal(enabledMesh.profiles[3]?.state, 'DEPENDENCY_PENDING')
assert.equal(enabledMesh.profiles[3]?.digest, chainProfiles.profiles[3]?.digest)
await assert.rejects(() =>
  resolveDailyDreamChainProfiles(modelPlan.recipe, taxonomies, dependencies),
)
await assert.rejects(() =>
  resolveDailyDreamChainProfiles(
    plan(
      [random],
      [
        {
          ...pitch,
          profile: { lane: 'text', provider: 'agent', profileKey: 'unknown' },
        },
      ],
    ).recipe,
    taxonomies,
    dependencies,
  ),
)

const scope = { userId: 7, isPublic: false, isMature: false }
const sourceRecipe = plan(
  [random, location, approved],
  [pitch, create, references, model],
).recipe
let randomDraws = 0
const calls: number[] = []
const resources = {
  resource: async (
    kind: ChainSourceArtifact['kind'],
    id: number | undefined,
    excluded: readonly number[],
  ): Promise<ChainSourceArtifact> => {
    const chosen = id ?? [10, 11].find((value) => !excluded.includes(value))!
    if (id === undefined) randomDraws++
    calls.push(chosen)
    return {
      type: 'resource',
      kind,
      id: chosen,
      label: 'resource ' + chosen,
      clause: 'red coat',
      isPublic: false,
      isMature: false,
    }
  },
  approvedPitch: async (
    kind: ChainSourceArtifact['kind'],
    id: number,
  ): Promise<ChainSourceArtifact> => ({
    type: 'pitch',
    kind,
    id,
    label: 'pitch',
    clause: 'selected concept',
    isPublic: false,
    isMature: false,
    approval: { requestId: 4, outputId: 9, round: 1 },
  }),
}
const frozen = await resolveDailyDreamChainSources(
  sourceRecipe,
  scope,
  resources,
)
assert.deepEqual(
  frozen.receipts.map((row) => row.artifacts.map(({ id }) => id)),
  [[10, 11], [21], [51, 52]],
)
assert.equal(randomDraws, 2)
const replayed = await resolveDailyDreamChainSources(
  sourceRecipe,
  scope,
  resources,
  frozen.receipts,
)
assert.deepEqual(replayed.receipts, frozen.receipts)
assert.equal(randomDraws, 2)
await assert.rejects(() =>
  resolveDailyDreamChainSources(
    sourceRecipe,
    { ...scope, userId: 8 },
    resources,
    frozen.receipts,
  ),
)
await assert.rejects(() =>
  resolveDailyDreamChainSources(
    sourceRecipe,
    { ...scope, isPublic: true },
    resources,
  ),
)
await assert.rejects(() =>
  resolveDailyDreamChainSources(sourceRecipe, scope, {
    ...resources,
    resource: async (...args) => ({
      ...(await resources.resource(...args)),
      isMature: true,
    }),
  }),
)
await assert.rejects(() =>
  resolveDailyDreamChainSources(sourceRecipe, scope, {
    ...resources,
    resource: async (...args) => ({
      ...(await resources.resource(...args)),
      id: 10,
    }),
  }),
)
await assert.rejects(() =>
  resolveDailyDreamChainSources(
    sourceRecipe,
    scope,
    {
      ...resources,
      resource: async (...args) => ({
        ...(await resources.resource(...args)),
        clause: 'changed',
      }),
    },
    frozen.receipts,
  ),
)
await assert.rejects(() =>
  resolveDailyDreamChainSources(
    sourceRecipe,
    scope,
    {
      ...resources,
      approvedPitch: async (...args) => ({
        ...(await resources.approvedPitch(...args)),
        approval: undefined,
      }),
    },
    frozen.receipts,
  ),
)
await assert.rejects(() =>
  resolveDailyDreamChainSources(
    sourceRecipe,
    scope,
    resources,
    frozen.receipts.slice(1),
  ),
)
const prepared = normalizeDailyDreamRunPreparation(
  {
    requestKey: 'run-one',
    recipe: sheetPlan.recipe,
    isPublic: false,
    isMature: false,
  },
  taxonomies,
)
const frozenSource = [
  {
    key: 'characters',
    artifacts: [9, 7, 12].map((id) => ({ id, digest: 'a'.repeat(64) })),
  },
]
const frozenProfile = [
  {
    stepKey: 'sheets',
    capability: 'character-reference-image',
    digest: 'b'.repeat(64),
    state: 'CONFIGURED_UNVERIFIED' as const,
    reason: 'test',
  },
]
const preparedRun = freezeDailyDreamRun(
  prepared,
  7,
  frozenSource,
  frozenProfile,
)
assert.equal(preparedRun.snapshot.maxArtifacts, 12)
assert.deepEqual(preparedRun.snapshot.sources, frozenSource)
assert.deepEqual(preparedRun.snapshot.profiles, [
  {
    stepKey: 'sheets',
    capability: 'character-reference-image',
    digest: 'b'.repeat(64),
  },
])
assert.equal(
  freezeDailyDreamRun(prepared, 7, frozenSource, [
    {
      ...frozenProfile[0]!,
      reason: 'changed telemetry',
      rendererEvidence: 'NAME_ADVERTISED',
    },
  ]).snapshotDigest,
  preparedRun.snapshotDigest,
)
assert.notEqual(
  freezeDailyDreamRun(prepared, 8, frozenSource, frozenProfile).requestDigest,
  preparedRun.requestDigest,
)
assert.throws(() => freezeDailyDreamRun(prepared, 7, [], frozenProfile))
assert.throws(() =>
  freezeDailyDreamRun(
    prepared,
    7,
    [
      {
        ...frozenSource[0]!,
        artifacts: [...frozenSource[0]!.artifacts].reverse(),
      },
    ],
    frozenProfile,
  ),
)
assert.throws(() =>
  freezeDailyDreamRun(prepared, 7, frozenSource, [
    { ...frozenProfile[0]!, digest: null },
  ]),
)
assert.throws(() =>
  normalizeDailyDreamRunPreparation(
    {
      requestKey: 'run-one',
      recipe: sheetPlan.recipe,
      isPublic: false,
      isMature: false,
      snapshot: {},
    },
    taxonomies,
  ),
)
const ledgerRow = { ...preparedRun, requestKey: 'run-one' }
assertDailyDreamRunReplay(ledgerRow, 'run-one', preparedRun.requestDigest)
assert.throws(() =>
  assertDailyDreamRunReplay(ledgerRow, 'run-two', preparedRun.requestDigest),
)
assert.throws(() =>
  assertDailyDreamRunReplay(
    { ...ledgerRow, snapshot: {} },
    'run-one',
    preparedRun.requestDigest,
  ),
)
const ledgerRuntime = readFileSync(
  'server/utils/dailyDreamChainRuns.ts',
  'utf8',
)
assert.match(ledgerRuntime, /userId_requestKey: key/)
assert.match(ledgerRuntime, /update: \{\}/)
assert.match(ledgerRuntime, /status: 'PREPARED', revision/)
assert.ok(!ledgerRuntime.includes('artJob.create'))
assert.ok(!ledgerRuntime.includes('textJob.create'))

const sheetUnits = planInitialDailyDreamSheetUnits(preparedRun.snapshot)
assert.equal(sheetUnits.length, 12)
assert.equal(new Set(sheetUnits.map((unit) => unit.requestKey)).size, 12)
assert.deepEqual(
  sheetUnits.map((unit) => unit.characterId),
  [9, 9, 9, 9, 7, 7, 7, 7, 12, 12, 12, 12],
)
assert.deepEqual(
  sheetUnits.slice(0, 4).map((unit) => unit.ordinal),
  [1, 2, 3, 4],
)
assert.ok(
  sheetUnits.every(
    (unit) =>
      unit.sourceDigest === 'a'.repeat(64) &&
      unit.profileDigest === 'b'.repeat(64),
  ),
)
assert.deepEqual(
  planInitialDailyDreamSheetUnits(preparedRun.snapshot),
  sheetUnits,
)
assert.notEqual(
  planInitialDailyDreamSheetUnits(
    freezeDailyDreamRun(prepared, 8, frozenSource, frozenProfile).snapshot,
  )[0]?.requestKey,
  sheetUnits[0]?.requestKey,
)
const pilotRow = {
  ...ledgerRow,
  userId: 7,
  isPublic: false,
  isMature: false,
  status: 'PREPARED',
}
assert.equal(readSheetSnapshot(pilotRow).units.length, 12)
assert.equal(directSheetPlan(preparedRun.snapshot).checkpointId, 41)
assert.throws(() => readSheetSnapshot({ ...pilotRow, status: 'ACTIVE' }))
assert.throws(() => readSheetSnapshot({ ...pilotRow, userId: 8 }))
assert.throws(() =>
  directSheetPlan({ ...preparedRun.snapshot, recipe: modelPlan.recipe }),
)
assert.throws(() =>
  directSheetPlan({
    ...preparedRun.snapshot,
    recipe: {
      ...preparedRun.snapshot.recipe,
      steps: [
        {
          ...preparedRun.snapshot.recipe.steps[0]!,
          ingredients: [{ key: 'phrase', type: 'phrase', text: 'red coat' }],
        },
      ],
    },
  }),
)
const pinSource = {
  characterId: 9,
  artImageId: 22,
  sourceImageHash: 'c'.repeat(64),
  compactPrompt: 'Red fox',
}
const pin = {
  characterId: 9,
  sourceImageId: 22,
  sourceImageHash: pinSource.sourceImageHash,
  promptDigest: sha256(pinSource.compactPrompt),
}
assertSheetPin(pin, pinSource)
assert.throws(() => assertSheetPin(pin, { ...pinSource, artImageId: 23 }))
assert.throws(() =>
  assertSheetPin(pin, { ...pinSource, compactPrompt: 'Blue fox' }),
)
const first = sheetUnits[0]!
const firstProfileDigest = first.profileDigest
assert.ok(firstProfileDigest)
const pilotUnit = {
  jobId: 42,
  deliveredArtImageId: null,
  receipt: {
    requestKey: first.requestKey,
    scope,
    tag: {
      version: 1,
      runKey: first.runKey,
      stepKey: first.stepKey,
      characterId: first.characterId,
      ordinal: first.ordinal,
      sourceImageId: pin.sourceImageId,
      sourceImageHash: pin.sourceImageHash,
      profileDigest: firstProfileDigest,
      workflowDigest: 'd'.repeat(64),
      seed: Number.parseInt(sha256(first.requestKey).slice(0, 7), 16),
    },
  },
}
const pilotSnapshot = {
  ...preparedRun.snapshot,
  sheetExecution: {
    version: 1,
    pins: [pin, { ...pin, characterId: 7 }, { ...pin, characterId: 12 }],
    units: [pilotUnit],
  },
}
const activePilot = {
  ...pilotRow,
  status: 'ACTIVE',
  snapshot: pilotSnapshot,
  snapshotDigest: sha256(canonicalJson(pilotSnapshot)),
}
assert.equal(readSheetSnapshot(activePilot).execution?.units[0]?.jobId, 42)
assert.throws(() => readSheetSnapshot({ ...activePilot, status: 'DELIVERED' }))
const tampered = {
  ...pilotSnapshot,
  sheetExecution: {
    ...pilotSnapshot.sheetExecution,
    units: [
      { ...pilotUnit, receipt: { ...pilotUnit.receipt, requestKey: 'other' } },
    ],
  },
}
assert.throws(() =>
  readSheetSnapshot({
    ...activePilot,
    snapshot: tampered,
    snapshotDigest: sha256(canonicalJson(tampered)),
  }),
)
const sheetRuntime = readFileSync(
  'server/utils/dailyDreamSheetExecution.ts',
  'utf8',
)
assert.ok(sheetRuntime.includes('tx.artJob.create'))
assert.ok(sheetRuntime.includes('snapshotDigest: row.snapshotDigest'))
assert.match(
  sheetRuntime,
  /appendDailyDreamDerivative\(\s*auth,\s*pending\.receipt,\s*job\.id,?\s*\)/,
)
assert.ok(sheetRuntime.includes('unit.jobId !== job.id'))
const claimRuntime = readFileSync('server/api/art/queue/claim.post.ts', 'utf8')
assert.ok(
  claimRuntime.includes('await revalidateDailyDreamSheetClaim(candidate)'),
)
assert.ok(claimRuntime.includes('completionProofRequired: true'))

const cancellable = {
  status: 'PENDING',
  claimedAt: null,
  claimedBy: null,
  artImageId: null,
}
assert.equal(canCancelDailyDreamSheetJob(cancellable), true)
assert.equal(
  canCancelDailyDreamSheetJob({ ...cancellable, status: 'FAILED' }),
  true,
)
assert.equal(
  canCancelDailyDreamSheetJob({ ...cancellable, status: 'CANCELLED' }),
  true,
)
for (const status of ['RUNNING', 'DONE']) {
  assert.equal(canCancelDailyDreamSheetJob({ ...cancellable, status }), false)
}
assert.equal(
  canCancelDailyDreamSheetJob({ ...cancellable, claimedAt: new Date() }),
  false,
)
assert.equal(
  canCancelDailyDreamSheetJob({ ...cancellable, claimedBy: 'relay' }),
  false,
)
assert.equal(
  canCancelDailyDreamSheetJob({ ...cancellable, artImageId: 55 }),
  false,
)
assert.ok(sheetRuntime.includes('canCancelDailyDreamSheetJob(job)'))
assert.ok(sheetRuntime.includes('if (cancelled.count !== 1) changed()'))
const cancelRuntime = readFileSync(
  'server/api/daily-dream-studio/recipe-runs/[id]/cancel.post.ts',
  'utf8',
)
assert.ok(cancelRuntime.includes('await requireDailyDreamMember(event)'))
assert.ok(cancelRuntime.includes('await cancelDailyDreamSheetRun('))

const currentClaim = {
  status: 'RUNNING',
  attempts: 2,
  claimedAt: new Date(),
  claimedBy: 'relay-a',
}
assert.equal(derivativeCompletionAttemptMatches(currentClaim, 2), true)
assert.equal(derivativeCompletionAttemptMatches(currentClaim, undefined), false)
const legacyFirstClaim = { ...currentClaim, attempts: 1 }
assert.equal(
  derivativeCompletionAttemptMatches(legacyFirstClaim, undefined),
  true,
)
const fencedFirstClaim = {
  ...legacyFirstClaim,
  payload: { derivativeAttemptReceiptRequired: true },
}
assert.equal(
  derivativeCompletionAttemptMatches(fencedFirstClaim, undefined),
  false,
)
assert.equal(derivativeCompletionAttemptMatches(fencedFirstClaim, 1), true)
assert.equal(derivativeCompletionAttemptMatches(fencedFirstClaim, 2), false)
assert.ok(claimRuntime.includes('derivativeAttemptReceiptRequired: true'))
for (const wrong of [1, 3, '2', null, 2.5, 0]) {
  assert.equal(derivativeCompletionAttemptMatches(currentClaim, wrong), false)
}
assert.equal(
  derivativeCompletionAttemptMatches({ ...currentClaim, status: 'FAILED' }, 2),
  false,
)
assert.equal(
  derivativeCompletionAttemptMatches({ ...currentClaim, claimedAt: null }, 2),
  false,
)
const completionRuntime = readFileSync(
  'server/api/art/queue/[id]/complete.post.ts',
  'utf8',
)
assert.equal((completionRuntime.match(/where: attemptFence/g) ?? []).length, 2)
assert.ok(
  completionRuntime.includes('if (won.count !== 1) throw staleCompletion()'),
)

const failedView = { ...cancellable, status: 'FAILED' }
assert.equal(canRetryDailyDreamSheetJob(failedView, pilotUnit), true)
for (const status of ['PENDING', 'RUNNING', 'DONE', 'CANCELLED'])
  assert.equal(
    canRetryDailyDreamSheetJob({ ...failedView, status }, pilotUnit),
    false,
  )
assert.equal(
  canRetryDailyDreamSheetJob({ ...failedView, artImageId: 55 }, pilotUnit),
  false,
)
assert.equal(
  canRetryDailyDreamSheetJob(failedView, {
    ...pilotUnit,
    deliveredArtImageId: 55,
  }),
  false,
)
const originalExecution = readSheetSnapshot(activePilot).execution!
let recovered = replaceFailedSheetUnit(originalExecution, 42, 43)
assert.deepEqual(recovered.units[0]?.supersededJobIds, [42])
assert.deepEqual(recovered.units[0]?.receipt, pilotUnit.receipt)
assert.equal(originalExecution.units[0]?.jobId, 42)
assert.throws(() => replaceFailedSheetUnit(recovered, 43, 42))
assert.throws(() => replaceFailedSheetUnit(recovered, 42, 44))
recovered = replaceFailedSheetUnit(recovered, 43, 44)
recovered = replaceFailedSheetUnit(recovered, 44, 45)
assert.equal(canRetryDailyDreamSheetJob(failedView, recovered.units[0]!), false)
assert.throws(() => replaceFailedSheetUnit(recovered, 45, 46))
const recoveredSnapshot = { ...pilotSnapshot, sheetExecution: recovered }
assert.equal(
  readSheetSnapshot({
    ...activePilot,
    snapshot: recoveredSnapshot,
    snapshotDigest: sha256(canonicalJson(recoveredSnapshot)),
  }).execution?.units[0]?.jobId,
  45,
)
assert.ok(sheetRuntime.includes('await revalidateDailyDreamSheetClaim(job)'))
assert.ok(sheetRuntime.includes('if (failed.count !== 1) changed()'))
const retryRuntime = readFileSync(
  'server/api/daily-dream-studio/recipe-runs/[id]/retry.post.ts',
  'utf8',
)
assert.ok(retryRuntime.includes('await requireDailyDreamMember(event)'))
assert.ok(retryRuntime.includes('await retryDailyDreamSheetRun('))

const ingredientRecipe = plan(
  [characters],
  [
    {
      ...sheets,
      ingredients: [
        { key: 'color', type: 'phrase', text: 'ruby red coat' },
        { key: 'genre', type: 'facet', mode: 'random', taxonomy: 'GENRE' },
        {
          key: 'prop',
          type: 'resource',
          mode: 'fixed',
          kind: 'reward',
          id: 81,
        },
      ],
    },
  ],
).recipe
const ingredientStep = ingredientRecipe.steps[0]!
let ingredientDraws = 0
let facetClause = 'painted cel animation'
const ingredientDeps = {
  step: ingredientStep,
  scope,
  taxonomies,
  resolve: async (_slot: unknown, options: { pinnedId?: number }) => {
    if (options.pinnedId !== undefined) return options.pinnedId
    ingredientDraws++
    return 63
  },
  describe: async () => [
    { identity: { text: 'ruby red coat' }, clause: 'ruby red coat' },
    { identity: { id: 63, clause: facetClause }, clause: facetClause },
    { identity: { id: 81, kind: 'reward' }, clause: 'brass compass' },
  ],
}
const frozenIngredients = await resolveFrozenSheetIngredients(ingredientDeps)
assert.equal(ingredientDraws, 1)
assert.deepEqual(frozenIngredients.clauses, [
  'ruby red coat',
  'painted cel animation',
  'brass compass',
])
const replayedIngredients = await resolveFrozenSheetIngredients({
  ...ingredientDeps,
  pinned: frozenIngredients.receipt,
})
assert.deepEqual(replayedIngredients, frozenIngredients)
assert.equal(ingredientDraws, 1)
assert.throws(() => readSheetIngredientReceipt(ingredientStep, undefined))
assert.throws(() =>
  readSheetIngredientReceipt(ingredientStep, {
    ...frozenIngredients.receipt,
    stepKey: 'wrong',
  }),
)
const ingredientPrepared = freezeDailyDreamRun(
  normalizeDailyDreamRunPreparation(
    {
      requestKey: 'run-ingredients',
      recipe: ingredientRecipe,
      isPublic: false,
      isMature: false,
    },
    taxonomies,
  ),
  7,
  frozenSource,
  frozenProfile,
  frozenIngredients.receipt,
)
assert.deepEqual(
  ingredientPrepared.snapshot.sheetIngredients,
  frozenIngredients.receipt,
)
assert.equal(directSheetPlan(ingredientPrepared.snapshot).units.length, 12)
assert.throws(() =>
  directSheetPlan({
    ...ingredientPrepared.snapshot,
    sheetIngredients: undefined,
  }),
)
facetClause = 'edited catalog text'
await assert.rejects(() =>
  resolveFrozenSheetIngredients({
    ...ingredientDeps,
    pinned: frozenIngredients.receipt,
  }),
)
await assert.rejects(() =>
  resolveFrozenSheetIngredients({
    ...ingredientDeps,
    pinned: frozenIngredients.receipt,
    resolve: async () => {
      throw new Error('revoked')
    },
  }),
)
assert.equal(ingredientDraws, 1)

const observedJob = {
  ...failedView,
  id: pilotUnit.jobId,
  userId: scope.userId,
  projectSlug: 'daily-dream-studio',
  engine: 'COMFY',
  attemptFingerprint:
    'request:' +
    sha256('art-request-key:v1:' + pilotUnit.receipt.requestKey).slice(0, 56),
}
assert.deepEqual(projectDailyDreamCurrentView(pilotUnit, observedJob), {
  state: 'FAILED',
  retryAllowed: true,
  cancelAllowed: true,
})
assert.deepEqual(
  projectDailyDreamCurrentView(pilotUnit, {
    ...observedJob,
    status: 'DONE',
    artImageId: 55,
  }),
  { state: 'AWAITING_DELIVERY', retryAllowed: false, cancelAllowed: false },
)
assert.equal(
  projectDailyDreamCurrentView(pilotUnit, { ...observedJob, userId: 8 }).state,
  'UNAVAILABLE',
)
assert.equal(
  projectDailyDreamCurrentView(pilotUnit, {
    ...observedJob,
    attemptFingerprint: 'wrong',
  }).state,
  'UNAVAILABLE',
)
assert.equal(
  projectDailyDreamCurrentView(pilotUnit, undefined).state,
  'UNAVAILABLE',
)
assert.equal(
  projectDailyDreamCurrentView(recovered.units[0]!, { ...observedJob, id: 45 })
    .retryAllowed,
  false,
)
