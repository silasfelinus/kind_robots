import {
  dailyDreamNamedCheckpoint,
  normalizeDailyDreamImageModel,
} from '../dailyDreamImageModel'
import { buildDailyDreamImageWorkflow } from '../../server/utils/dailyDreamImageWorkflow'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  studioCompletionDayRange,
  studioCompletionCard,
  studioArtSetIdentity,
  groupStudioTimeline,
  mergeStudioCompletionPage,
} from '../dailyDreamCompletionFeed'
import {
  planLocalCreationJobs,
  localCreationTextInput,
  localCreationJobMatches,
  localCreationParentDecision,
  parseDailyDreamCreationTextKey,
  isDailyDreamCreationTextKey,
  collectLocalCreationJobs,
} from '../../server/utils/dailyDreamLocalCreationPlan'
import {
  studioDeliveryScopeMatches,
  studioDeliveryReceiptMatches,
  studioDeliveryStatus,
} from '../dailyDreamDelivery'
import {
  buildDailyDreamCreationArt,
  creationArtContextDigest,
  creationArtWorkflowMatches,
  isDreamCreationArtKey,
} from '../../server/utils/dailyDreamCreationArtPayload'
import {
  planDailyDreamCreation,
  normalizeDailyDreamCreationResult,
  dailyDreamCreationArtKey,
  dailyDreamOwnedVibeLink,
} from '../../server/utils/dailyDreamCreationPlan'
import {
  agentPitchPlansMatch,
  parseAgentPitchPlanKeys,
} from '../dailyDreamAgentPlan'
import {
  dreamLocalModelAvailable,
  parseDreamLocalTick,
} from '../../server/utils/dreamLocalScheduler'
import {
  planDailyDreamPitchExecution,
  dailyDreamPitchTextJob,
  collectDailyDreamPitchJobs,
  executeDailyDreamAgentPitches,
  isDailyDreamPitchJobKey,
  parseDailyDreamPitchJobKey,
  dailyDreamPitchJobMatches,
  dailyDreamPitchParentDecision,
} from '../../server/utils/dailyDreamPitchExecution'
import { normalizeDailyDreamInput } from '../dailyDreamRequest'
import {
  DAILY_DREAM_MAX_ATTEMPTS,
  addPacificDays,
  dailyDreamEtas,
  dailyDreamProviderState,
  dailyDreamRetryDelayMinutes,
  fairDailyDreamOrder,
  normalizeDailyDreamPitchResult,
  planDailyDreamPitchRound,
  pacificDayKey,
} from '../dailyDreamQueue'

import sharp from 'sharp'
import { createHash as sheetHash } from 'node:crypto'
import { buildDailyDreamCharacterSheetPayload } from '../../server/utils/dailyDreamCharacterSheetPayload'

// Pacific day keys, including both DST transitions.
assert.equal(pacificDayKey(new Date('2026-12-11T07:59:59Z')), '2026-12-10')
assert.equal(pacificDayKey(new Date('2026-12-11T08:00:00Z')), '2026-12-11')
// Spring forward 2026-03-08: midnight PST is 08:00Z, midnight PDT next day 07:00Z.
assert.equal(pacificDayKey(new Date('2026-03-08T07:59:00Z')), '2026-03-07')
assert.equal(pacificDayKey(new Date('2026-03-08T08:00:00Z')), '2026-03-08')
assert.equal(pacificDayKey(new Date('2026-03-09T06:59:00Z')), '2026-03-08')
assert.equal(pacificDayKey(new Date('2026-03-09T07:00:00Z')), '2026-03-09')
// Fall back 2026-11-01: the repeated 01:00 hour stays on the same day.
assert.equal(pacificDayKey(new Date('2026-11-01T08:30:00Z')), '2026-11-01')
assert.equal(pacificDayKey(new Date('2026-11-01T09:30:00Z')), '2026-11-01')
assert.equal(pacificDayKey(new Date('2026-11-02T07:59:00Z')), '2026-11-01')
assert.equal(pacificDayKey(new Date('2026-11-02T08:00:00Z')), '2026-11-02')
assert.equal(addPacificDays('2026-03-07', 1), '2026-03-08')
assert.equal(addPacificDays('2026-10-31', 2), '2026-11-02')
assert.equal(addPacificDays('2026-12-31', 1), '2027-01-01')
assert.throws(() => addPacificDays('12/11/2026', 1))

// Fairness: owners alternate; each owner's own order is kept.
const t = (minute: number) => new Date(Date.UTC(2026, 11, 11, 0, minute))
const queue = [
  { id: 1, userId: 10, queuePosition: 1, submittedAt: t(0) },
  { id: 2, userId: 10, queuePosition: 2, submittedAt: t(1) },
  { id: 3, userId: 10, queuePosition: 3, submittedAt: t(2) },
  { id: 4, userId: 20, queuePosition: 1, submittedAt: t(5) },
  { id: 5, userId: 30, queuePosition: 2, submittedAt: t(9) },
  { id: 6, userId: 30, queuePosition: 1, submittedAt: t(10) },
]
assert.deepEqual(
  fairDailyDreamOrder(queue).map((item) => item.id),
  [1, 4, 6, 2, 5, 3],
)
assert.deepEqual(fairDailyDreamOrder([]), [])

// ETA: today's remaining capacity, then full days.
const etas = dailyDreamEtas(
  [1, 2, 3, 4, 5].map((id) => ({ id })),
  { todayKey: '2026-12-11', capacity: 2, usedToday: 1 },
)
assert.deepEqual(
  [...etas.values()],
  ['2026-12-11', '2026-12-12', '2026-12-12', '2026-12-13', '2026-12-13'],
)
assert.equal(
  dailyDreamEtas([{ id: 9 }], {
    todayKey: '2026-12-11',
    capacity: 2,
    usedToday: 5,
  }).get(9),
  '2026-12-12',
)

// Retry backoff stops at the attempt limit.
assert.equal(dailyDreamRetryDelayMinutes(1), 5)
assert.equal(dailyDreamRetryDelayMinutes(2), 30)
assert.equal(dailyDreamRetryDelayMinutes(DAILY_DREAM_MAX_ATTEMPTS), null)

// Provider state: unavailable is distinct from failed; never rerouted.
const now = new Date('2026-12-11T12:00:00Z')
const ago = (m: number) => new Date(now.getTime() - m * 60_000)
assert.equal(
  dailyDreamProviderState({
    provider: 'local',
    lastWorkerSeenAt: null,
    now,
    gpuBusy: false,
  }),
  'PROVIDER_UNAVAILABLE',
)
assert.equal(
  dailyDreamProviderState({
    provider: 'local',
    lastWorkerSeenAt: ago(31),
    now,
    gpuBusy: false,
  }),
  'PROVIDER_UNAVAILABLE',
)
assert.equal(
  dailyDreamProviderState({
    provider: 'local',
    lastWorkerSeenAt: ago(5),
    now,
    gpuBusy: true,
  }),
  'WAITING_FOR_GPU',
)
assert.equal(
  dailyDreamProviderState({
    provider: 'local',
    lastWorkerSeenAt: ago(5),
    now,
    gpuBusy: false,
  }),
  'READY',
)
assert.equal(
  dailyDreamProviderState({
    provider: 'agent',
    lastWorkerSeenAt: ago(20 * 60),
    now,
    gpuBusy: true,
  }),
  'READY',
)
assert.equal(
  dailyDreamProviderState({
    provider: 'agent',
    lastWorkerSeenAt: null,
    now,
    gpuBusy: false,
  }),
  'WAITING_FOR_WORKER',
)

