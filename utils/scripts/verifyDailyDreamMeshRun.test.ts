// /utils/scripts/verifyDailyDreamMeshRun.test.ts
//
// A "Characters in 3D" run renders one pinned reference view per character
// through the sheet path, then asks the existing Holodeck mesh queue for one
// static mesh per view. Pinned here: the supported shape, the reference phase
// staying ACTIVE when its last view lands, replay-stable mesh request keys,
// and a mesh ledger that cannot claim a delivery it has no receipt for.
//
//   npx tsx utils/scripts/verifyDailyDreamMeshRun.test.ts
import assert from 'node:assert/strict'

import {
  freezeDailyDreamRun,
  normalizeDailyDreamRunPreparation,
} from '../../server/utils/dailyDreamChainRunContract'
import { canonicalJson, sha256 } from '../../server/utils/artJobProvenance'
import {
  canRetryDailyDreamMeshJob,
  isChainedMeshRecipe,
  isMeshRecipe,
  meshRecipeShape,
  planDailyDreamMeshUnits,
  projectDailyDreamMeshView,
  readMeshExecution,
  readMeshReferencePins,
  replaceFailedMeshUnit,
  type MeshExecution,
} from '../../server/utils/dailyDreamMeshContract'
import { readMaterializeSnapshot } from '../../server/utils/dailyDreamMaterializeContract'
import { planDailyDreamRecipeChain } from '../dailyDreamRecipeChain'
import { readSheetSnapshot } from '../../server/utils/dailyDreamSheetExecutionContract'
import { buildDailyDreamDerivativePlan } from '../dailyDreamDerivativePresets'
import { parseMesh3dSubmission } from '../mesh3dArtJob'
import { summarizeDailyDreamPreparedRun } from '../dailyDreamPreparedRuns'

const digest = (value: string) => sha256(value)
const model = { engine: 'comfy', checkpointId: 3 } as const
const input = {
  preset: 'characters-in-3d',
  mode: 'selected',
  count: 1,
  selected: [{ mode: 'fixed', kind: 'character', id: 21 }],
  variants: 1,
  imageModel: model,
  provider: 'agent',
  meshProfile: 'mv-turbo',
} as const

const plan = buildDailyDreamDerivativePlan(input as never, [])
assert.equal(isMeshRecipe(plan.recipe), true)
// A reference rendered from the character's art needs a named checkpoint.
assert.throws(() =>
  buildDailyDreamDerivativePlan(
    { ...input, imageModel: { engine: 'krea2' } } as never,
    [],
  ),
)

const base = freezeDailyDreamRun(
  normalizeDailyDreamRunPreparation(
    {
      requestKey: 'mesh-run-1',
      isPublic: false,
      isMature: false,
      recipe: plan.recipe,
    },
    [],
  ),
  7,
  [{ key: 'subjects', artifacts: [{ id: 21, digest: digest('c') }] }],
  [
    {
      stepKey: 'references',
      capability: 'reference-image',
      state: 'CONFIGURED_UNVERIFIED',
      digest: digest('reference-profile'),
      reason: '',
    },
    {
      stepKey: 'meshes',
      capability: 'validated-static-glb',
      state: 'DEPENDENCY_PENDING',
      digest: digest('mesh-profile'),
      reason: '',
    },
  ],
)
assert.equal(base.snapshot.maxArtifacts, 2)

function row(status: string, extra: Record<string, unknown> = {}) {
  const snapshot = { ...base.snapshot, ...extra }
  return {
    id: 9,
    revision: 1,
    createdAt: '2026-12-19T00:00:00.000Z',
    userId: 7,
    requestKey: 'mesh-run-1',
    requestDigest: base.requestDigest,
    snapshot,
    snapshotDigest: sha256(canonicalJson(snapshot)),
    isPublic: false,
    isMature: false,
    status,
  }
}

// Prepared: one reference view planned, nothing executed.
const prepared = readSheetSnapshot(row('PREPARED'))
assert.equal(prepared.units.length, 1)
assert.equal(prepared.units[0]!.stepKey, 'references')
const planned = prepared.units[0]!
const summaryPrepared = summarizeDailyDreamPreparedRun(row('PREPARED'))
assert.equal(summaryPrepared.sheetExecutable, true)
assert.equal(summaryPrepared.meshExecutable, false)
assert.equal(summaryPrepared.sheetViews, 1)
assert.equal(summaryPrepared.meshUnits, 1)

