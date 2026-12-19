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
  isChainedSheetRecipe,
  isDirectMaterializeRecipe,
  readMaterializeSnapshot,
} from '../../server/utils/dailyDreamMaterializeContract'
import { readSheetSnapshot } from '../../server/utils/dailyDreamSheetExecutionContract'
import { summarizeDailyDreamPreparedRun } from '../dailyDreamPreparedRuns'

const digest = (value: string) => sha256(value)
function frozen(variants = 1, sheetViews = 0) {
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
          ...(sheetViews
            ? [
                {
                  key: 'sheets',
                  operation: 'character-sheet',
                  subject: { from: 'step', key: 'create' },
                  profile: { lane: 'image', engine: 'comfy', checkpointId: 3 },
                  variants: sheetViews,
                },
              ]
            : []),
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
      ...(sheetViews
        ? [
            {
              stepKey: 'sheets',
              capability: 'character-reference-image',
              state: 'CONFIGURED_UNVERIFIED' as const,
              digest: digest('sheet-profile'),
              reason: '',
            },
          ]
        : []),
    ],
  )
}
function row(status: string, units?: unknown[], variants = 1, sheetViews = 0) {
  const base = frozen(variants, sheetViews)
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

// Chained: the same two pitches, then two sheet views per created character.
const chain = (status: string, units?: unknown[]) => row(status, units, 1, 2)
assert.equal(isChainedSheetRecipe(frozen(1, 2).snapshot.recipe), true)
assert.equal(isDirectMaterializeRecipe(frozen(1, 2).snapshot.recipe), false)
const waiting = readSheetSnapshot(chain('PREPARED'))
assert.equal(waiting.ready, false)
assert.equal(waiting.units.length, 0)
const half = chain('ACTIVE', [unit(first, 101)])
assert.equal(readSheetSnapshot(half).ready, false)
assert.equal(summarizeDailyDreamPreparedRun(half).materializeExecutable, true)
assert.equal(summarizeDailyDreamPreparedRun(half).sheetExecutable, false)
const adopted = chain('ACTIVE', [unit(first, 101), unit(second, 102)])
const sheets = readSheetSnapshot(adopted)
assert.equal(sheets.ready, true)
assert.deepEqual(
  sheets.units.map((view) => [view.characterId, view.ordinal]),
  [
    [101, 1],
    [101, 2],
    [102, 1],
    [102, 2],
  ],
)
const summary = summarizeDailyDreamPreparedRun(adopted)
assert.equal(summary.sheetExecutable, true)
assert.equal(summary.materializeExecutable, false)
assert.equal(summary.sheetViews, 4)
// Adopting every pitch does not deliver a chained run: its views are owed.
assert.throws(() =>
  readSheetSnapshot(chain('DELIVERED', [unit(first, 101), unit(second, 102)])),
)
assert.throws(() => readSheetSnapshot(chain('ACTIVE')))

console.log(
  '✅ Approved-pitch runs: one resource per pitch, adopted in frozen order, ' +
    'ledger and status agree.',
)
