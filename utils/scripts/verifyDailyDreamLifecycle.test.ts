import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  DAILY_DREAM_IN_FLIGHT_STATUSES,
  DAILY_DREAM_OUTPUT_STATUSES,
  DAILY_DREAM_OWNER_CANCELLABLE_STATUSES,
  DAILY_DREAM_REQUEST_STATUSES,
  canTransitionDailyDreamOutput,
  canTransitionDailyDreamRequest,
  dailyDreamStatusAfterSelection,
  dailyDreamSubmittedStatus,
  normalizeDailyDreamSelection,
} from '../dailyDreamLifecycle'

// The pitch path and the direct path from the design brief.
const pitchPath = [
  'DRAFT',
  'QUEUED',
  'PITCHING',
  'AWAITING_SELECTION',
  'QUEUED_FOR_CREATION',
  'MATERIALIZING',
  'RENDERING',
  'DELIVERED',
] as const
for (let i = 1; i < pitchPath.length; i++) {
  assert.ok(
    canTransitionDailyDreamRequest(pitchPath[i - 1]!, pitchPath[i]!),
    `${pitchPath[i - 1]} -> ${pitchPath[i]}`,
  )
}
assert.ok(canTransitionDailyDreamRequest('DRAFT', 'QUEUED_FOR_CREATION'))
assert.deepEqual(dailyDreamSubmittedStatus(3), {
  request: 'QUEUED',
  output: 'PENDING',
})
assert.deepEqual(dailyDreamSubmittedStatus(0), {
  request: 'QUEUED_FOR_CREATION',
  output: 'READY',
})

// Terminal states never move; nothing returns to an editable draft.
for (const status of DAILY_DREAM_REQUEST_STATUSES) {
  assert.ok(!canTransitionDailyDreamRequest('DELIVERED', status))
  assert.ok(!canTransitionDailyDreamRequest('CANCELLED', status))
  if (status !== 'DRAFT') {
    assert.ok(!canTransitionDailyDreamRequest(status, 'DRAFT'))
  }
}
for (const status of DAILY_DREAM_OUTPUT_STATUSES) {
  assert.ok(!canTransitionDailyDreamOutput('DELIVERED', status))
  assert.ok(!canTransitionDailyDreamOutput('CANCELLED', status))
}
assert.ok(!canTransitionDailyDreamRequest('BOGUS', 'QUEUED'))
assert.ok(!canTransitionDailyDreamOutput('BOGUS', 'READY'))

// Pitching never jumps straight to catalog writes or art.
assert.ok(!canTransitionDailyDreamRequest('PITCHING', 'MATERIALIZING'))
assert.ok(!canTransitionDailyDreamRequest('QUEUED', 'MATERIALIZING'))
assert.ok(!canTransitionDailyDreamRequest('AWAITING_SELECTION', 'RENDERING'))
assert.ok(!canTransitionDailyDreamOutput('PENDING', 'MATERIALIZING'))
assert.ok(!canTransitionDailyDreamOutput('AWAITING_SELECTION', 'MATERIALIZING'))

// In-flight work is worker-owned: the owner cannot cancel underneath it.
for (const status of DAILY_DREAM_IN_FLIGHT_STATUSES) {
  assert.ok(!DAILY_DREAM_OWNER_CANCELLABLE_STATUSES.includes(status))
}
assert.deepEqual(
  [...DAILY_DREAM_OWNER_CANCELLABLE_STATUSES].sort(),
  [
    'AWAITING_SELECTION',
    'DRAFT',
    'FAILED',
    'QUEUED',
    'QUEUED_FOR_CREATION',
  ].sort(),
)

// A request advances only when every live output has a selection.
assert.equal(
  dailyDreamStatusAfterSelection(['READY', 'AWAITING_SELECTION']),
  'AWAITING_SELECTION',
)
assert.equal(
  dailyDreamStatusAfterSelection(['READY', 'READY', 'CANCELLED']),
  'QUEUED_FOR_CREATION',
)
assert.equal(
  dailyDreamStatusAfterSelection(['CANCELLED', 'CANCELLED']),
  'AWAITING_SELECTION',
)
assert.equal(dailyDreamStatusAfterSelection([]), 'AWAITING_SELECTION')

// Selection bodies are strict.
assert.deepEqual(
  normalizeDailyDreamSelection({
    revision: 2,
    pitchId: 9,
    comment: '  more moss ',
  }),
  { revision: 2, pitchId: 9, comment: 'more moss' },
)
assert.deepEqual(normalizeDailyDreamSelection({ revision: 1, pitchId: 1 }), {
  revision: 1,
  pitchId: 1,
  comment: null,
})
assert.equal(
  normalizeDailyDreamSelection({ revision: 1, pitchId: 1, comment: '   ' })
    .comment,
  null,
)
for (const bad of [
  null,
  [],
  { revision: 0, pitchId: 1 },
  { revision: 1, pitchId: '1' },
  { revision: 1, pitchId: 2147483648 },
  { revision: 1, pitchId: 1, comment: 5 },
  { revision: 1, pitchId: 1, comment: 'x'.repeat(1001) },
  { revision: 1, pitchId: 1, outputId: 4 },
  { revision: 1, pitchId: 1, userId: 2 },
]) {
  assert.throws(() => normalizeDailyDreamSelection(bad))
}