const sheetExecution = {
  version: 1,
  pins: [
    {
      characterId: 21,
      sourceImageId: 400,
      sourceImageHash: digest('art'),
      promptDigest: digest('prompt'),
    },
  ],
  units: [
    {
      jobId: 900,
      deliveredArtImageId: 401,
      receipt: {
        requestKey: planned.requestKey,
        scope: base.snapshot.scope,
        tag: {
          version: 1,
          runKey: 'mesh-run-1',
          stepKey: 'references',
          characterId: 21,
          ordinal: 1,
          sourceImageId: 400,
          sourceImageHash: digest('art'),
          profileDigest: planned.profileDigest,
          workflowDigest: digest('workflow'),
          seed: Number.parseInt(sha256(planned.requestKey).slice(0, 7), 16),
        },
      },
    },
  ],
}

// The last reference view does not deliver the run: its mesh is still owed.
const referenced = row('ACTIVE', { sheetExecution })
assert.equal(readSheetSnapshot(referenced).execution?.units.length, 1)
const summaryReferenced = summarizeDailyDreamPreparedRun(referenced)
assert.equal(summaryReferenced.sheetExecutable, false)
assert.equal(summaryReferenced.meshExecutable, true)
assert.equal(summaryReferenced.deliveredMeshes, 0)
assert.throws(() => readSheetSnapshot(row('DELIVERED')))

// Mesh requests are replay-stable and pass the existing queue's own parser.
const references = [{ subjectId: 21, artImageId: 401 }]
const units = planDailyDreamMeshUnits(base.snapshot, references)
assert.deepEqual(units, planDailyDreamMeshUnits(base.snapshot, references))
assert.deepEqual(
  parseMesh3dSubmission(units[0]!.submission),
  units[0]!.submission,
)
assert.notEqual(
  units[0]!.submission.requestKey,
  planDailyDreamMeshUnits(base.snapshot, [
    { subjectId: 21, artImageId: 402 },
  ])[0]!.submission.requestKey,
)

const queued = {
  characterId: 21,
  referenceArtImageId: 401,
  requestKey: units[0]!.submission.requestKey,
  jobId: 950,
  delivered: null,
}
const delivered = {
  ...queued,
  delivered: {
    sha256: digest('glb'),
    bytes: 1234,
    deliveryReceiptSha256: digest('receipt'),
  },
}
assert.equal(readMeshExecution(undefined, units, 'ACTIVE'), null)
assert.equal(
  readMeshExecution({ version: 1, units: [queued] }, units, 'ACTIVE')?.units
    .length,
  1,
)
readMeshExecution({ version: 1, units: [delivered] }, units, 'DELIVERED')
// No delivery without a receipt, no receipt without the delivered status,
// and no ledger entry for another reference image or request.
for (const [value, status] of [
  [undefined, 'DELIVERED'],
  [{ version: 1, units: [queued] }, 'DELIVERED'],
  [{ version: 1, units: [delivered] }, 'ACTIVE'],
  [{ version: 1, units: [{ ...queued, referenceArtImageId: 402 }] }, 'ACTIVE'],
  [
    { version: 1, units: [{ ...queued, requestKey: 'ddmesh:other' }] },
    'ACTIVE',
  ],
  [
    {
      version: 1,
      units: [{ ...delivered, delivered: { sha256: 'x', bytes: 1 } }],
    },
    'DELIVERED',
  ],
  [{ version: 1, units: [queued, queued] }, 'ACTIVE'],
] as const)
  assert.throws(() => readMeshExecution(value, units, status))

const done = row('DELIVERED', {
  sheetExecution,
  meshExecution: { version: 1, units: [delivered] },
})
assert.equal(readSheetSnapshot(done).execution?.units.length, 1)
const summaryDone = summarizeDailyDreamPreparedRun(done)
assert.equal(summaryDone.deliveredMeshes, 1)
assert.equal(summaryDone.meshExecutable, true)

// ── Retry: a failed mesh is replaced, never reset, at most three times. ──
const failedJob = {
  status: 'FAILED',
  claimedAt: null,
  claimedBy: null,
  artImageId: null,
}
assert.equal(canRetryDailyDreamMeshJob(failedJob, queued), true)
for (const job of [
  { ...failedJob, status: 'RUNNING' },
  { ...failedJob, status: 'PENDING' },
  { ...failedJob, claimedBy: 'agent-1' },
])
  assert.equal(canRetryDailyDreamMeshJob(job, queued), false)