// Structured pitch result: exact, text-only, rejected whole when malformed.
const expected = { outputKeys: ['vibe', 'bar'], pitchCount: 2 }
const good = {
  outputs: [
    {
      key: 'bar',
      pitches: [
        { title: ' Moss Tap ', body: 'A bar.' },
        { title: 'B', body: 'C' },
      ],
    },
    {
      key: 'vibe',
      pitches: [
        { title: 'D', body: 'E' },
        { title: 'F', body: 'G' },
      ],
    },
  ],
}
assert.equal(
  normalizeDailyDreamPitchResult(good, expected).outputs[0]!.pitches[0]!.title,
  'Moss Tap',
)
for (const bad of [
  null,
  { outputs: 'x' },
  { outputs: good.outputs, extra: 1 },
  { outputs: [good.outputs[0]] },
  { outputs: [...good.outputs, good.outputs[0]] },
  { outputs: [{ ...good.outputs[0], key: 'nope' }, good.outputs[1]] },
  {
    outputs: [
      { key: 'bar', pitches: [good.outputs[0]!.pitches[0]] },
      good.outputs[1],
    ],
  },
  {
    outputs: [
      {
        key: 'bar',
        pitches: [
          { title: '', body: 'x' },
          { title: 'B', body: 'C' },
        ],
      },
      good.outputs[1],
    ],
  },
  {
    outputs: [
      {
        key: 'bar',
        pitches: [
          { title: 'x'.repeat(161), body: 'x' },
          { title: 'B', body: 'C' },
        ],
      },
      good.outputs[1],
    ],
  },
  {
    outputs: [
      {
        key: 'bar',
        pitches: [
          { title: 'A', body: 'x', artJobId: 3 },
          { title: 'B', body: 'C' },
        ],
      },
      good.outputs[1],
    ],
  },
]) {
  assert.throws(() => normalizeDailyDreamPitchResult(bad, expected))
}

