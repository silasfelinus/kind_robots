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
  isMeshRecipe,
  planDailyDreamMeshUnits,
  readMeshExecution,
} from '../../server/utils/dailyDreamMeshContract'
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
const references = [{ characterId: 21, artImageId: 401 }]
const units = planDailyDreamMeshUnits(base.snapshot, references)
assert.deepEqual(units, planDailyDreamMeshUnits(base.snapshot, references))
assert.deepEqual(
  parseMesh3dSubmission(units[0]!.submission),
  units[0]!.submission,
)
assert.notEqual(
  units[0]!.submission.requestKey,
  planDailyDreamMeshUnits(base.snapshot, [
    { characterId: 21, artImageId: 402 },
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

console.log('verifyDailyDreamMeshRun: ok')