assert.equal(canRetryDailyDreamMeshJob(failedJob, delivered), false)
const retried = replaceFailedMeshUnit({ version: 1, units: [queued] }, 950, 951)
assert.deepEqual(retried.units[0]!.supersededJobIds, [950])
assert.equal(retried.units[0]!.jobId, 951)
readMeshExecution(retried, units, 'ACTIVE')
let thrice: MeshExecution = { version: 1, units: [queued] }
for (const [index, next] of [951, 952, 953].entries())
  thrice = replaceFailedMeshUnit(thrice, index ? next - 1 : 950, next)
assert.equal(canRetryDailyDreamMeshJob(failedJob, thrice.units[0]!), false)
assert.throws(() => replaceFailedMeshUnit(thrice, 953, 954))
assert.throws(() => replaceFailedMeshUnit(retried, 950, 952))
assert.throws(() => replaceFailedMeshUnit(retried, 951, 950))
for (const history of [[951], [950, 950], [1, 2, 3, 4], ['950']])
  assert.throws(() =>
    readMeshExecution(
      {
        version: 1,
        units: [{ ...retried.units[0]!, supersededJobIds: history }],
      },
      units,
      'ACTIVE',
    ),
  )
const summaryRetry = summarizeDailyDreamPreparedRun(
  row('ACTIVE', { sheetExecution, meshExecution: retried }),
)
assert.equal(summaryRetry.remainingRetries, 2)
const fingerprint = 'mesh3d:abc'
const meshJob = {
  id: 951,
  userId: 7,
  projectSlug: 'holodeck',
  attemptFingerprint: fingerprint,
  ...failedJob,
}
const view = projectDailyDreamMeshView(
  retried.units[0]!,
  fingerprint,
  7,
  meshJob,
)
assert.deepEqual(view, {
  state: 'FAILED',
  retryAllowed: true,
  cancelAllowed: true,
})
assert.equal(
  projectDailyDreamMeshView(retried.units[0]!, fingerprint, 7, {
    ...meshJob,
    status: 'RUNNING',
  }).cancelAllowed,
  false,
)
for (const other of [
  { ...meshJob, id: 950 },
  { ...meshJob, userId: 8 },
  { ...meshJob, projectSlug: 'daily-dream-studio' },
  { ...meshJob, attemptFingerprint: 'mesh3d:other' },
])
  assert.equal(
    projectDailyDreamMeshView(retried.units[0]!, fingerprint, 7, other).state,
    'UNAVAILABLE',
  )

// ── Objects in 3D: a reward's own art is its reference. ──
const objectInput = {
  ...input,
  preset: 'objects-in-3d',
  selected: [
    { mode: 'fixed', kind: 'reward', id: 31 },
    { mode: 'fixed', kind: 'reward', id: 32 },
  ],
  imageModel: undefined,
} as const
const objectPlan = buildDailyDreamDerivativePlan(objectInput as never, [])
assert.deepEqual(
  objectPlan.recipe.steps.map((step) => step.operation),
  ['mesh'],
)
assert.equal(meshRecipeShape(objectPlan.recipe)?.subject, 'reward')
assert.throws(() =>
  buildDailyDreamDerivativePlan(
    {
      ...objectInput,
      selected: [{ mode: 'fixed', kind: 'character', id: 21 }],
    } as never,
    [],
  ),
)
assert.throws(() =>
  buildDailyDreamDerivativePlan(
    { ...objectInput, mode: 'random', count: 6 } as never,
    [],
  ),
)
// Only objects may skip their reference step.
assert.throws(() =>
  planDailyDreamRecipeChain(
    {
      version: 1,
      sources: [{ key: 'subjects', mode: 'fixed', kind: 'character', id: 21 }],
      steps: [
        {
          key: 'meshes',
          operation: 'mesh',
          subject: { from: 'source', key: 'subjects' },
          profile: { lane: 'mesh', profileKey: 'mv-turbo' },
        },
      ],
    },
    [],
  ),
)
const objectBase = freezeDailyDreamRun(
  normalizeDailyDreamRunPreparation(
    {
      requestKey: 'object-run-1',
      isPublic: false,
      isMature: false,
      recipe: objectPlan.recipe,
    },
    [],
  ),
  7,
  [
    {
      key: 'subjects',
      artifacts: [
        { id: 31, digest: digest('r1') },
        { id: 32, digest: digest('r2') },
      ],
    },
  ],
  [
    {
      stepKey: 'meshes',
      capability: 'validated-static-glb',
      state: 'DEPENDENCY_PENDING',
      digest: digest('mesh-profile'),
      reason: '',
    },
  ],
)
assert.equal(objectBase.snapshot.maxArtifacts, 2)
function objectRow(status: string, meshExecution?: unknown) {
  const snapshot = meshExecution
    ? { ...objectBase.snapshot, meshExecution }
    : objectBase.snapshot
  return {
    id: 10,
    revision: 1,
    createdAt: '2026-12-19T00:00:00.000Z',
    userId: 7,
    requestKey: 'object-run-1',
    requestDigest: objectBase.requestDigest,
    snapshot,
    snapshotDigest: sha256(canonicalJson(snapshot)),
    isPublic: false,
    isMature: false,
    status,
  }
}
// No sheet phase: the mesh queue is the first and only step.
assert.throws(() => readSheetSnapshot(objectRow('PREPARED')))
const objectPrepared = summarizeDailyDreamPreparedRun(objectRow('PREPARED'))
assert.equal(objectPrepared.sheetExecutable, false)
assert.equal(objectPrepared.meshExecutable, true)
assert.equal(objectPrepared.sheetViews, 0)
assert.equal(objectPrepared.meshUnits, 2)
const pins = [
  { rewardId: 31, artImageId: 501 },
  { rewardId: 32, artImageId: 502 },
]
const objectRefs = readMeshReferencePins(pins, [31, 32])
for (const bad of [
  pins.slice(0, 1),
  [pins[1], pins[0]],
  [{ ...pins[0], artImageId: 0 }, pins[1]],
  [{ ...pins[0], extra: 1 }, pins[1]],
  undefined,
])
  assert.throws(() => readMeshReferencePins(bad, [31, 32]))