// Schema and migration stay additive.
const schema = readFileSync('prisma/schema.prisma', 'utf8')
assert.match(schema, /model DailyDreamClaim \{/)
assert.match(schema, /model DailyDreamWorker \{/)
assert.match(schema, /leaseToken String +@unique/)
assert.match(schema, /@@index\(\[status, provider, nextAttemptAt\]\)/)
const migration = readFileSync(
  'prisma/migrations/20261211130000_daily_dream_queue_leases/migration.sql',
  'utf8',
)
assert.ok(!/DROP |RENAME |MODIFY /i.test(migration))

// Server: worker-only claims, CAS, leases, no provider calls, owner safety.
const server = readFileSync('server/utils/dailyDreamQueue.ts', 'utf8')
assert.ok(server.includes("auth.kind === 'agent-credential'"))
assert.ok(server.includes('!auth.isAdmin && !auth.isServerKey'))
assert.ok(server.includes('attempts: candidate.attempts'))
assert.ok(server.includes('provider: input.provider'))
assert.ok(server.includes('fairDailyDreamOrder(candidates)'))
assert.ok(server.includes('DAILY_DREAM_DAILY_CAPACITY[input.stage]'))
assert.ok(server.includes("status: 'TRAINING'"))
assert.ok(server.includes('attempts: { decrement: 1 }'))
assert.ok(server.includes('leaseExpiresAt: { gte: new Date() }'))
for (const forbidden of [
  'textProviderService',
  'createTextCompletion',
  'fetch(',
  'openai',
  'anthropic',
]) {
  assert.ok(
    !server.includes(forbidden),
    `queue must not call providers: ${forbidden}`,
  )
}
const state = readFileSync('server/utils/dailyDreamRequestState.ts', 'utf8')
assert.ok(state.includes('provider: input.provider'))
assert.ok(state.includes('omit: dailyDreamOwnerOmit'))
assert.ok(state.includes('export async function rerouteDailyDreamRequest'))
assert.ok(state.includes('export async function retryDailyDreamRequest'))
const list = readFileSync(
  'server/api/daily-dream-studio/requests/index.get.ts',
  'utf8',
)
assert.ok(list.includes('dailyDreamScheduleFor('))
assert.ok(list.includes('omit: dailyDreamOwnerOmit'))
for (const route of [
  'server/api/daily-dream-studio/queue/claim.post.ts',
  'server/api/daily-dream-studio/queue/[id]/heartbeat.post.ts',
  'server/api/daily-dream-studio/queue/[id]/release.post.ts',
]) {
  assert.ok(
    readFileSync(route, 'utf8').includes('requireDailyDreamWorker(event)'),
    route,
  )
}

console.log('Daily Dream queue contracts passed.')

const roundOutput = {
  id: 8,
  outputKey: 'dream',
  status: 'PENDING',
  pitchRound: 2,
}
const roundInput = { outputKeys: ['dream'], pitchCount: 1 }
const roundResult = {
  outputs: [{ key: 'dream', pitches: [{ title: ' A ', body: ' B ' }] }],
}
assert.deepEqual(
  planDailyDreamPitchRound(roundResult, roundInput, [roundOutput]),
  [{ outputId: 8, round: 3, pitches: [{ title: 'A', body: 'B', ordinal: 1 }] }],
)
assert.throws(() => planDailyDreamPitchRound(roundResult, roundInput, []))
assert.throws(() =>
  planDailyDreamPitchRound(roundResult, roundInput, [
    { ...roundOutput, status: 'READY' },
  ]),
)
assert.throws(() =>
  planDailyDreamPitchRound(roundResult, { ...roundInput, pitchCount: 0 }, [
    roundOutput,
  ]),
)
assert.throws(() =>
  planDailyDreamPitchRound(roundResult, roundInput, [
    { ...roundOutput, pitchRound: 2147483647 },
  ]),
)
const pitchStage = readFileSync('server/utils/dailyDreamPitchStage.ts', 'utf8')
assert.ok(
  pitchStage.includes(
    "await assertDailyDreamLease(tx, id, leaseToken, 'pitch')",
  ),
)
assert.ok(pitchStage.includes('tx.dailyDreamPitch.createMany'))
assert.ok(pitchStage.includes('tx.dailyDreamClaim.updateMany'))
assert.ok(pitchStage.includes('planDailyDreamPitchRound('))
assert.ok(!pitchStage.includes('artJob.create'))
const completionRoute = readFileSync(
  'server/api/daily-dream-studio/queue/[id]/complete-pitch.post.ts',
  'utf8',
)
assert.ok(completionRoute.includes('requireDailyDreamWorker(event)'))

const context = readFileSync('server/utils/dailyDreamWorkerContext.ts', 'utf8')
assert.ok(context.includes('where: { id: request.userId }'))
assert.ok(context.includes("userHasRole(owner, 'FAMILY')"))
assert.ok(context.includes('viewerShowsMature(owner)'))
assert.ok(context.includes('resolveDailyDreamReferenceCard('))
assert.ok(context.includes('randomIds[slot.key]'))
assert.ok(context.includes('allowExternalModel: false'))
assert.ok(server.includes('input: resolved.storedInput'))
assert.ok(server.includes('revision: candidate.revision'))
assert.ok(
  server.indexOf('await resolveDailyDreamWorkerContext(candidate)') <
    server.indexOf('tx.dailyDreamClaim.create'),
)
assert.ok(server.includes('context: resolved.context'))

const executionInput = normalizeDailyDreamInput({
  version: 1,
  provider: 'local',
  pitchCount: 1,
  sharedDirection: 'Coral city',
  sharedFacetIds: [7],
  outputs: [
    { key: 'dream', kind: 'Dream Vibe', direction: 'Jazz' },
    { key: 'bar', kind: 'Location' },
  ],
})
const executionArgs = {
  requestId: 32,
  input: executionInput,
  isMature: false,
  outputs: [
    { ...roundOutput, selectionComment: 'More whimsy' },
    { ...roundOutput, id: 9, outputKey: 'bar' },
  ],
  context: {
    allowExternalModel: false as const,
    outputs: [
      {
        key: 'dream',
        facets: [
          {
            id: 7,
            title: 'Coral',
            taxonomy: 'THEME',
            canonicalValue: 'coral',
            clause: 'reef',
          },
        ],
        references: [],
      },
      {
        key: 'bar',
        facets: [],
        references: [
          {
            id: 5,
            kind: 'location',
            label: 'Moss Tap',
            clause: 'mossy tavern',
            scope: 'shared',
            mode: 'random',
          },
        ],
      },
    ],
  },
}
const plans = planDailyDreamPitchExecution(executionArgs)
assert.equal(plans.length, 2)
assert.equal(plans[0]!.round, 3)
assert.ok(plans[0]!.prompt.includes('More whimsy'))
assert.ok(plans[1]!.prompt.includes('Moss Tap'))
assert.deepEqual(planDailyDreamPitchExecution(executionArgs), plans)
assert.notEqual(
  planDailyDreamPitchExecution({ ...executionArgs, isMature: true })[0]!
    .idempotencyKey,
  plans[0]!.idempotencyKey,
)
assert.throws(() =>
  planDailyDreamPitchExecution({
    ...executionArgs,
    context: { ...executionArgs.context, outputs: [] },
  }),
)
const defaults = {
  provider: 'ollama' as const,
  models: { ollama: 'test-model' },
}
const job = dailyDreamPitchTextJob(plans[0]!, defaults)
assert.equal(job.provider, 'ollama')
assert.equal(job.model, 'test-model')
assert.equal(job.request.format, 'json')
assert.equal(job.request.maxTokens, 2048)
assert.equal(job.idempotencyKey, plans[0]!.idempotencyKey)
assert.notEqual(
  dailyDreamPitchTextJob(plans[0]!, defaults, 1).idempotencyKey,
  job.idempotencyKey,
)
const pitchText = (key: string) =>
  JSON.stringify({
    outputs: [{ key, pitches: [{ title: 'One', body: 'A dream.' }] }],
  })
const doneJobs = plans.map((plan) => ({
  status: 'DONE',
  result: { text: pitchText(plan.key) },
}))
assert.equal(collectDailyDreamPitchJobs(plans, doneJobs).status, 'complete')
assert.deepEqual(
  collectDailyDreamPitchJobs(plans, [
    doneJobs[0]!,
    { status: 'PENDING', result: null },
  ]),
  { status: 'pending' },
)
assert.deepEqual(
  collectDailyDreamPitchJobs(plans, [
    doneJobs[0]!,
    { status: 'FAILED', result: null },
  ]),
  { status: 'failed' },
)
assert.deepEqual(
  collectDailyDreamPitchJobs(plans, [doneJobs[0]!, doneJobs[0]!]),
  { status: 'failed' },
)
assert.deepEqual(
  collectDailyDreamPitchJobs(plans, [
    doneJobs[0]!,
    { status: 'DONE', result: { text: '{}' } },
  ]),
  { status: 'failed' },
)
async function verifyTrustedAgentExecution() {
  let checks = 0
  const result = await executeDailyDreamAgentPitches(plans, {
    allowExternalModel: false,
    assertLease: async () => {
      checks++
    },
    generate: async ({ prompt }) => pitchText(JSON.parse(prompt).key),
  })
  assert.equal(result.status, 'complete')
  assert.equal(checks, 3)
  let calls = 0
  await assert.rejects(
    executeDailyDreamAgentPitches(plans, {
      allowExternalModel: false,
      assertLease: async () => {
        throw new Error('lease lost')
      },
      generate: async () => {
        calls++
        return ''
      },
    }),
  )
  assert.equal(calls, 0)
}
void verifyTrustedAgentExecution().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
const adapter = readFileSync('server/utils/dailyDreamTextJobAdapter.ts', 'utf8')
assert.ok(adapter.includes('enqueueTextJob(request.userId, input)'))
assert.ok(adapter.includes('options.sharedSchedulerReady !== true'))
assert.ok(
  adapter.includes(
    "await completeDailyDreamPitchStage(id, leaseToken, pass.result, 'local')",
  ),
)

const identity = parseDailyDreamPitchJobKey(plans[0]!.idempotencyKey)!
assert.deepEqual(
  [identity.requestId, identity.outputId, identity.round, identity.retry],
  [32, 8, 3, 0],
)
assert.equal(
  parseDailyDreamPitchJobKey(plans[0]!.idempotencyKey + ':r4')?.retry,
  4,
)
for (const malformed of [
  'ddpitch:',
  'ddpitch:0:8:3:' + 'a'.repeat(32),
  'ddpitch:2147483648:8:3:' + 'a'.repeat(32),
  plans[0]!.idempotencyKey + ':r5',
]) {
  assert.ok(isDailyDreamPitchJobKey(malformed))
  assert.equal(parseDailyDreamPitchJobKey(malformed), null)
}
assert.ok(isDailyDreamPitchJobKey('DDPITCH:bad'))
assert.ok(!isDailyDreamPitchJobKey('other:123456'))
const candidate = {
  provider: job.provider,
  model: job.model,
  request: JSON.stringify(job.request),
}
assert.ok(dailyDreamPitchJobMatches(identity, plans[0]!, candidate))
assert.ok(!dailyDreamPitchJobMatches(identity, plans[1]!, candidate))
assert.ok(
  !dailyDreamPitchJobMatches(identity, plans[0]!, {
    ...candidate,
    request: JSON.stringify({
      ...job.request,
      messages: [{ role: 'user', content: 'stale prompt' }],
    }),
  }),
)
const parent = {
  userId: 11,
  provider: 'local',
  status: 'PITCHING',
  leaseToken: 'lease',
  leaseExpiresAt: new Date(now.getTime() + 60_000),
  Outputs: executionArgs.outputs,
}
assert.equal(dailyDreamPitchParentDecision(identity, 11, parent, now), 'allow')
assert.equal(dailyDreamPitchParentDecision(identity, 12, parent, now), 'cancel')
assert.equal(dailyDreamPitchParentDecision(identity, 11, null, now), 'cancel')
for (const change of [
  { status: 'QUEUED' },
  { leaseExpiresAt: now },
  { leaseToken: null },
]) {
  assert.equal(
    dailyDreamPitchParentDecision(identity, 11, { ...parent, ...change }, now),
    'defer',
  )
}
for (const change of [
  { status: 'CANCELLED' },
  { status: 'AWAITING_SELECTION' },
  { provider: 'agent' },
  { Outputs: [{ ...roundOutput, pitchRound: 3 }] },
]) {
  assert.equal(
    dailyDreamPitchParentDecision(identity, 11, { ...parent, ...change }, now),
    'cancel',
  )
}
const guard = readFileSync('server/utils/dailyDreamPitchClaimGuard.ts', 'utf8')
assert.ok(guard.includes('resolveDailyDreamWorkerContext(parent)'))
assert.ok(guard.includes('revision: parent.revision'))
assert.ok(guard.includes('dailyDreamPitchJobMatches(identity, plan,'))
const textQueue = readFileSync('server/utils/textJobQueue.ts', 'utf8')
assert.ok(
  textQueue.indexOf('await checkDailyDreamPitchClaim(candidate)') <
    textQueue.indexOf('const leaseToken = newTextJobLeaseToken()'),
)

const localAdvance = readFileSync(
  'server/api/daily-dream-studio/queue/[id]/advance-local-pitch.post.ts',
  'utf8',
)
assert.ok(localAdvance.includes('requireDailyDreamWorker(event)'))
assert.ok(localAdvance.includes('!auth.isServerKey'))
assert.ok(
  localAdvance.includes(
    "process.env.DAILY_DREAM_LOCAL_PITCH_ENABLED !== 'true'",
  ),
)
assert.ok(localAdvance.includes('parseDailyDreamHeartbeat'))
assert.ok(localAdvance.includes('advanceDailyDreamLocalPitch(id, leaseToken,'))
assert.ok(!localAdvance.includes('pass.result'))
assert.ok(adapter.includes("receipt.provider === 'local'"))
assert.ok(adapter.includes("status: 'already-complete'"))
assert.ok(pitchStage.includes('provider: expectedProvider'))
assert.ok(pitchStage.includes('receipt.provider === expectedProvider'))
assert.ok(completionRoute.includes("'agent'"))
assert.ok(textQueue.includes('...textJobClaimableWhere(filter, new Date())'))
assert.ok(textQueue.includes('nextAttemptAt: new Date(Date.now() + 30_000)'))
const heartbeatBody = textQueue.slice(
  textQueue.indexOf('export async function heartbeatTextJob'),
  textQueue.indexOf('export async function completeTextJob'),
)
assert.ok(heartbeatBody.includes('await checkDailyDreamPitchClaim(job)'))
assert.ok(heartbeatBody.includes('cancelRequestedAt: now'))
const completionBody = textQueue.slice(
  textQueue.indexOf('export async function completeTextJob'),
  textQueue.indexOf('export async function failTextJob'),
)
assert.ok(completionBody.includes('await checkDailyDreamPitchClaim(job)'))
assert.ok(completionBody.includes('cancelRequestedAt: null'))
assert.ok(completionBody.includes('TextJob cancellation requested.'))

const localTick = readFileSync(
  'server/api/daily-dream-studio/queue/local-pitch-tick.post.ts',
  'utf8',
)
assert.ok(localTick.includes('!auth.isServerKey'))
assert.ok(
  localTick.includes("process.env.DAILY_DREAM_LOCAL_PITCH_ENABLED !== 'true'"),
)
assert.match(localTick, /dreamLocalModelAvailable\(\s*models,/)
assert.ok(localTick.includes('leaseOwner: workerId'))
assert.ok(localTick.includes('await heartbeatDailyDreamLease(id, leaseToken)'))
assert.ok(localTick.includes('advanceDailyDreamLocalPitch(id, leaseToken,'))
assert.ok(localTick.includes("outcome: 'retry'"))
assert.ok(!localTick.includes('pass.result'))
assert.ok(!localTick.includes('data: claim'))
const localTickContract = readFileSync(
  'server/utils/dreamLocalScheduler.ts',
  'utf8',
)
assert.ok(localTickContract.includes("defaults.provider === 'ollama'"))
assert.ok(localTickContract.includes('models.includes(defaults.models.ollama)'))

const localCapability = parseDreamLocalTick({
  workerId: 'relay-text',
  models: ['qwen:4b', 'qwen:4b'],
})
assert.deepEqual(localCapability, {
  workerId: 'relay-text',
  models: ['qwen:4b'],
})
assert.equal(
  dreamLocalModelAvailable(localCapability.models, {
    provider: 'ollama',
    models: { ollama: 'qwen:4b' },
  }),
  true,
)
assert.equal(
  dreamLocalModelAvailable(localCapability.models, {
    provider: 'ollama',
    models: { ollama: 'qwen:8b' },
  }),
  false,
)
assert.equal(
  dreamLocalModelAvailable(localCapability.models, {
    provider: 'comfy',
    models: { comfy: 'qwen:4b' },
  }),
  false,
)
assert.throws(() => parseDreamLocalTick({ workerId: 'relay-text', models: [] }))
assert.throws(() =>
  parseDreamLocalTick({
    workerId: 'relay-text',
    models: ['qwen:4b'],
    requestId: 1,
  }),
)

const planKeys = plans.map((plan) => plan.idempotencyKey)
assert.deepEqual(parseAgentPitchPlanKeys(planKeys), planKeys)
assert.ok(agentPitchPlansMatch(planKeys, plans))
assert.ok(!agentPitchPlansMatch([...planKeys].reverse(), plans))
assert.ok(!agentPitchPlansMatch(planKeys.slice(0, 1), plans))
assert.ok(
  !agentPitchPlansMatch(
    planKeys,
    planDailyDreamPitchExecution({ ...executionArgs, isMature: true }),
  ),
)
for (const raw of [
  [],
  [planKeys[0], planKeys[0]],
  ['bad'],
  [planKeys[0] + ':r1'],
])
  assert.throws(() => parseAgentPitchPlanKeys(raw))
const agentPlanSource = readFileSync(
  'server/utils/dailyDreamAgentPitch.ts',
  'utf8',
)
assert.ok(agentPlanSource.includes('resolveDailyDreamWorkerContext(request)'))
assert.ok(
  agentPlanSource.includes('agentPitchPlansMatch(planKeys, fresh.plans)'),
)
assert.ok(agentPlanSource.includes('fresh.revision'))
assert.ok(agentPlanSource.includes('allowExternalModel: false'))
const planRoute = readFileSync(
  'server/api/daily-dream-studio/queue/[id]/agent-plan.post.ts',
  'utf8',
)
assert.ok(planRoute.includes('auth.isServerKey'))
assert.ok(planRoute.includes('private, no-store'))
assert.ok(completionRoute.includes('completeTrustedAgentPitch'))
assert.ok(pitchStage.includes('revision: expectedRevision'))

const creationInput = normalizeDailyDreamInput({
  version: 1,
  provider: 'agent',
  pitchCount: 1,
  sharedDirection: 'Glass city',
  outputs: [
    { key: 'vibe', kind: 'Dream Vibe' },
    { key: 'person', kind: 'Character' },
  ],
})
const creationArgs = {
  requestId: 71,
  input: creationInput,
  isPublic: false,
  isMature: false,
  outputs: creationInput.outputs.map((spec, index) => ({
    id: index + 1,
    outputKey: spec.key,
    kind: spec.kind,
    revision: 2,
    status: 'READY',
    entityId: null,
    entityType: null,
    pitchRound: 1,
    selectedPitchId: index + 1,
    selectionComment: 'More wonder',
    Pitches: [
      { id: index + 1, round: 1, title: 'Selected', body: 'Selected text' },
    ],
  })),
  context: {
    allowExternalModel: false,
    sharedReferences: [
      { id: 13, kind: 'vibe', isPublic: false, isMature: false },
    ],
    outputs: creationInput.outputs.map((spec) => ({
      key: spec.key,
      facets: [{ id: 7, clause: 'glass' }],
      references: [],
    })),
  },
}
const creation = planDailyDreamCreation(creationArgs)
assert.equal(creation.outputs[0]?.selected?.body, 'Selected text')
assert.equal(creation.outputs[0]?.comment, 'More wonder')
assert.equal(creation.outputs[1]?.artKey, 'ddcreate:71:2')
assert.deepEqual(creation.existingVibeIds, [13])
assert.deepEqual(planDailyDreamCreation(creationArgs), creation)
assert.notEqual(
  planDailyDreamCreation({ ...creationArgs, isPublic: true }).planKey,
  creation.planKey,
)
assert.throws(() =>
  planDailyDreamCreation({
    ...creationArgs,
    outputs: creationArgs.outputs.map((row) => ({ ...row, pitchRound: 2 })),
  }),
)
assert.throws(() =>
  planDailyDreamCreation({
    ...creationArgs,
    outputs: creationArgs.outputs.map((row) => ({ ...row, entityId: 1 })),
  }),
)
const direct = planDailyDreamCreation({
  ...creationArgs,
  input: { ...creationInput, pitchCount: 0 },
  outputs: creationArgs.outputs.map((row) => ({
    ...row,
    selectedPitchId: null,
    Pitches: [],
  })),
})
assert.equal(direct.outputs[0]?.selected, null)
const bundleResult = {
  outputs: creation.outputs.map((o) => ({
    key: o.key,
    title: 'New resource',
    description: 'Its story.',
    artPrompt: 'Glass streets',
    compactArtPrompt: 'crystal towers',
  })),
}
assert.equal(
  normalizeDailyDreamCreationResult(bundleResult, creation).length,
  2,
)
assert.throws(() =>
  normalizeDailyDreamCreationResult(
    { outputs: bundleResult.outputs.slice(0, 1) },
    creation,
  ),
)
assert.throws(() =>
  normalizeDailyDreamCreationResult(
    { outputs: bundleResult.outputs.map((o) => ({ ...o, userId: 1 })) },
    creation,
  ),
)
assert.throws(() => dailyDreamCreationArtKey(71, 0))
const vibeScope = { userId: 7, isPublic: false, isMature: false }
const vibe = { ...vibeScope, isActive: true, dreamType: 'PITCH' }
assert.ok(dailyDreamOwnedVibeLink(vibeScope, vibe))
assert.ok(!dailyDreamOwnedVibeLink(vibeScope, { ...vibe, userId: 8 }))
assert.ok(!dailyDreamOwnedVibeLink(vibeScope, { ...vibe, isPublic: true }))
assert.ok(
  !dailyDreamOwnedVibeLink(vibeScope, { ...vibe, dreamType: 'LOCATION' }),
)
const writer = readFileSync('server/utils/dailyDreamCreationWriter.ts', 'utf8')
assert.ok(writer.includes('await enqueueArt(tx,'))
assert.ok(
  writer.includes('attemptFingerprint: artRequestKeyFingerprint(spec.artKey)'),
)
assert.ok(writer.includes("isolationLevel: 'Serializable'"))
assert.ok(writer.includes('tx.dreamRelation.createMany'))
assert.ok(writer.includes('tx.characterFacet.createMany'))
assert.ok(writer.includes('tx.rewardFacet.createMany'))
assert.ok(writer.includes('tx.scenarioFacet.createMany'))
assert.ok(writer.includes('tx.dailyDreamClaim.updateMany'))

const artText = normalizeDailyDreamCreationResult(bundleResult, creation)[0]!
const artInput = {
  scope: vibeScope,
  requestId: 71,
  spec: creation.outputs[0]!,
  text: artText,
  entity: { entityType: 'dream' as const, entityId: 123 },
}
const createdArt = buildDailyDreamCreationArt(artInput)
const artPayload = JSON.parse(createdArt.payload)
assert.equal(createdArt.engine, 'COMFY')
assert.equal(createdArt.userId, vibeScope.userId)
assert.equal(createdArt.projectSlug, 'daily-dream-studio')
assert.equal(artPayload.requestKey, 'ddcreate:71:1')
assert.equal(artPayload.save.isPublic, false)
assert.equal(artPayload.save.isMature, false)
assert.equal(artPayload.dreamStudioCreation.entityId, 123)
assert.equal(
  artPayload.dreamStudioCreation.contextDigest,
  creationArtContextDigest(vibeScope, artInput.spec),
)
assert.ok(artPayload.workflow)
assert.ok(!artPayload.entityArt)
assert.ok(isDreamCreationArtKey('DDCREATE:71:1'))
assert.ok(!isDreamCreationArtKey('ddset:71:1'))
assert.notEqual(
  creationArtContextDigest(vibeScope, artInput.spec),
  creationArtContextDigest({ ...vibeScope, isPublic: true }, artInput.spec),
)
assert.throws(() => buildDailyDreamCreationArt({ ...artInput, requestId: 72 }))
const creationAdapter = readFileSync(
  'server/utils/dailyDreamCreationArt.ts',
  'utf8',
)
assert.ok(creationAdapter.includes('await tx.artJob.create'))
assert.ok(creationAdapter.includes('resolveDailyDreamWorkerContext(request)'))
assert.ok(creationAdapter.includes('output.entityId !== tag.entityId'))
assert.ok(creationAdapter.includes("userHasRole(owner, 'FAMILY')"))
assert.ok(
  writer.includes('enqueueArt: EnqueueArt = enqueueDailyDreamCreationArt'),
)
const claimArtSource = readFileSync(
  'server/api/art/queue/claim.post.ts',
  'utf8',
)
assert.ok(claimArtSource.includes('await revalidateDailyDreamCreationArt('))
const enqueueArtSource = readFileSync('server/api/art/enqueue.post.ts', 'utf8')
assert.ok(enqueueArtSource.includes('isDreamCreationArtKey(requestKey)'))

assert.equal(studioDeliveryStatus(['RENDERING', 'FAILED']), 'RENDERING')
assert.equal(studioDeliveryStatus(['DELIVERED', 'FAILED']), 'FAILED')
assert.equal(studioDeliveryStatus(['DELIVERED', 'DELIVERED']), 'DELIVERED')
assert.equal(studioDeliveryStatus([]), 'RENDERING')
assert.ok(
  studioDeliveryScopeMatches(vibeScope, { ...vibeScope, isActive: true }),
)
assert.ok(
  !studioDeliveryScopeMatches(vibeScope, {
    ...vibeScope,
    isActive: true,
    isPublic: true,
  }),
)
assert.ok(
  !studioDeliveryScopeMatches(vibeScope, {
    ...vibeScope,
    isActive: true,
    userId: 8,
  }),
)
const deliveryRequest = { ...vibeScope, id: 71 }
const deliveryOutput = {
  id: 1,
  outputKey: artInput.spec.key,
  entityType: 'dream',
  entityId: 123,
}
const digest = creationArtContextDigest(vibeScope, artInput.spec)
assert.ok(
  studioDeliveryReceiptMatches(
    createdArt,
    deliveryRequest,
    deliveryOutput,
    createdArt.attemptFingerprint,
    digest,
  ),
)
assert.ok(
  !studioDeliveryReceiptMatches(
    createdArt,
    deliveryRequest,
    { ...deliveryOutput, entityId: 124 },
    createdArt.attemptFingerprint,
    digest,
  ),
)
assert.ok(
  !studioDeliveryReceiptMatches(
    createdArt,
    deliveryRequest,
    deliveryOutput,
    'wrong',
    digest,
  ),
)
assert.ok(
  !studioDeliveryReceiptMatches(
    createdArt,
    deliveryRequest,
    deliveryOutput,
    createdArt.attemptFingerprint,
    'changed',
  ),
)
const deliverySource = readFileSync(
  'server/utils/dailyDreamDelivery.ts',
  'utf8',
)
assert.ok(deliverySource.includes('FOR UPDATE'))
assert.ok(deliverySource.includes('await applyEntityArtImage(tx,'))
assert.ok(deliverySource.includes('entity.slug === expectedSlug'))
assert.match(deliverySource, /status: 'PENDING',\s*attempts: 0/)
assert.ok(!deliverySource.includes('tx.artJob.create'))
assert.ok(
  readFileSync('server/api/art/queue/[id]/complete.post.ts', 'utf8').includes(
    'await notifyDailyDreamDelivery(updated)',
  ),
)
assert.ok(
  readFileSync('server/utils/dailyDreamRequestState.ts', 'utf8').includes(
    'await retryDailyDreamDelivery(id, revision, auth)',
  ),
)

const agentCreate = readFileSync(
  'server/utils/dailyDreamAgentCreation.ts',
  'utf8',
)
assert.match(
  agentCreate,
  /readDailyDreamCreationPlan\(\s*id,\s*leaseToken,\s*'agent',?\s*\)/,
)
assert.ok(agentCreate.includes('allowExternalModel: false'))
assert.ok(agentCreate.includes('enqueueDailyDreamCreationArt'))
const createPlanRoute = readFileSync(
  'server/api/daily-dream-studio/queue/[id]/creation-plan.post.ts',
  'utf8',
)
const createCompleteRoute = readFileSync(
  'server/api/daily-dream-studio/queue/[id]/complete-creation.post.ts',
  'utf8',
)
for (const source of [createPlanRoute, createCompleteRoute]) {
  assert.ok(source.includes('auth.isServerKey'))
  assert.ok(source.includes('private, no-store'))
}
assert.ok(createCompleteRoute.includes('parseDailyDreamCreationCompletion'))
const creationClaimRoute = readFileSync(
  'server/api/daily-dream-studio/queue/claim.post.ts',
  'utf8',
)
assert.ok(
  creationClaimRoute.includes(
    "input.stage === 'create' && input.provider === 'local'",
  ),
)
assert.ok(writer.includes('previous.provider === expectedProvider'))
assert.ok(writer.includes('receipt.provider === expectedProvider'))

const creationJobs = planLocalCreationJobs(creation, defaults)
assert.equal(creationJobs.length, creation.outputs.length)
const localJobPlan = creationJobs[0]!
const localJob = localCreationTextInput(localJobPlan)
assert.equal(localJob.request.maxTokens, 1536)
assert.equal(localJob.provider, 'ollama')
assert.equal(localJob.request.format, 'json')
const localIdentity = parseDailyDreamCreationTextKey(localJob.idempotencyKey!)!
assert.equal(localIdentity.requestId, creation.requestId)
assert.equal(localIdentity.outputId, localJobPlan.outputId)
assert.ok(isDailyDreamCreationTextKey('DDCTEXT:bad'))
assert.equal(parseDailyDreamCreationTextKey('DDCTEXT:bad'), null)
const localStored = { ...localJob, request: JSON.stringify(localJob.request) }
assert.ok(localCreationJobMatches(localJobPlan, 0, localStored))
assert.ok(
  !localCreationJobMatches(localJobPlan, 0, { ...localStored, model: 'wrong' }),
)
assert.ok(
  !localCreationJobMatches(localJobPlan, 0, { ...localStored, request: '{}' }),
)
assert.notEqual(
  planLocalCreationJobs(creation, {
    provider: 'ollama',
    models: { ollama: 'other-model' },
  })[0]?.idempotencyKey,
  localJob.idempotencyKey,
)
assert.throws(() =>
  planLocalCreationJobs(creation, {
    provider: 'comfy',
    models: { comfy: 'test-model' },
  }),
)
const localParent = {
  userId: 7,
  provider: 'local',
  status: 'MATERIALIZING',
  leaseToken: 'lease',
  leaseExpiresAt: new Date('2030-01-01'),
  Outputs: [{ id: localIdentity.outputId, status: 'READY', entityId: null }],
}
const nowLocal = new Date('2026-12-12')
assert.equal(
  localCreationParentDecision(localIdentity, 7, localParent, nowLocal),
  'allow',
)
assert.equal(
  localCreationParentDecision(localIdentity, 8, localParent, nowLocal),
  'cancel',
)
assert.equal(
  localCreationParentDecision(
    localIdentity,
    7,
    { ...localParent, status: 'QUEUED_FOR_CREATION' },
    nowLocal,
  ),
  'defer',
)
assert.equal(
  localCreationParentDecision(
    localIdentity,
    7,
    { ...localParent, provider: 'agent' },
    nowLocal,
  ),
  'cancel',
)
const completedCreationJobs = creationJobs.map((plan) => ({
  plan,
  status: 'DONE',
  result: {
    text: JSON.stringify({
      outputs: bundleResult.outputs.filter((output) => output.key === plan.key),
    }),
  },
}))
assert.equal(
  collectLocalCreationJobs(creation, completedCreationJobs).status,
  'complete',
)
assert.equal(
  collectLocalCreationJobs(
    creation,
    completedCreationJobs.map((job) => ({ ...job, result: { text: '{}' } })),
  ).status,
  'failed',
)
assert.ok(localTick.includes('advanceDailyDreamLocalCreation(id, leaseToken,'))
assert.ok(guard.includes('return checkDailyDreamCreationClaim(job)'))
const localCreationAdapter = readFileSync(
  'server/utils/dailyDreamLocalCreationAdapter.ts',
  'utf8',
)
// Prettier may wrap these calls across lines; compare whitespace-insensitively.
const compactSource = (source: string) =>
  source.replace(/\s+/g, '').replace(/,\)/g, ')')
assert.ok(
  compactSource(localCreationAdapter).includes(
    compactSource("readDailyDreamCreationPlan(id, leaseToken, 'local')"),
  ),
)
assert.ok(
  compactSource(localCreationAdapter).includes(
    compactSource(
      'materializeDailyDreamBundle(id, leaseToken, plan.planKey, pass.result,',
    ),
  ),
)

const springDay = studioCompletionDayRange('2026-03-08')
assert.equal(springDay.start.toISOString(), '2026-03-08T08:00:00.000Z')
assert.equal(springDay.end.toISOString(), '2026-03-09T07:00:00.000Z')
const fallDay = studioCompletionDayRange('2026-11-01')
assert.equal(fallDay.start.toISOString(), '2026-11-01T07:00:00.000Z')
assert.equal(fallDay.end.toISOString(), '2026-11-02T08:00:00.000Z')
assert.throws(() => studioCompletionDayRange('2026-02-30'))
const feedParent = { id: 71, userId: 7, isPublic: false, isMature: false }
const feedOutput = {
  id: 2,
  outputKey: 'person',
  status: 'DELIVERED',
  kind: 'Character',
  entityType: 'character',
  entityId: 123,
  updatedAt: new Date('2026-12-13T07:59:59Z'),
}
const feedEntity = {
  id: 123,
  slug: 'dream-studio-71-2',
  userId: 7,
  isPublic: false,
  isMature: false,
  isActive: true,
  artImageId: 321,
  name: 'A glasswalker',
}
const feedImage = {
  id: 321,
  userId: 7,
  isPublic: false,
  isMature: false,
  isActive: true,
  fileType: 'webp',
}
const feedJob = {
  userId: 7,
  projectSlug: 'daily-dream-studio',
  status: 'DONE',
  artImageId: 321,
  attemptFingerprint: 'fingerprint',
  payload: JSON.stringify({
    requestKey: 'ddcreate:71:2',
    save: { isPublic: false, isMature: false },
    dreamStudioCreation: {
      version: 1,
      requestId: 71,
      outputId: 2,
      outputKey: 'person',
      entityId: 123,
      entityType: 'character',
      contextDigest: 'a'.repeat(64),
    },
  }),
}
const feedCard = studioCompletionCard(
  feedParent,
  feedOutput,
  feedEntity,
  feedImage,
  feedJob,
  'fingerprint',
)
assert.equal(feedCard?.day, '2026-12-12')
assert.equal(feedCard?.key, 'output:2')
assert.equal(
  feedCard?.artUrl,
  '/api/daily-dream-studio/completions/2/image?day=2026-12-12',
)
assert.equal(
  studioCompletionCard(
    feedParent,
    { ...feedOutput, status: 'RENDERING' },
    feedEntity,
    feedImage,
    feedJob,
    'fingerprint',
  ),
  null,
)
assert.equal(
  studioCompletionCard(
    feedParent,
    feedOutput,
    { ...feedEntity, isPublic: true },
    feedImage,
    feedJob,
    'fingerprint',
  ),
  null,
)
assert.equal(
  studioCompletionCard(
    feedParent,
    feedOutput,
    feedEntity,
    { ...feedImage, isActive: false },
    feedJob,
    'fingerprint',
  ),
  null,
)
assert.equal(
  studioCompletionCard(
    feedParent,
    feedOutput,
    feedEntity,
    feedImage,
    { ...feedJob, userId: 8 },
    'fingerprint',
  ),
  null,
)
assert.equal(
  studioCompletionCard(
    feedParent,
    feedOutput,
    { ...feedEntity, artImageId: 222 },
    feedImage,
    feedJob,
    'fingerprint',
  ),
  null,
)
const completionFeed = readFileSync(
  'server/utils/dailyDreamCompletionFeed.ts',
  'utf8',
)
// Family-wide: every active member's submitted requests, maturity-gated.
assert.ok(
  completionFeed.includes(
    'dailyDreamFamilyCompletionScope(viewerShowsMature(auth.user))',
  ),
)
assert.ok(completionFeed.includes('...(showMature ? {} : { isMature: false })'))
assert.ok(
  completionFeed.includes('job.userId !== parent.userId') ||
    completionFeed.includes('userId: { in: owners }'),
)
assert.ok(completionFeed.includes("status: 'DELIVERED'"))
assert.ok(!completionFeed.includes('.create('))
assert.ok(!completionFeed.includes('.update('))
const completionFeedRoute = readFileSync(
  'server/api/daily-dream-studio/completions.get.ts',
  'utf8',
)
assert.ok(completionFeedRoute.includes('requireDailyDreamMember(event)'))
assert.ok(completionFeedRoute.includes('private, no-store'))

assert.deepEqual(
  studioArtSetIdentity(
    JSON.stringify({
      dreamArtSet: { id: 12, ordinal: 50 },
      requestKey: 'ddset:12:50',
    }),
  ),
  { setId: 12, ordinal: 50 },
)
assert.equal(
  studioArtSetIdentity(
    JSON.stringify({
      dreamArtSet: { id: 12, ordinal: 51 },
      requestKey: 'ddset:12:51',
    }),
  ),
  null,
)
assert.equal(
  studioArtSetIdentity(
    JSON.stringify({
      dreamArtSet: { id: 12, ordinal: 1 },
      requestKey: 'ddset:13:1',
    }),
  ),
  null,
)
assert.deepEqual(
  mergeStudioCompletionPage(
    [{ key: 'output:1', value: 'old' }],
    [
      { key: 'output:1', value: 'new' },
      { key: 'artset:1:1', value: 'art' },
    ],
  ),
  [
    { key: 'output:1', value: 'new' },
    { key: 'artset:1:1', value: 'art' },
  ],
)
const artSetFeedSource = readFileSync(
  'server/utils/dailyDreamArtSetCompletionFeed.ts',
  'utf8',
)
assert.ok(artSetFeedSource.includes('dreamArtSetCompletionMatches'))
assert.ok(artSetFeedSource.includes('latestIds.get(fingerprint)'))
assert.ok(!artSetFeedSource.includes('.create('))
const digestSource = readFileSync(
  'components/dreams/dream-studio-creation-digest.vue',
  'utf8',
)
assert.ok(digestSource.includes('mergeStudioCompletionPage'))
assert.ok(digestSource.includes('current !== epoch'))
assert.ok(digestSource.includes('groupStudioTimeline(entries)'))
assert.ok(!digestSource.includes('type="date"'))
assert.deepEqual(
  groupStudioTimeline([
    { day: '2026-12-12', key: 'a' },
    { day: '2026-12-14', key: 'b' },
    { day: '2026-12-12', key: 'c' },
  ]).map((group) => [group.day, group.items.map((item) => item.key)]),
  [
    ['2026-12-14', ['b']],
    ['2026-12-12', ['a', 'c']],
  ],
)
// A finished creation can go straight into a game: admins get the same
// Add to a game picker that resource pages use.
assert.match(digestSource, /<kr-add-to-game\s+v-if="gameCard"/)
assert.match(digestSource, /v-if="user\.isAdmin && 'entityId' in card"/)

const recipePitchInput = normalizeDailyDreamInput({
  ...executionArgs.input,
  version: 2,
  sharedIngredients: [
    { key: 'phrase', type: 'phrase', text: 'vampire hunter' },
  ],
})
const recipeExecution = {
  ...executionArgs,
  input: recipePitchInput,
  context: {
    ...executionArgs.context,
    outputs: executionArgs.context.outputs.map((output) => ({
      ...output,
      recipeIngredients: Array.from(
        { length: recipePitchInput.pitchCount },
        (_, index) => ({
          round:
            executionArgs.outputs.find((row) => row.outputKey === output.key)!
              .pitchRound + 1,
          ordinal: index + 1,
          ingredients: [
            {
              slotKey: 'shared:phrase',
              type: 'phrase',
              text: 'vampire hunter',
            },
          ],
        }),
      ),
    })),
  },
}
const recipePlans = planDailyDreamPitchExecution(recipeExecution)
assert.equal(JSON.parse(recipePlans[0]!.prompt).recipeIngredients[0].ordinal, 1)
assert.ok(recipePlans[0]!.system.includes('corresponding ordinal'))
assert.notEqual(recipePlans[0]!.idempotencyKey, plans[0]!.idempotencyKey)
assert.throws(() =>
  planDailyDreamPitchExecution({
    ...recipeExecution,
    context: executionArgs.context,
  }),
)
const recipeCreation = planDailyDreamCreation({
  ...creationArgs,
  context: {
    ...creationArgs.context,
    outputs: creationArgs.context.outputs.map((output) => ({
      ...output,
      recipePhrases: ['vampire hunter'],
    })),
  },
})
assert.deepEqual(recipeCreation.outputs[0]?.recipePhrases, ['vampire hunter'])
assert.notEqual(recipeCreation.planKey, creation.planKey)

assert.deepEqual(normalizeDailyDreamImageModel({ engine: 'krea2' }), {
  engine: 'krea2',
})
assert.deepEqual(
  normalizeDailyDreamImageModel({ engine: 'comfy', checkpointId: 17 }),
  { engine: 'comfy', checkpointId: 17 },
)
for (const raw of [
  { engine: 'comfy', checkpointId: 0 },
  { engine: 'comfy', checkpointId: 17, checkpoint: 'injected.ckpt' },
  { engine: 'krea2', checkpointId: 17 },
  { engine: 'flux' },
])
  assert.throws(() => normalizeDailyDreamImageModel(raw))
for (const path of [
  'flux/flux-turbo.safetensors',
  'Krea-2-Turbo.gguf',
  'sdxl/../../other.safetensors',
  'sdxl/model.gguf',
  'unknown/model.safetensors',
])
  assert.equal(dailyDreamNamedCheckpoint({ localPath: path }), null)
const namedModel = dailyDreamNamedCheckpoint({
  localPath: 'pony/test.safetensors',
})!
assert.equal(namedModel.family, 'pony')
const namedGraph = buildDailyDreamImageWorkflow(
  { engine: 'comfy', checkpointId: 17, ...namedModel },
  'A violet stone tower',
  42,
  false,
)
assert.equal(namedGraph['1']?.inputs?.ckpt_name, 'pony/test.safetensors')
assert.equal(namedGraph['5']?.inputs?.seed, 42)
assert.equal(namedGraph['5']?.inputs?.cfg, namedModel.profile.cfg)
assert.equal(namedGraph['5']?.inputs?.steps, namedModel.profile.steps)
const sd15 = dailyDreamNamedCheckpoint({ localPath: 'sd15/test.ckpt' })!
const smallGraph = buildDailyDreamImageWorkflow(
  { engine: 'comfy', checkpointId: 18, ...sd15 },
  'A silver harbor',
  42,
  true,
)
assert.equal(smallGraph['4']?.inputs?.width, 768)
assert.equal(smallGraph['4']?.inputs?.height, 512)
const catalogSource = readFileSync(
  'server/utils/dailyDreamImageModels.ts',
  'utf8',
)
assert.ok(catalogSource.includes('visibilityWhere'))
assert.ok(catalogSource.includes('viewerShowsMature'))
assert.ok(catalogSource.includes('id: choice.checkpointId'))
assert.ok(catalogSource.includes('nextAfter'))

const chosenArt = buildDailyDreamCreationArt({
  ...artInput,
  spec: {
    ...artInput.spec,
    imageModel: { engine: 'comfy', checkpointId: 17, ...namedModel },
  },
})
const chosenPayload = JSON.parse(chosenArt.payload)
assert.equal(chosenPayload.engine, 'comfy')
assert.equal(
  chosenPayload.workflow['1'].inputs.ckpt_name,
  'pony/test.safetensors',
)
assert.notEqual(chosenPayload.dreamStudioCreation.contextDigest, digest)
const chosenModel = {
  engine: 'comfy' as const,
  checkpointId: 17,
  ...namedModel,
}
assert.ok(creationArtWorkflowMatches(chosenPayload, chosenModel))
const changedSeed = structuredClone(chosenPayload)
changedSeed.workflow['5'].inputs.seed += 1
assert.ok(!creationArtWorkflowMatches(changedSeed, chosenModel))
const changedCheckpoint = structuredClone(chosenPayload)
changedCheckpoint.workflow['1'].inputs.ckpt_name = 'pony/other.safetensors'
assert.ok(!creationArtWorkflowMatches(changedCheckpoint, chosenModel))
const changedReceipt = structuredClone(chosenPayload)
changedReceipt.resources.checkpointResourceId = 18
assert.ok(!creationArtWorkflowMatches(changedReceipt, chosenModel))
const changedPrompt = structuredClone(chosenPayload)
changedPrompt.promptString += ', a second figure'
assert.ok(!creationArtWorkflowMatches(changedPrompt, chosenModel))
const missingWorkflowDigest = structuredClone(chosenPayload)
delete missingWorkflowDigest.dreamStudioCreation.workflowDigest
assert.ok(!creationArtWorkflowMatches(missingWorkflowDigest, chosenModel))
assert.ok(creationArtWorkflowMatches(artPayload, undefined))
const explicitKrea = JSON.parse(
  buildDailyDreamCreationArt({
    ...artInput,
    spec: { ...artInput.spec, imageModel: { engine: 'krea2' } },
  }).payload,
)
assert.ok(creationArtWorkflowMatches(explicitKrea, { engine: 'krea2' }))
for (const route of ['edit', 'requeue', 'reenqueue']) {
  const source = readFileSync(
    'server/api/art/queue/[id]/' + route + '.post.ts',
    'utf8',
  )
  assert.ok(source.includes('isDreamCreationArtKey(original.requestKey)'))
  assert.ok(source.includes('original.dreamStudioCreation != null'))
}
assert.ok(
  creationAdapter.includes(
    'creationArtWorkflowMatches(payload, spec.imageModel)',
  ),
)

const explicitInput = {
  ...normalizeDailyDreamInput(creationArgs.input),
  sharedImageModel: { engine: 'comfy' as const, checkpointId: 17 },
}
assert.throws(() =>
  planDailyDreamCreation({ ...creationArgs, input: explicitInput }),
)
const modelPlan = planDailyDreamCreation({
  ...creationArgs,
  input: explicitInput,
  context: {
    ...creationArgs.context,
    outputs: creationArgs.context.outputs.map((output) => ({
      ...output,
      imageModel: { engine: 'comfy' as const, checkpointId: 17, ...namedModel },
    })),
  },
})
assert.notEqual(modelPlan.planKey, creation.planKey)
assert.equal(modelPlan.outputs[0]?.imageModel?.engine, 'comfy')

const sheetBytes = await sharp({
  create: { width: 32, height: 32, channels: 3, background: 'red' },
})
  .png()
  .toBuffer()
const sheetSource = {
  characterId: 11,
  artImageId: 22,
  compactPrompt: 'Red fox, green coat',
  base64: sheetBytes.toString('base64'),
  fileType: 'png',
  sourceImageHash: sheetHash('sha256').update(sheetBytes).digest('hex'),
}
const sheetInput = {
  scope: { userId: 7, isPublic: false, isMature: false },
  runKey: 'run-one',
  stepKey: 'sheet',
  ordinal: 1,
  source: sheetSource,
  model: {
    engine: 'comfy' as const,
    checkpointId: 41,
    ...dailyDreamNamedCheckpoint({ localPath: 'pony/reference.safetensors' })!,
  },
  profileDigest: 'a'.repeat(64),
}
const sheetJob = await buildDailyDreamCharacterSheetPayload(sheetInput)
const sheetPayload = JSON.parse(sheetJob.payload)
assert.equal(
  sheetPayload.workflow['1'].inputs.ckpt_name,
  'pony/reference.safetensors',
)
assert.equal(
  sheetPayload.workflow['4'].inputs.image,
  sheetPayload.images[0].name,
)
assert.equal(sheetPayload.workflow['6'].inputs.seed, sheetJob.receipt.tag.seed)
assert.equal(sheetPayload.provenance.requireCompletionProof, true)
assert.equal(
  sheetPayload.provenance.workflowHash,
  sheetJob.receipt.tag.workflowDigest,
)
assert.ok(sheetPayload.promptString.includes('front view'))
assert.deepEqual(
  (await buildDailyDreamCharacterSheetPayload(sheetInput)).receipt,
  sheetJob.receipt,
)
const sheetSide = await buildDailyDreamCharacterSheetPayload({
  ...sheetInput,
  ordinal: 2,
})
assert.notEqual(sheetSide.attemptFingerprint, sheetJob.attemptFingerprint)
assert.ok(JSON.parse(sheetSide.payload).promptString.includes('side profile'))
await assert.rejects(() =>
  buildDailyDreamCharacterSheetPayload({ ...sheetInput, ordinal: 21 }),
)
await assert.rejects(() =>
  buildDailyDreamCharacterSheetPayload({
    ...sheetInput,
    model: { engine: 'krea2' },
  }),
)
await assert.rejects(() =>
  buildDailyDreamCharacterSheetPayload({
    ...sheetInput,
    source: { ...sheetSource, sourceImageHash: 'b'.repeat(64) },
  }),
)
await assert.rejects(() =>
  buildDailyDreamCharacterSheetPayload({
    ...sheetInput,
    source: { ...sheetSource, fileType: 'jpeg' },
  }),
)
await assert.rejects(() =>
  buildDailyDreamCharacterSheetPayload({
    ...sheetInput,
    source: { ...sheetSource, base64: 'garbage' },
  }),
)