// Schema: additive per-output and pitch state.
const schema = readFileSync('prisma/schema.prisma', 'utf8')
assert.match(schema, /model DailyDreamOutput \{/)
assert.match(schema, /model DailyDreamPitch \{/)
assert.match(schema, /@@unique\(\[requestId, outputKey\]\)/)
assert.match(schema, /@@unique\(\[outputId, round, ordinal\]\)/)
assert.match(schema, /submittedAt DateTime\?/)
const migration = readFileSync(
  'prisma/migrations/20261211120000_daily_dream_output_pitch_state/migration.sql',
  'utf8',
)
assert.ok(!/DROP |RENAME |MODIFY /i.test(migration), 'migration is additive')
assert.match(migration, /ADD COLUMN `submittedAt` DATETIME\(3\) NULL/)

// Server: owner scoping, compare-and-set, revalidation, in-flight refusal.
const state = readFileSync('server/utils/dailyDreamRequestState.ts', 'utf8')
assert.ok(state.includes('dailyDreamDraftWhere(auth)'))
assert.ok(state.includes('await resolveDailyDreamDraft('))
assert.ok(state.includes("revision, status: 'DRAFT'"))
assert.ok(state.includes('skipDuplicates: true'))
assert.ok(state.includes('DAILY_DREAM_IN_FLIGHT_STATUSES.includes('))
assert.ok(state.includes('round: output.pitchRound'))
assert.ok(state.includes('outputId: output.id'))
assert.ok(state.includes('revision: selection.revision'))
assert.ok(state.includes('dailyDreamStatusAfterSelection('))
// The lock statement precedes every read inside the selection transaction.
const selectTx = state.slice(
  state.indexOf('export async function selectDailyDreamPitch'),
)
const txBody = selectTx.slice(selectTx.indexOf('prisma.$transaction'))
assert.ok(
  txBody.indexOf('tx.dailyDreamRequest.updateMany') <
    txBody.indexOf('tx.dailyDreamOutput.findUnique'),
)
const patch = readFileSync(
  'server/api/daily-dream-studio/requests/[id].patch.ts',
  'utf8',
)
assert.ok(patch.includes("action !== 'submit'"))
assert.ok(patch.includes('submitDailyDreamRequest(id, revision, auth)'))
assert.ok(patch.includes('cancelDailyDreamRequest(id, revision, auth)'))
const select = readFileSync(
  'server/api/daily-dream-studio/requests/[id]/outputs/[key].patch.ts',
  'utf8',
)
assert.ok(select.includes('requireDailyDreamMember(event)'))
assert.ok(select.includes('normalizeDailyDreamSelection('))
assert.ok(select.includes('dailyDreamKey('))
const list = readFileSync(
  'server/api/daily-dream-studio/requests/index.get.ts',
  'utf8',
)
assert.ok(list.includes('include: dailyDreamRequestInclude'))

console.log('Daily Dream lifecycle contracts passed.')

assert.ok(canTransitionDailyDreamRequest('AWAITING_SELECTION', 'QUEUED'))
assert.ok(canTransitionDailyDreamRequest('QUEUED_FOR_CREATION', 'QUEUED'))
assert.ok(
  canTransitionDailyDreamRequest('QUEUED_FOR_CREATION', 'AWAITING_SELECTION'),
)
assert.ok(canTransitionDailyDreamOutput('READY', 'PENDING'))
assert.ok(patch.includes("action !== 'regenerate'"))
assert.ok(patch.includes("action !== 'defer'"))
assert.ok(state.includes('selectedPitchId: null'))

assert.deepEqual(
  normalizeDailyDreamSelection({
    revision: 2,
    pitchId: 9,
    imageModel: { engine: 'comfy', checkpointId: 12 },
  }).imageModel,
  { engine: 'comfy', checkpointId: 12 },
)
assert.equal(
  normalizeDailyDreamSelection({
    revision: 2,
    pitchId: 9,
    imageModel: null,
  }).imageModel,
  null,
)
assert.throws(() =>
  normalizeDailyDreamSelection({
    revision: 2,
    pitchId: 9,
    imageModel: { engine: 'comfy', checkpointId: 12, path: 'evil' },
  }),
)
assert.ok(selectTx.includes('revision: current.revision'))
assert.ok(selectTx.includes('dailyDreamReviewModelSnapshot('))
assert.ok(selectTx.includes('input: modelSnapshot'))