const objectUnits = planDailyDreamMeshUnits(objectBase.snapshot, objectRefs)
assert.deepEqual(
  objectUnits.map((unit) => [unit.subject, unit.subjectId]),
  [
    ['reward', 31],
    ['reward', 32],
  ],
)
// Two objects cannot share one reference image.
assert.throws(() =>
  planDailyDreamMeshUnits(objectBase.snapshot, [
    { subjectId: 31, artImageId: 501 },
    { subjectId: 32, artImageId: 501 },
  ]),
)
const objectQueued = {
  rewardId: 31,
  referenceArtImageId: 501,
  requestKey: objectUnits[0]!.submission.requestKey,
  jobId: 960,
  delivered: null,
}
readMeshExecution({ version: 1, units: [objectQueued] }, objectUnits, 'ACTIVE')
assert.throws(() =>
  readMeshExecution(
    {
      version: 1,
      units: [{ ...objectQueued, rewardId: undefined, characterId: 31 }],
    },
    objectUnits,
    'ACTIVE',
  ),
)
// Character ledgers cannot name a reward either.
assert.throws(() =>
  readMeshExecution(
    { version: 1, units: [{ ...queued, rewardId: 21 }] },
    units,
    'ACTIVE',
  ),
)
const objectActive = summarizeDailyDreamPreparedRun(
  objectRow('ACTIVE', {
    version: 1,
    references: pins,
    units: [objectQueued],
  }),
)
assert.equal(objectActive.meshExecutable, true)
assert.equal(objectActive.remainingRetries, 3)

