// /utils/scripts/verifyDailyDreamMaterializeRun.test.ts
//
// An approved-pitch recipe run adopts what each pitch's own request delivered.
// It must never be a second way to create a resource, so the supported shape
// and its ledger are pinned here: one approved-pitch source, one materialize
// step, one resource per pitch, adopted in frozen order.
//
//   npx tsx utils/scripts/verifyDailyDreamMaterializeRun.test.ts
import assert from 'node:assert/strict'

import {
  freezeDailyDreamRun,
  normalizeDailyDreamRunPreparation,
} from '../../server/utils/dailyDreamChainRunContract'
import { canonicalJson, sha256 } from '../../server/utils/artJobProvenance'
import {
  isDirectMaterializeRecipe,
  readMaterializeSnapshot,
} from '../../server/utils/dailyDreamMaterializeContract'
import { summarizeDailyDreamPreparedRun } from '../dailyDreamPreparedRuns'

const digest = (value: string) => sha256(value)
function frozen(variants = 1) {
  const preparation = normalizeDailyDreamRunPreparation(
    {
      requestKey: 'run-key-1',
      isPublic: false,
      isMature: false,
      recipe: {
        version: 1,
        sources: [
          {
            key: 'pitches',
            mode: 'approved-pitches',
            kind: 'character',
            ids: [11, 12],
          },
        ],
        steps: [
          {
            key: 'create',
            operation: 'materialize',
            subject: { from: 'source', key: 'pitches' },
            profile: { lane: 'text', provider: 'agent' },
            variants,
          },
        ],
      },
    },
    [],
  )
  return freezeDailyDreamRun(
    preparation,
    7,
    [
      {
        key: 'pitches',
        artifacts: [
          { id: 11, digest: digest('a') },
          { id: 12, digest: digest('b') },
        ],
      },
    ],
    [
      {
        stepKey: 'create',
        capability: 'catalog-creation',
        state: 'CONFIGURED_UNVERIFIED',
        digest: digest('profile'),
        reason: '',
      },
    ],
  )
}
function row(status: string, units?: unknown[], variants = 1) {
  const base = frozen(variants)
  const snapshot =
    units === undefined
      ? base.snapshot
      : { ...base.snapshot, materialization: { version: 1, units } }
  return {
    id: 5,
    revision: 1,
    createdAt: '2026-12-19T00:00:00.000Z',
    userId: 7,
    requestKey: 'run-key-1',
    requestDigest: base.requestDigest,
    snapshot,
    snapshotDigest: sha256(canonicalJson(snapshot)),
    isPublic: false,
    isMature: false,
    status,
  }
}

const prepared = readMaterializeSnapshot(row('PREPARED'))
assert.equal(prepared.units.length, 2)
assert.equal(prepared.entityType, 'character')
assert.equal(prepared.execution, null)
assert.equal(isDirectMaterializeRecipe(frozen().snapshot.recipe), true)
// More than one resource per pitch would be a second creation path.
assert.equal(isDirectMaterializeRecipe(frozen(2).snapshot.recipe), false)
assert.throws(() => readMaterializeSnapshot(row('PREPARED', undefined, 2)))

const [first, second] = prepared.units
const unit = (planned: typeof first, entityId: number) => ({
  requestKey: planned!.requestKey,
  pitchId: planned!.pitchId,
  entityType: 'character',
  entityId,
})
const partial = row('ACTIVE', [unit(first, 101)])
assert.equal(readMaterializeSnapshot(partial).execution?.units.length, 1)
assert.equal(summarizeDailyDreamPreparedRun(partial).materializedUnits, 1)
assert.equal(
  summarizeDailyDreamPreparedRun(partial).materializeExecutable,
  true,
)
readMaterializeSnapshot(row('DELIVERED', [unit(first, 101), unit(second, 102)]))
// Status must agree with the ledger; order, identity and uniqueness are fixed.
assert.throws(() =>
  readMaterializeSnapshot(row('DELIVERED', [unit(first, 101)])),
)
assert.throws(() =>
  readMaterializeSnapshot(row('ACTIVE', [unit(first, 101), unit(second, 102)])),
)
assert.throws(() => readMaterializeSnapshot(row('ACTIVE', [unit(second, 102)])))
assert.throws(() =>
  readMaterializeSnapshot(
    row('DELIVERED', [unit(first, 101), unit(second, 101)]),
  ),
)
assert.throws(() =>
  readMaterializeSnapshot(
    row('ACTIVE', [{ ...unit(first, 101), entityType: 'reward' }]),
  ),
)
assert.throws(() =>
  readMaterializeSnapshot(row('PREPARED', [unit(first, 101)])),
)

console.log(
  '✅ Approved-pitch runs: one resource per pitch, adopted in frozen order, ' +
    'ledger and status agree.',
)