// ── Approved pitches in 3D: adopt, one reference view each, one mesh. ──
const pitchPlan = buildDailyDreamDerivativePlan(
  { ...input, mode: 'pitches', pitchIds: [41, 42], variants: 4 } as never,
  [],
)
assert.deepEqual(
  pitchPlan.recipe.steps.map((step) => step.operation),
  ['materialize', 'reference-image', 'mesh'],
)
assert.equal(isChainedMeshRecipe(pitchPlan.recipe), true)
assert.equal(pitchPlan.maxArtifacts, 6)
const pitchBase = freezeDailyDreamRun(
  normalizeDailyDreamRunPreparation(
    {
      requestKey: 'pitch-mesh-1',
      isPublic: false,
      isMature: false,
      recipe: pitchPlan.recipe,
    },
    [],
  ),
  7,
  [
    {
      key: 'subjects',
      artifacts: [
        { id: 41, digest: digest('p1') },
        { id: 42, digest: digest('p2') },
      ],
    },
  ],
  [
    {
      stepKey: 'create',
      capability: 'catalog-creation',
      state: 'CONFIGURED_UNVERIFIED',
      digest: digest('text-profile'),
      reason: '',
    },
    {
      stepKey: 'references',
      capability: 'reference-image',
      state: 'CONFIGURED_UNVERIFIED',
      digest: digest('reference-profile'),
      reason: '',
    },
    {
      stepKey: 'meshes',
      capability: 'validated-static-glb',
      state: 'DEPENDENCY_PENDING',
      digest: digest('mesh-profile'),
      reason: '',
    },
  ],
)
function pitchRow(status: string, extra: Record<string, unknown> = {}) {
  const snapshot = { ...pitchBase.snapshot, ...extra }
  return {
    id: 11,
    revision: 1,
    createdAt: '2026-12-19T00:00:00.000Z',
    userId: 7,
    requestKey: 'pitch-mesh-1',
    requestDigest: pitchBase.requestDigest,
    snapshot,
    snapshotDigest: sha256(canonicalJson(snapshot)),
    isPublic: false,
    isMature: false,
    status,
  }
}
const pitchPrepared = readMaterializeSnapshot(pitchRow('PREPARED'))
assert.equal(pitchPrepared.chained, true)
assert.equal(pitchPrepared.units.length, 2)
assert.equal(readSheetSnapshot(pitchRow('PREPARED')).ready, false)
const pitchSummary = summarizeDailyDreamPreparedRun(pitchRow('PREPARED'))
assert.equal(pitchSummary.materializeExecutable, true)
assert.equal(pitchSummary.meshExecutable, false)
assert.equal(pitchSummary.meshUnits, 2)
const materialization = {
  version: 1,
  units: pitchPrepared.units.map((unit, index) => ({
    requestKey: unit.requestKey,
    pitchId: unit.pitchId,
    entityType: 'character',
    entityId: 71 + index,
  })),
}
// Adopting the last pitch keeps the run ACTIVE: references and meshes follow.
assert.throws(() =>
  readSheetSnapshot(pitchRow('DELIVERED', { materialization })),
)
const adoptedRow = pitchRow('ACTIVE', { materialization })
const adoptedSheets = readSheetSnapshot(adoptedRow)
assert.equal(adoptedSheets.ready, true)
assert.deepEqual(
  adoptedSheets.units.map((unit) => [unit.characterId, unit.stepKey]),
  [
    [71, 'references'],
    [72, 'references'],
  ],
)
const adoptedSummary = summarizeDailyDreamPreparedRun(adoptedRow)
assert.equal(adoptedSummary.materializeExecutable, false)
assert.equal(adoptedSummary.sheetExecutable, true)
assert.equal(adoptedSummary.sheetViews, 2)
const pitchSheets = {
  version: 1,
  pins: [71, 72].map((characterId, index) => ({
    characterId,
    sourceImageId: 600 + index,
    sourceImageHash: digest('art' + index),
    promptDigest: digest('prompt' + index),
  })),
  units: adoptedSheets.units.map((unit, index) => ({
    jobId: 980 + index,
    deliveredArtImageId: 610 + index,
    receipt: {
      requestKey: unit.requestKey,
      scope: pitchBase.snapshot.scope,
      tag: {
        version: 1,
        runKey: 'pitch-mesh-1',
        stepKey: 'references',
        characterId: unit.characterId,
        ordinal: 1,
        sourceImageId: 600 + index,
        sourceImageHash: digest('art' + index),
        profileDigest: unit.profileDigest,
        workflowDigest: digest('workflow'),
        seed: Number.parseInt(sha256(unit.requestKey).slice(0, 7), 16),
      },
    },
  })),
}
const referencedPitches = pitchRow('ACTIVE', {
  materialization,
  sheetExecution: pitchSheets,
})
assert.equal(readSheetSnapshot(referencedPitches).execution?.units.length, 2)
const referencedSummary = summarizeDailyDreamPreparedRun(referencedPitches)
assert.equal(referencedSummary.sheetExecutable, false)
assert.equal(referencedSummary.meshExecutable, true)
const pitchUnits = planDailyDreamMeshUnits(pitchBase.snapshot, [
  { subjectId: 71, artImageId: 610 },
  { subjectId: 72, artImageId: 611 },
])
assert.equal(pitchUnits[0]!.subject, 'character')
assert.notEqual(
  pitchUnits[0]!.submission.requestKey,
  units[0]!.submission.requestKey,
)

console.log('verifyDailyDreamMeshRun: ok')
