// Contract test for the durable private TextJob contract (text-generation/t-016).
// Pure: no DATABASE_URL, no network. Run: npm run test:text-job-contract
import assert from 'node:assert/strict'
import {
  belongsToCompanionThread,
  companionProgressResult,
  readCompanionProgress,
  streamsCompanionText,
} from '../../server/utils/companionTextProgress'
import { CHAT_FRIEND_REPLY_PRIORITY, partnerActivity } from '../chatFriend'
import { CHAT_CALL_TURN_PRIORITY } from '../chatFriendCall'
import { ENCOUNTER_OPENER_PRIORITY } from '../chatFriendEncounter'
import { readFileSync } from 'node:fs'
import {
  TEXT_JOB_INTERACTIVE_PRIORITY,
  TEXT_JOB_LEASE_MS,
  TextJobContractError,
  adminTextJobRequest,
  buildOllamaTextJobRequest,
  decideTextJobCancel,
  decideTextJobFailure,
  isTextJobLeaseToken,
  newTextJobLeaseToken,
  parseOllamaTextJobResponse,
  parseStoredTextJobRequest,
  parseTextJobClaim,
  parseTextJobCompletion,
  parseTextJobEnqueue,
  publicTextJob,
  TEXT_JOB_ABANDONED_AFTER_MS,
  textJobAbandonedWhere,
  textJobClaimableWhere,
  textJobDefaultsFromEnv,
  textJobLeaseExpiry,
  textJobLeaseWhere,
  textJobRetryDelayMs,
} from '../../server/utils/textJobContract'
import {
  TEXT_MANAGER_SPLASH,
  checkpointMonogram,
  checkpointSize,
  textManagerView,
} from '../textManager'

import {
  TEXT_SCHEDULE_DUE_MAX_MINUTES,
  TEXT_SCHEDULE_MAX_SKIP_RECEIPTS,
  TextScheduleError,
  describeTextScheduleRecurrence,
  dueTextScheduleOccurrences,
  nextTextScheduleOccurrence,
  pacificInstant,
  parseTextScheduleInput,
  parseTextScheduleRecurrence,
  renderTextScheduleTemplate,
  textScheduleIdempotencyKey,
} from '../../server/utils/textScheduleRules'
import {
  TEXT_TODO_MAX_ITEMS,
  TEXT_TODO_TITLE_MAX,
  TextTodoError,
  assertTextTodoSource,
  normalizeTodoTitle,
  parseTextTodoOutput,
  parseTextTodoRequest,
  planTextTodos,
  textTodoDueDate,
  textTodoPayloadHash,
} from '../../server/utils/textTodoRules'
import { summarizeTextJobs } from '../../server/utils/textJobSummary'
import {
  parseTextWorkerGpuReport,
  verifiedTextModels,
} from '../../server/utils/textJobConsole'
import {
  __resetTextWorkerRegistry,
  listTextWorkers,
  recordTextWorkerPoll,
} from '../../server/utils/textWorkerRegistry'
import {
  TEXT_JOB_CONSOLE_MAX_TOKENS,
  TEXT_JOB_DUE_MAX_MINUTES,
  TEXT_JOB_DUE_MIN_MINUTES,
  TEXT_JOB_DUE_PRESETS,
  textJobDueAt,
  textJobWindow,
} from '../textJobDue'
import {
  buildComfyTextJobRequest,
  parseComfyTextJobHistory,
  parseComfyTextJobPromptId,
} from '../../server/utils/comfyTextJobAdapter'

const now = new Date('2026-12-11T20:00:00.000Z')
const defaults = textJobDefaultsFromEnv({})

function rejects(fn: () => unknown, pattern: RegExp, status = 400) {
  assert.throws(fn, (error: unknown) => {
    assert.ok(error instanceof TextJobContractError, String(error))
    assert.match(error.message, pattern)
    assert.equal(error.statusCode, status)
    return true
  })
}

// Local-only default, configurable, never a cloud provider.
assert.deepEqual(defaults, { provider: 'ollama', models: {} })
assert.deepEqual(
  textJobDefaultsFromEnv({
    TEXT_JOB_DEFAULT_PROVIDER: 'Comfy',
    TEXT_JOB_DEFAULT_COMFY_MODEL: 'qwen3-8b-q4_k_m.gguf',
    TEXT_JOB_DEFAULT_OLLAMA_MODEL: 'bad model; rm',
  }),
  { provider: 'comfy', models: { comfy: 'qwen3-8b-q4_k_m.gguf' } },
)
assert.equal(
  textJobDefaultsFromEnv({ TEXT_JOB_DEFAULT_PROVIDER: 'openai' }).provider,
  'ollama',
)

// Enqueue normalization reuses the shared Ollama-style messages.
const basic = parseTextJobEnqueue(
  { prompt: 'Name a robot.', system: 'Be brief.', model: 'qwen3:4b' },
  defaults,
  now,
)
assert.equal(basic.provider, 'ollama')
assert.equal(basic.model, 'qwen3:4b')
assert.deepEqual(basic.request.messages, [
  { role: 'system', content: 'Be brief.' },
  { role: 'user', content: 'Name a robot.' },
])
assert.equal(basic.request.maxTokens, 1024)
assert.equal(basic.request.temperature, null)
assert.equal(basic.request.format, 'text')
assert.equal(basic.priority, 0)
assert.equal(basic.maxAttempts, 3)
assert.equal(basic.deadlineAt, null)

const scheduled = parseTextJobEnqueue(
  {
    provider: 'comfy',
    model: 'qwen3-4b.gguf',
    messages: [{ role: 'user', content: 'Return {"ok":true}' }],
    format: 'json',
    priority: 40,
    maxAttempts: 5,
    maxTokens: 256,
    temperature: 0,
    notBefore: '2026-12-11T21:00:00.000Z',
    deadlineAt: '2026-12-12T00:00:00.000Z',
    idempotencyKey: 'brainstorm:42:title',
  },
  defaults,
  now,
)
assert.equal(scheduled.provider, 'comfy')
assert.equal(scheduled.request.format, 'json')
assert.equal(scheduled.request.temperature, 0)
assert.equal(scheduled.priority, 40)
assert.equal(scheduled.deadlineAt?.toISOString(), '2026-12-12T00:00:00.000Z')
assert.equal(scheduled.idempotencyKey, 'brainstorm:42:title')

// The stored request round-trips.
assert.deepEqual(
  parseStoredTextJobRequest(JSON.stringify(scheduled.request)),
  scheduled.request,
)
rejects(() => parseStoredTextJobRequest('{'), /not valid JSON/, 409)

// No implicit cloud cost and no malformed input.
rejects(
  () =>
    parseTextJobEnqueue({ provider: 'anthropic', prompt: 'x' }, defaults, now),
  /local providers only/,
)
rejects(
  () => parseTextJobEnqueue({ provider: 'OpenAI', prompt: 'x' }, defaults, now),
  /local providers only/,
)
rejects(
  () => parseTextJobEnqueue({ provider: 'vllm', prompt: 'x' }, defaults, now),
  /ollama or comfy/,
)
rejects(
  () => parseTextJobEnqueue({ prompt: 'x' }, defaults, now),
  /model is required/,
)
rejects(
  () => parseTextJobEnqueue({ model: 'a b', prompt: 'x' }, defaults, now),
  /unsupported characters/,
)
rejects(
  () => parseTextJobEnqueue({ model: 'm', prompt: '  ' }, defaults, now),
  /prompt or messages/,
)
rejects(
  () =>
    parseTextJobEnqueue(
      { model: 'm', messages: [{ role: 'tool', content: 'x' }] },
      defaults,
      now,
    ),
  /role/,
)
rejects(
  () =>
    parseTextJobEnqueue(
      { model: 'm', prompt: 'x', priority: 101 },
      defaults,
      now,
    ),
  /priority/,
)
rejects(
  () =>
    parseTextJobEnqueue(
      { model: 'm', prompt: 'x', maxTokens: 9000 },
      defaults,
      now,
    ),
  /maxTokens/,
)
rejects(
  () =>
    parseTextJobEnqueue(
      { model: 'm', prompt: 'x', temperature: 3 },
      defaults,
      now,
    ),
  /temperature/,
)
rejects(
  () =>
    parseTextJobEnqueue(
      { model: 'm', prompt: 'x', deadlineAt: '2026-12-11T19:00:00Z' },
      defaults,
      now,
    ),
  /future/,
)
rejects(
  () =>
    parseTextJobEnqueue(
      {
        model: 'm',
        prompt: 'x',
        notBefore: '2026-12-11T23:00:00Z',
        deadlineAt: '2026-12-11T22:00:00Z',
      },
      defaults,
      now,
    ),
  /earlier than deadlineAt/,
)
rejects(
  () =>
    parseTextJobEnqueue(
      { model: 'm', prompt: 'x', idempotencyKey: 'x' },
      defaults,
      now,
    ),
  /idempotencyKey/,
)
rejects(
  () =>
    parseTextJobEnqueue(
      { model: 'm', prompt: 'x'.repeat(200_001) },
      defaults,
      now,
    ),
  /exceeds/,
)

// Worker capability is explicit.
assert.deepEqual(
  parseTextJobClaim({ workerId: 'ferngrotto-1', providers: ['ollama'] }),
  { workerId: 'ferngrotto-1', providers: ['ollama'], models: null },
)
assert.deepEqual(
  parseTextJobClaim({
    workerId: 'w',
    providers: ['comfy', 'ollama'],
    models: ['qwen3:4b', 'qwen3:4b'],
  }).models,
  ['qwen3:4b'],
)
rejects(() => parseTextJobClaim({ workerId: 'w', providers: [] }), /capability/)
rejects(
  () => parseTextJobClaim({ workerId: 'w', providers: ['openai'] }),
  /capability/,
)
rejects(
  () => parseTextJobClaim({ workerId: 'w', providers: ['ollama', 'ollama'] }),
  /capability/,
)
rejects(() => parseTextJobClaim({ providers: ['ollama'] }), /worker id/)

// Claim eligibility: schedule, retry backoff, deadline, cancellation, leases.
const where = textJobClaimableWhere(
  { workerId: 'w', providers: ['ollama'], models: ['qwen3:4b'] },
  now,
)
assert.deepEqual(where.provider, { in: ['ollama'] })
assert.deepEqual(where.model, { in: ['qwen3:4b'] })
assert.equal(where.cancelRequestedAt, null)
assert.deepEqual(where.AND[3], {
  OR: [
    { status: 'PENDING' },
    { status: 'CLAIMED', leaseExpiresAt: { lt: now } },
  ],
})
assert.deepEqual(where.AND[2], {
  OR: [{ deadlineAt: null }, { deadlineAt: { gt: now } }],
})
assert.equal(
  'model' in
    textJobClaimableWhere(
      { workerId: 'w', providers: ['comfy'], models: null },
      now,
    ),
  false,
)
// A second copy of a relay polls with the same worker id while the first loads
// a model. Only a lease that went quiet may be ended by a poll.
assert.deepEqual(textJobAbandonedWhere('w', now), {
  status: 'CLAIMED',
  leaseOwner: 'w',
  leaseExpiresAt: { gte: now },
  heartbeatAt: { lt: new Date(now.getTime() - TEXT_JOB_ABANDONED_AFTER_MS) },
})
assert.deepEqual(textJobLeaseWhere(7, 'tok', now), {
  id: 7,
  status: 'CLAIMED',
  leaseToken: 'tok',
  leaseExpiresAt: { gt: now },
})
assert.equal(
  textJobLeaseExpiry(now).getTime() - now.getTime(),
  TEXT_JOB_LEASE_MS,
)
const token = newTextJobLeaseToken()
assert.ok(isTextJobLeaseToken(token))
assert.equal(isTextJobLeaseToken('not-a-token'), false)

// Retry policy.
assert.equal(textJobRetryDelayMs(1), 30_000)
assert.equal(textJobRetryDelayMs(2), 60_000)
assert.equal(textJobRetryDelayMs(10), 15 * 60_000)
const retry = decideTextJobFailure({
  attempts: 1,
  maxAttempts: 3,
  retryable: true,
  priority: 0,
  deadlineAt: null,
  now,
})
assert.equal(retry.status, 'PENDING')
assert.equal(retry.nextAttemptAt?.getTime(), now.getTime() + 30_000)
assert.equal(
  decideTextJobFailure({
    attempts: 3,
    maxAttempts: 3,
    retryable: true,
    priority: 0,
    deadlineAt: null,
    now,
  }).status,
  'FAILED',
)
assert.equal(
  decideTextJobFailure({
    attempts: 1,
    maxAttempts: 3,
    retryable: false,
    priority: 0,
    deadlineAt: null,
    now,
  }).status,
  'FAILED',
)
assert.equal(
  decideTextJobFailure({
    attempts: 1,
    maxAttempts: 3,
    retryable: true,
    priority: 0,
    deadlineAt: new Date(now.getTime() + 10_000),
    now,
  }).status,
  'FAILED',
)
// A waiting person's reply is tried again before the GPU goes to a picture.
const waiting = decideTextJobFailure({
  attempts: 1,
  maxAttempts: 3,
  retryable: true,
  priority: 90,
  deadlineAt: new Date(now.getTime() + 10_000),
  now,
})
assert.equal(waiting.status, 'PENDING')
assert.equal(waiting.nextAttemptAt?.getTime(), now.getTime())

// A worker may ask for chat only, and an older worker still gets everything.
const claimBody = { workerId: 'box-text-cpu', providers: ['ollama'] }
const chatOnly = parseTextJobClaim({ ...claimBody, minPriority: 80 })
assert.deepEqual(textJobClaimableWhere(chatOnly, now).priority, { gte: 80 })
assert.equal(
  'priority' in textJobClaimableWhere(parseTextJobClaim(claimBody), now),
  false,
)
assert.throws(() => parseTextJobClaim({ ...claimBody, minPriority: '80' }))
for (const priority of [
  CHAT_FRIEND_REPLY_PRIORITY,
  ENCOUNTER_OPENER_PRIORITY,
  CHAT_CALL_TURN_PRIORITY,
])
  assert.ok(priority >= TEXT_JOB_INTERACTIVE_PRIORITY)

// Cancellation.
assert.deepEqual(
  decideTextJobCancel({ status: 'PENDING', cancelRequestedAt: null }),
  {
    action: 'cancel-now',
  },
)
assert.deepEqual(
  decideTextJobCancel({ status: 'CLAIMED', cancelRequestedAt: null }),
  {
    action: 'request',
  },
)
assert.deepEqual(
  decideTextJobCancel({ status: 'CLAIMED', cancelRequestedAt: now }),
  {
    action: 'already-requested',
  },
)
assert.deepEqual(
  decideTextJobCancel({ status: 'DONE', cancelRequestedAt: null }),
  {
    action: 'terminal',
    status: 'DONE',
  },
)

// Completion must match the claimed job; JSON jobs must return JSON.
const claimed = {
  provider: 'ollama',
  model: 'qwen3:4b',
  attempts: 2,
  leaseOwner: 'ferngrotto-1',
  request: basic.request,
}
const done = parseTextJobCompletion(
  {
    result: {
      provider: 'ollama',
      model: 'qwen3:4b',
      text: 'Bolt.',
      finishReason: 'stop',
      usage: { promptTokens: 12, completionTokens: 3 },
      durationMs: 840,
      modelDigest: `sha256:${'a'.repeat(64)}`,
      engineVersion: '0.24.0',
    },
  },
  claimed,
  now,
)
assert.deepEqual(done.result, {
  text: 'Bolt.',
  finishReason: 'stop',
  usage: { promptTokens: 12, completionTokens: 3 },
  durationMs: 840,
})
assert.deepEqual(done.provenance, {
  workerId: 'ferngrotto-1',
  provider: 'ollama',
  model: 'qwen3:4b',
  modelDigest: `sha256:${'a'.repeat(64)}`,
  engineVersion: '0.24.0',
  attempt: 2,
  completedAt: now.toISOString(),
})
assert.equal(
  parseTextJobCompletion(
    {
      result: {
        provider: 'ollama',
        model: 'qwen3:4b',
        text: 'x',
        modelDigest: 'md5:1',
      },
    },
    claimed,
    now,
  ).provenance.modelDigest,
  null,
)
rejects(
  () =>
    parseTextJobCompletion(
      { result: { provider: 'ollama', model: 'llama3.2', text: 'x' } },
      claimed,
      now,
    ),
  /must match/,
  409,
)
rejects(
  () =>
    parseTextJobCompletion(
      {
        result: { provider: 'comfy', model: 'qwen3-4b.gguf', text: 'not json' },
      },
      {
        ...claimed,
        provider: 'comfy',
        model: 'qwen3-4b.gguf',
        request: scheduled.request,
      },
      now,
    ),
  /parseable JSON/,
)
rejects(() => parseTextJobCompletion({}, claimed, now), /result object/)
rejects(
  () =>
    parseTextJobCompletion(
      {
        result: {
          provider: 'ollama',
          model: 'qwen3:4b',
          text: 'x',
          usage: { promptTokens: -1 },
        },
      },
      claimed,
      now,
    ),
  /non-negative/,
)

// Public view never exposes the lease token and parses stored JSON.
const storedJob = {
  id: 1,
  createdAt: now,
  updatedAt: now,
  userId: 3,
  status: 'DONE',
  provider: 'ollama',
  model: 'qwen3:4b',
  priority: 0,
  deadlineAt: null,
  notBefore: null,
  attempts: 1,
  maxAttempts: 3,
  nextAttemptAt: null,
  leaseOwner: 'w',
  leaseExpiresAt: null,
  heartbeatAt: now,
  cancelRequestedAt: null,
  result: JSON.stringify(done.result),
  provenance: '{broken',
  error: null,
  finishedAt: now,
  ...({ leaseToken: token, request: '{}' } as object),
} as Parameters<typeof publicTextJob>[0]
const view = publicTextJob(storedJob)
assert.equal('leaseToken' in view, false)
assert.equal('request' in view, false)
assert.deepEqual(view.result, done.result)
assert.equal(view.provenance, null)

// Live companion progress is never a result and exists only on a current lease.
const progressJob = {
  ...storedJob,
  status: 'CLAIMED',
  idempotencyKey: 'chat-friend:21:46:1766020000',
  leaseExpiresAt: new Date(now.getTime() + 1000),
  result: null,
}
const progressResult = companionProgressResult(
  progressJob,
  '<think>private reasoning</think>Just a few words',
)
assert.equal(streamsCompanionText(progressJob), true)
assert.equal(streamsCompanionText({ ...progressJob, provider: 'comfy' }), false)
assert.equal(
  streamsCompanionText({ ...progressJob, idempotencyKey: 'batch:test' }),
  false,
)
assert.equal(companionProgressResult(progressJob, 'x'.repeat(8193)), null)
assert.equal(
  companionProgressResult(progressJob, '<think>incomplete'),
  '{"companionText":""}',
)
assert.equal(
  companionProgressResult(progressJob, 'first<thi'),
  '{"companionText":"first"}',
)
const streamingJob = { ...progressJob, result: progressResult }
assert.equal(readCompanionProgress(streamingJob, now), 'Just a few words')
assert.equal(
  readCompanionProgress({ ...streamingJob, leaseExpiresAt: now }, now),
  null,
)
assert.equal(
  readCompanionProgress({ ...streamingJob, status: 'PENDING' }, now),
  null,
)
assert.equal(
  readCompanionProgress({ ...streamingJob, cancelRequestedAt: now }, now),
  null,
)
assert.equal(
  readCompanionProgress({ ...streamingJob, deadlineAt: now }, now),
  null,
)
assert.equal(publicTextJob(streamingJob).result, null)
assert.equal(belongsToCompanionThread(streamingJob, 21, 3), true)
assert.equal(belongsToCompanionThread(streamingJob, 21, 4), false)
assert.equal(belongsToCompanionThread(streamingJob, 2, 3), false)
assert.equal(partnerActivity('READ', false), 'seen')
assert.equal(partnerActivity('READ', false, true), 'typing')
assert.equal(partnerActivity('DELIVERED', false, true), 'delivered')

// Ollama adapter reuses the shared payload/parse dialect.
const ollamaRequest = buildOllamaTextJobRequest({
  provider: 'ollama',
  model: 'qwen3:4b',
  request: { ...basic.request, format: 'json', temperature: 0.2 },
})
assert.equal(ollamaRequest.path, '/api/chat')
assert.deepEqual(ollamaRequest.body, {
  model: 'qwen3:4b',
  messages: basic.request.messages,
  stream: false,
  options: { temperature: 0.2, num_predict: 1024 },
  format: 'json',
})
rejects(
  () =>
    buildOllamaTextJobRequest({
      provider: 'comfy',
      model: 'm',
      request: basic.request,
    }),
  /Not an Ollama/,
  409,
)
const ollamaResult = parseOllamaTextJobResponse(
  { model: 'qwen3:4b' },
  {
    model: 'qwen3:4b',
    message: { role: 'assistant', content: '{"name":"Bolt"}' },
    done: true,
    done_reason: 'stop',
    prompt_eval_count: 20,
    eval_count: 6,
    total_duration: 1_250_000_000,
  },
)
assert.deepEqual(ollamaResult, {
  provider: 'ollama',
  model: 'qwen3:4b',
  text: '{"name":"Bolt"}',
  finishReason: 'stop',
  usage: { promptTokens: 20, completionTokens: 6 },
  durationMs: 1250,
})
// The adapter output is exactly what completion accepts.
parseTextJobCompletion({ result: ollamaResult }, claimed, now)
assert.equal(
  parseOllamaTextJobResponse(
    { model: 'llama3.2' },
    { model: 'llama3.2:latest', message: { content: 'x' } },
  ).model,
  'llama3.2',
)
rejects(
  () =>
    parseOllamaTextJobResponse(
      { model: 'qwen3:4b' },
      { model: 'qwen3:8b', message: { content: 'x' } },
    ),
  /different model/,
  409,
)
assert.throws(
  () => parseOllamaTextJobResponse({ model: 'm' }, {}),
  /no message content/,
)

// Schema and migration stay in step with the contract.
const schema = readFileSync('prisma/text-job.prisma', 'utf8')
const migration = readFileSync(
  'prisma/migrations/20261211230000_text_job_queue/migration.sql',
  'utf8',
)
for (const column of [
  'priority',
  'deadlineAt',
  'notBefore',
  'attempts',
  'maxAttempts',
  'nextAttemptAt',
  'leaseToken',
  'leaseOwner',
  'leaseExpiresAt',
  'heartbeatAt',
  'cancelRequestedAt',
  'result',
  'provenance',
  'idempotencyKey',
]) {
  assert.match(schema, new RegExp(`\\n  ${column}\\s`), `schema has ${column}`)
  assert.match(
    migration,
    new RegExp(`\`${column}\``),
    `migration has ${column}`,
  )
}
assert.match(migration, /UNIQUE INDEX `TextJob_leaseToken_key`/)
assert.match(migration, /UNIQUE INDEX `TextJob_userId_idempotencyKey_key`/)
assert.doesNotMatch(migration, /ALTER TABLE|DROP /)

// Routes keep their authorization gates.
const route = (path: string) =>
  readFileSync(`server/api/text-jobs/${path}`, 'utf8')
assert.match(route('index.post.ts'), /requireAdminApiUser/)
assert.match(route('index.get.ts'), /requireAdminApiUser/)
assert.match(route('worker.post.ts'), /!auth\.isAdmin && !auth\.isServerKey/)
assert.match(route('[id].get.ts'), /job\.userId !== auth\.user\.id/)
assert.match(route('[id]/cancel.post.ts'), /owner\.userId !== auth\.user\.id/)
assert.match(route('control.get.ts'), /!auth\.isAdmin && !auth\.isServerKey/)
assert.match(route('control.post.ts'), /!auth\.isAdmin && !auth\.isServerKey/)
assert.match(route('control.post.ts'), /setTextLanePaused/)
// A paused text lane hands out no claim (t-017).
assert.match(
  route('worker.post.ts'),
  /lane\.paused \? null : await claimTextJob/,
)
// The reaper still runs on summary and paused polls (t-021): a past-deadline
// job is FAILED while the lane is paused instead of lingering PENDING.
assert.match(
  route('worker.post.ts'),
  /if \(body\.operation === 'summary' \|\| lane\.paused\) \{\s+await reapTextJobs\(\)/,
)
// A worker's next claim or summary poll releases the lease it abandoned (relay
// restart) before the reaper runs, so recovery never waits out the 5-minute
// lease (t-021).
assert.match(
  route('worker.post.ts'),
  /const filter = parseTextJobClaim\(body\)\s+(?:\/\/.*\s+)*await releaseAbandonedTextJobs\(filter\.workerId\)/,
)
// Telemetry is independent of claim/summary recovery and must never release
// a live inference lease or materialize scheduled work.
const workerSource = route('worker.post.ts')
const telemetryStart = workerSource.indexOf(
  "if (body.operation === 'telemetry')",
)
const claimStart = workerSource.indexOf("if (body.operation === 'claim'")
assert.ok(telemetryStart >= 0 && claimStart > telemetryStart)
const telemetryBranch = workerSource.slice(telemetryStart, claimStart)
assert.match(telemetryBranch, /parseTextJobClaim\(body\)/)
assert.match(telemetryBranch, /recordTextWorkerPoll\(/)
assert.match(telemetryBranch, /return \{ success: true/)
assert.doesNotMatch(
  telemetryBranch,
  /releaseAbandonedTextJobs|reapTextJobs|claimTextJob|maybeMaterializeTextSchedules|heartbeatTextJob/,
)
const queueSource = readFileSync('server/utils/textJobQueue.ts', 'utf8')
assert.match(
  queueSource,
  /status: 'CLAIMED',\s+leaseOwner: workerId,\s+leaseExpiresAt: \{ gte: now \},/,
)
const queueControl = readFileSync('server/utils/queueControl.ts', 'utf8')
assert.match(queueControl, /ART_QUEUE_CONTROL_ID = 1/)
assert.match(queueControl, /TEXT_LANE_CONTROL_ID = 2/)
assert.match(
  queueControl,
  /getQueueControl\(\): Promise<QueueControlState> \{\s+return readControl\(ART_QUEUE_CONTROL_ID\)/,
)

// Scheduler summary (t-017): grouped, deadline-first, read-only shape.
const at = (minutes: number) => new Date(now.getTime() + minutes * 60_000)
const summary = summarizeTextJobs(
  [
    {
      provider: 'ollama',
      model: 'qwen3:8b',
      priority: 0,
      deadlineAt: null,
      createdAt: at(-30),
    },
    {
      provider: 'ollama',
      model: 'qwen3:4b',
      priority: 5,
      deadlineAt: at(90),
      createdAt: at(-5),
    },
    {
      provider: 'ollama',
      model: 'qwen3:4b',
      priority: 1,
      deadlineAt: at(20),
      createdAt: at(-10),
    },
    {
      provider: 'ollama',
      model: 'qwen3:8b',
      priority: 9,
      deadlineAt: null,
      createdAt: at(-40),
    },
    {
      provider: 'comfy',
      model: 'qwen3-4b.gguf',
      priority: 0,
      deadlineAt: null,
      createdAt: at(-1),
    },
  ],
  false,
)
assert.equal(summary.total, 5)
assert.equal(summary.paused, false)
assert.equal(summary.truncated, false)
assert.deepEqual(
  summary.groups.map((g) => `${g.provider}/${g.model}`),
  ['ollama/qwen3:4b', 'ollama/qwen3:8b', 'comfy/qwen3-4b.gguf'],
)
assert.deepEqual(summary.groups[0], {
  provider: 'ollama',
  model: 'qwen3:4b',
  pending: 2,
  maxPriority: 5,
  earliestDeadlineAt: at(20).toISOString(),
  oldestCreatedAt: at(-10).toISOString(),
})
assert.equal(summary.groups[1]!.pending, 2)
assert.equal(summary.groups[1]!.maxPriority, 9)
assert.equal(summary.groups[1]!.earliestDeadlineAt, null)
assert.equal(summary.groups[1]!.oldestCreatedAt, at(-40).toISOString())
const pausedSummary = summarizeTextJobs([], true, true)
assert.deepEqual(pausedSummary, {
  paused: true,
  total: 0,
  truncated: true,
  groups: [],
})

// Combined GPU queue view: text stacked over art, each collapsible (text
// collapsed by default, choice remembered), both browsers stay mounted and
// art polling stays live. Silas, 2026-12-17.
{
  const manager = readFileSync('components/art/art-manager.vue', 'utf8')
  assert.match(manager, /data-testid="combined-queue-view"/)
  assert.doesNotMatch(manager, /queueLane|QUEUE_LANES|queue-lane-tabs/)
  assert.ok(
    manager.indexOf('data-testid="text-queue-panel"') <
      manager.indexOf('data-testid="art-queue-panel"'),
    'text queue panel sits above the art queue panel',
  )
  assert.match(manager, /v-show="queuePanels\.text"/)
  assert.match(manager, /v-show="queuePanels\.art"/)
  const artStore = readFileSync('stores/artJobStore.ts', 'utf8')
  assert.match(
    artStore,
    /DEFAULT_QUEUE_PANELS: QueuePanelState = \{ art: true, text: false \}/,
  )
  assert.match(artStore, /localStorage\.setItem\(\s*QUEUE_PANELS_STORAGE_KEY/)
  const textStore = readFileSync('stores/textJobStore.ts', 'utf8')
  assert.doesNotMatch(
    textStore.slice(textStore.indexOf('TEXT_JOB_STATUS_FILTERS')),
    /^\s*'CLAIMED',$/m,
  )
  assert.match(textStore, /status=CLAIMED/)
}

// Admin text lane (t-018): due targets 2 minutes to 5 days.
assert.equal(TEXT_JOB_DUE_MIN_MINUTES, 2)
assert.equal(TEXT_JOB_DUE_MAX_MINUTES, 5 * 24 * 60)
assert.ok(
  TEXT_JOB_DUE_PRESETS.every(
    (p) =>
      p.minutes >= TEXT_JOB_DUE_MIN_MINUTES &&
      p.minutes <= TEXT_JOB_DUE_MAX_MINUTES,
  ),
)
assert.equal(TEXT_JOB_DUE_PRESETS[0]!.minutes, 2)
assert.equal(TEXT_JOB_DUE_PRESETS.at(-1)!.minutes, TEXT_JOB_DUE_MAX_MINUTES)
assert.equal(textJobDueAt(2, now).getTime(), now.getTime() + 120_000)
for (const bad of [1.99, 7201, Number.NaN, '60', null]) {
  assert.throws(() => textJobDueAt(bad, now), /between 2 minutes and 5 days/)
}
// The live Ollama executor refuses maxTokens >= 4096.
assert.ok(TEXT_JOB_CONSOLE_MAX_TOKENS < 4096)

// Model choices only from active, private, verified LANGUAGE_MODEL Resources.
const digest = 'a'.repeat(64)
const ollamaManifest = {
  kind: 'ollama',
  tag: 'qwen3:4b',
  digest,
  sizeBytes: 2_497_280_256,
  licenseId: 'apache-2.0',
  quantization: 'Q4_K_M',
}
const ggufManifest = {
  kind: 'gguf',
  repo: 'Qwen/Qwen3-4B-GGUF',
  revision: 'b'.repeat(40),
  filename: 'Qwen3-4B-Q4_K_M.gguf',
  digest: 'c'.repeat(64),
  sizeBytes: 2_497_280_256,
  licenseId: 'apache-2.0',
  quantization: 'Q4_K_M',
}
const resource = (id: number, manifest: unknown, extra = {}) => ({
  id,
  name: `language-model:x${id}`,
  resourceType: 'LANGUAGE_MODEL',
  description: JSON.stringify(manifest),
  isActive: true,
  isPublic: false,
  ...extra,
})
const models = verifiedTextModels([
  resource(1, ggufManifest),
  resource(2, ollamaManifest),
  resource(3, ollamaManifest, { isActive: false }),
  resource(4, ollamaManifest, { isPublic: true }),
  resource(5, ollamaManifest, { resourceType: 'CHECKPOINT' }),
  resource(6, { ...ollamaManifest, tag: 'qwen3:latest' }),
  { ...resource(7, ollamaManifest), description: 'not json' },
  { ...resource(8, ollamaManifest), name: 'other:x8' },
])
assert.deepEqual(
  models.map((m) => [m.resourceId, m.provider, m.model, m.served]),
  [
    [2, 'ollama', 'qwen3:4b', true],
    [1, 'comfy', `${'c'.repeat(64)}.gguf`, false],
  ],
)

// GPU status reports from the scheduler's summary poll.
assert.deepEqual(
  parseTextWorkerGpuReport({
    state: 'text',
    reason: 'art idle',
    batchModel: 'qwen3:4b',
  }),
  { state: 'text', reason: 'art idle', batchModel: 'qwen3:4b' },
)
assert.deepEqual(
  parseTextWorkerGpuReport({
    state: 'hold',
    reason: 'bad\nline',
    batchModel: 7,
  }),
  { state: 'hold', reason: null, batchModel: null },
)
for (const bad of [null, [], 'text', { state: 'busy' }]) {
  assert.equal(parseTextWorkerGpuReport(bad), null)
}
__resetTextWorkerRegistry()
recordTextWorkerPoll(
  {
    workerId: 'ferngrotto-text',
    providers: ['ollama'],
    models: ['qwen3:4b'],
    gpu: { state: 'art', reason: null, batchModel: null },
  },
  now,
)
recordTextWorkerPoll(
  { workerId: 'old-box', providers: ['ollama'], models: [], gpu: null },
  new Date(now.getTime() - 10 * 60_000),
)
const workers = listTextWorkers(new Date(now.getTime() + 30_000))
assert.deepEqual(
  workers.map((w) => [w.workerId, w.live]),
  [
    ['ferngrotto-text', true],
    ['old-box', false],
  ],
)
__resetTextWorkerRegistry()

// Console routes keep their authorization gates and record worker polls.
assert.match(route('models.get.ts'), /requireAdminApiUser/)
assert.match(route('status.get.ts'), /requireAdminApiUser/)
assert.match(route('worker.post.ts'), /recordTextWorkerPoll\(/)
assert.match(route('worker.post.ts'), /parseTextWorkerGpuReport\(body\.gpu\)/)

// Candidate Comfy workflow uses the pinned node-suite API, not a job graph.
const comfyJob = {
  provider: 'comfy',
  model: 'qwen3-4b.gguf',
  request: {
    ...scheduled.request,
    messages: basic.request.messages,
  },
}
const installed = [comfyJob.model]
const comfy = buildComfyTextJobRequest(comfyJob, installed)
const {
  '1': start,
  '2': historyNode,
  '3': generate,
  '5': result,
} = comfy.body.prompt
assert.ok(
  start && historyNode && generate && result,
  'expected Comfy workflow nodes',
)
assert.equal(comfy.path, '/prompt')
assert.equal(start.inputs.host, '127.0.0.1')
assert.equal(start.inputs.port, 8191)
assert.equal(generate.inputs.temperature, 0)
assert.equal(generate.inputs.release_after_generation, true)
assert.deepEqual(generate.inputs.structured_output, ['4', 0])
assert.deepEqual(JSON.parse(String(historyNode.inputs.messages_json)), {
  schema_version: 1,
  messages: basic.request.messages.slice(0, -1),
})
assert.equal(generate.inputs.prompt, 'Name a robot.')
assert.equal(result.inputs.plaintext, false)
assert.equal(
  '4' in
    buildComfyTextJobRequest(
      { ...comfyJob, request: { ...comfyJob.request, format: 'text' } },
      installed,
    ).body.prompt,
  false,
)
rejects(() => buildComfyTextJobRequest(comfyJob, []), /verified local/, 409)
rejects(
  () =>
    buildComfyTextJobRequest({ ...comfyJob, model: '../bad.gguf' }, [
      '../bad.gguf',
    ]),
  /verified local/,
  409,
)
rejects(
  () =>
    buildComfyTextJobRequest(
      { ...comfyJob, request: { ...comfyJob.request, maxTokens: 4096 } },
      installed,
    ),
  /budget/,
  409,
)
const promptId = '01234567-89ab-4cde-8f01-23456789abcd'
assert.equal(parseComfyTextJobPromptId({ prompt_id: promptId }), promptId)
rejects(
  () => parseComfyTextJobPromptId({ prompt_id: '../bad' }),
  /invalid prompt ID/,
  409,
)
const history = {
  [promptId]: {
    status: { completed: true, status_str: 'success' },
    outputs: { '5': { text: ['{"name":"Bolt"}'] } },
  },
}
const comfyResult = parseComfyTextJobHistory(comfyJob, promptId, history)
assert.equal(comfyResult.text, '{"name":"Bolt"}')
parseTextJobCompletion(
  { result: comfyResult },
  { ...claimed, ...comfyJob },
  now,
)
rejects(
  () => parseComfyTextJobHistory(comfyJob, promptId, {}),
  /successful terminal/,
  409,
)
rejects(
  () =>
    parseComfyTextJobHistory(comfyJob, promptId, {
      [promptId]: { ...history[promptId], outputs: { '5': { text: ['no'] } } },
    }),
  /invalid JSON/,
  409,
)

// ---------------------------------------------- t-019 scheduled duties
{
  const pt = (iso: string) => new Date(iso)
  const daily8 = parseTextScheduleRecurrence({ kind: 'daily', time: '08:00' })
  assert.deepEqual(daily8, { kind: 'daily', time: '08:00' })
  assert.deepEqual(
    parseTextScheduleRecurrence({
      kind: 'weekly',
      time: '07:30',
      days: [5, 1, 3],
    }),
    { kind: 'weekly', time: '07:30', days: [1, 3, 5] },
  )
  for (const bad of [
    null,
    { kind: 'hourly', time: '08:00' },
    { kind: 'daily', time: '8:00' },
    { kind: 'daily', time: '24:00' },
    { kind: 'weekly', time: '08:00', days: [] },
    { kind: 'weekly', time: '08:00', days: [7] },
    { kind: 'weekly', time: '08:00', days: [1, 1] },
  ]) {
    assert.throws(() => parseTextScheduleRecurrence(bad), TextScheduleError)
  }

  // Pacific wall clock in both offsets.
  assert.equal(
    pacificInstant(2026, 12, 12, 8, 0).toISOString(),
    '2026-12-12T16:00:00.000Z',
  )
  assert.equal(
    pacificInstant(2026, 7, 1, 8, 0).toISOString(),
    '2026-07-01T15:00:00.000Z',
  )
  // Spring-forward gap (02:30 does not exist) runs an hour later, 03:30 PDT.
  assert.equal(
    pacificInstant(2027, 3, 14, 2, 30).toISOString(),
    '2027-03-14T10:30:00.000Z',
  )
  // Fall-back overlap (01:30 happens twice) runs at the first, PDT, one.
  assert.equal(
    pacificInstant(2026, 11, 1, 1, 30).toISOString(),
    '2026-11-01T08:30:00.000Z',
  )
  const overlap = parseTextScheduleRecurrence({ kind: 'daily', time: '01:30' })
  const first = nextTextScheduleOccurrence(overlap, pt('2026-11-01T07:00:00Z'))
  assert.equal(first.toISOString(), '2026-11-01T08:30:00.000Z')
  // ...and only once: the next occurrence is the following day (PST).
  assert.equal(
    nextTextScheduleOccurrence(overlap, first).toISOString(),
    '2026-11-02T09:30:00.000Z',
  )
  // Daily 08:00 keeps its Pacific wall time across the DST change.
  assert.equal(
    nextTextScheduleOccurrence(
      daily8,
      pt('2027-03-13T16:00:00Z'),
    ).toISOString(),
    '2027-03-14T15:00:00.000Z',
  )

  // Weekly Mon/Wed/Fri from a Saturday lands on Monday.
  const mwf = parseTextScheduleRecurrence({
    kind: 'weekly',
    time: '09:15',
    days: [1, 3, 5],
  })
  assert.equal(
    nextTextScheduleOccurrence(mwf, pt('2026-12-12T20:00:00Z')).toISOString(),
    '2026-12-14T17:15:00.000Z',
  )

  // Due: on time runs, next advances.
  const onTime = dueTextScheduleOccurrences({
    recurrence: daily8,
    nextRunAt: pt('2026-12-12T16:00:00Z'),
    policy: 'skip',
    dueMinutes: 60,
    now: pt('2026-12-12T16:03:00Z'),
  })
  assert.equal(onTime.run?.toISOString(), '2026-12-12T16:00:00.000Z')
  assert.deepEqual(onTime.skipped, [])
  assert.equal(onTime.next.toISOString(), '2026-12-13T16:00:00.000Z')

  // skip: noticed past the grace window, nothing runs.
  const lateSkip = dueTextScheduleOccurrences({
    recurrence: daily8,
    nextRunAt: pt('2026-12-12T16:00:00Z'),
    policy: 'skip',
    dueMinutes: 60,
    now: pt('2026-12-12T16:30:00Z'),
  })
  assert.equal(lateSkip.run, null)
  assert.equal(lateSkip.skipped.length, 1)

  // latest: one catch-up for the newest occurrence, older ones skipped.
  const catchUp = dueTextScheduleOccurrences({
    recurrence: daily8,
    nextRunAt: pt('2026-12-01T16:00:00Z'),
    policy: 'latest',
    dueMinutes: 120,
    now: pt('2026-12-12T16:30:00Z'),
  })
  assert.equal(catchUp.run?.toISOString(), '2026-12-12T16:00:00.000Z')
  assert.equal(catchUp.skipped.length, 11)
  assert.equal(catchUp.skippedOverflow, 0)
  assert.equal(catchUp.next.toISOString(), '2026-12-13T16:00:00.000Z')

  // latest never runs past its target deadline.
  const expired = dueTextScheduleOccurrences({
    recurrence: daily8,
    nextRunAt: pt('2026-12-12T16:00:00Z'),
    policy: 'latest',
    dueMinutes: 15,
    now: pt('2026-12-12T16:30:00Z'),
  })
  assert.equal(expired.run, null)

  // Long outages keep receipts bounded and count the rest.
  const outage = dueTextScheduleOccurrences({
    recurrence: daily8,
    nextRunAt: pt('2026-10-01T15:00:00Z'),
    policy: 'skip',
    dueMinutes: 60,
    now: pt('2026-12-12T20:00:00Z'),
  })
  assert.equal(outage.run, null)
  assert.equal(outage.skipped.length, TEXT_SCHEDULE_MAX_SKIP_RECEIPTS)
  assert.equal(outage.skipped.length + outage.skippedOverflow, 73)

  // Templates and idempotency.
  assert.equal(
    renderTextScheduleTemplate(
      '{{weekday}} {{ date }} {{time}} {{other}}',
      pt('2026-12-12T16:00:00Z'),
    ),
    'Saturday 2026-12-12 08:00 {{other}}',
  )
  assert.equal(
    textScheduleIdempotencyKey(7, pt('2026-12-12T16:00:00Z')),
    `schedule:7:${Date.parse('2026-12-12T16:00:00Z') / 60_000}`,
  )
  // The key is a valid TextJob idempotency key.
  parseTextJobEnqueue(
    {
      provider: 'ollama',
      model: 'qwen3:4b',
      prompt: 'hi',
      deadlineAt: new Date(now.getTime() + 30 * 60_000).toISOString(),
      idempotencyKey: textScheduleIdempotencyKey(7, pt('2026-12-12T16:00:00Z')),
    },
    defaults,
    now,
  )

  // Input: local providers only, explicit deadline, bounded template.
  const input = parseTextScheduleInput({
    name: ' Morning digest ',
    recurrence: { kind: 'daily', time: '08:00' },
    dueMinutes: 60,
    model: 'qwen3:4b',
    template: { prompt: 'Summarize {{date}}' },
  })
  assert.equal(input.name, 'Morning digest')
  assert.equal(input.enabled, true)
  assert.equal(input.missedPolicy, 'skip')
  assert.equal(input.provider, 'ollama')
  assert.equal(input.template.maxTokens, 512)
  const base = {
    name: 'x',
    recurrence: { kind: 'daily', time: '08:00' },
    dueMinutes: 60,
    model: 'qwen3:4b',
    template: { prompt: 'p' },
  }
  for (const bad of [
    { ...base, provider: 'openai' },
    { ...base, dueMinutes: undefined },
    { ...base, dueMinutes: 1 },
    { ...base, dueMinutes: TEXT_SCHEDULE_DUE_MAX_MINUTES + 1 },
    { ...base, missedPolicy: 'burst' },
    { ...base, model: '../etc' },
    { ...base, template: { prompt: '' } },
    { ...base, template: { prompt: 'p', maxTokens: 4096 } },
    { ...base, name: '' },
  ]) {
    assert.throws(
      () => parseTextScheduleInput(bad),
      TextScheduleError,
      JSON.stringify(bad),
    )
  }
  assert.equal(TEXT_SCHEDULE_DUE_MAX_MINUTES, TEXT_JOB_DUE_MAX_MINUTES)
  assert.equal(
    describeTextScheduleRecurrence(mwf),
    'Mon, Wed, Fri at 09:15 Pacific',
  )

  // Schema, migration and routes stay in step.
  const schema = readFileSync('prisma/text-job.prisma', 'utf8')
  const migration = readFileSync(
    'prisma/migrations/20261212130000_text_schedules/migration.sql',
    'utf8',
  )
  assert.match(schema, /model TextSchedule \{/)
  assert.match(schema, /model TextScheduleRun \{/)
  assert.match(schema, /@@unique\(\[scheduleId, occurrenceAt\]\)/)
  assert.match(migration, /CREATE TABLE `TextSchedule`/)
  assert.match(
    migration,
    /UNIQUE INDEX `TextScheduleRun_scheduleId_occurrenceAt_key`/,
  )
  for (const file of ['index.get.ts', 'index.post.ts', '[id].patch.ts']) {
    const route = readFileSync(`server/api/text-schedules/${file}`, 'utf8')
    assert.match(route, /await requireAdminApiUser\(event\)/, file)
  }
  const runner = readFileSync('server/utils/textScheduleRunner.ts', 'utf8')
  assert.match(
    runner,
    /nextRunAt: schedule\.nextRunAt \}/,
    'cursor advance is compare-and-set',
  )
  assert.match(
    runner,
    /parseTextJobEnqueue\(/,
    'schedules enqueue through the TextJob contract',
  )
  assert.match(runner, /SKIPPED_BACKLOG/)
  console.log('TextJob contract: scheduled duties (t-019) checks passed')
}

// ---------------------------------------------- t-020 validated Todo handler
{
  const rejectsTodo = (fn: () => unknown, pattern: RegExp, status: number) =>
    assert.throws(fn, (error: unknown) => {
      assert.ok(error instanceof TextTodoError, String(error))
      assert.match(error.message, pattern)
      assert.equal(error.statusCode, status)
      return true
    })

  const out = parseTextTodoOutput(
    JSON.stringify({
      todos: [
        {
          title: '  Water the ferns ',
          priority: 'HIGH',
          dueDate: '2026-12-15',
        },
        { title: 'Sort the art queue', description: 'Oldest first.' },
      ],
    }),
  )
  assert.deepEqual(out, [
    {
      title: 'Water the ferns',
      description: null,
      priority: 'HIGH',
      dueDate: '2026-12-15',
    },
    {
      title: 'Sort the art queue',
      description: 'Oldest first.',
      priority: 'NORMAL',
      dueDate: null,
    },
  ])
  // Strict schema: wrong shape, extra keys, bad values are rejected whole.
  rejectsTodo(() => parseTextTodoOutput('not json'), /not valid JSON/, 422)
  rejectsTodo(() => parseTextTodoOutput('[]'), /object/, 422)
  rejectsTodo(
    () => parseTextTodoOutput('{"todos":[],"x":1}'),
    /exactly one key/,
    422,
  )
  rejectsTodo(() => parseTextTodoOutput('{"todos":[]}'), /1-10/, 422)
  rejectsTodo(
    () =>
      parseTextTodoOutput(
        JSON.stringify({
          todos: Array.from({ length: TEXT_TODO_MAX_ITEMS + 1 }, () => ({
            title: 't',
          })),
        }),
      ),
    /1-10/,
    422,
  )
  for (const item of [
    { title: 'x', url: 'https://example.com' },
    { title: 'x', tool: 'shell' },
    { title: 'x', projectId: 9 },
    { title: '' },
    { title: 7 },
    { title: 'x\u0007' },
    { title: 'x'.repeat(TEXT_TODO_TITLE_MAX + 1) },
    { title: 'x', priority: 'URGENT' },
    { title: 'x', dueDate: '2026-02-30' },
    { title: 'x', dueDate: 'tomorrow' },
  ]) {
    rejectsTodo(
      () => parseTextTodoOutput(JSON.stringify({ todos: [item] })),
      /todos\[0\]/,
      422,
    )
  }
  rejectsTodo(() => parseTextTodoOutput(null), /no text/, 409)

  // Duplicates: against open project Todos and within the batch.
  assert.equal(normalizeTodoTitle('  Water — the FERNS! '), 'water the ferns')
  const plan = planTextTodos(
    [
      {
        title: 'Water the ferns',
        description: null,
        priority: 'NORMAL',
        dueDate: null,
      },
      {
        title: 'New idea',
        description: null,
        priority: 'NORMAL',
        dueDate: null,
      },
      {
        title: 'new  IDEA.',
        description: null,
        priority: 'LOW',
        dueDate: null,
      },
    ],
    ['water the ferns!'],
  )
  assert.deepEqual(
    plan.map((p) => p.duplicate),
    ['existing', null, 'batch'],
  )
  assert.equal(
    textTodoPayloadHash(out),
    textTodoPayloadHash(structuredClone(out)),
  )
  assert.notEqual(textTodoPayloadHash(out), textTodoPayloadHash(out.slice(1)))
  assert.equal(
    textTodoDueDate('2026-12-15')?.toISOString(),
    '2026-12-15T12:00:00.000Z',
  )
  assert.equal(textTodoDueDate(null), null)

  // Request: explicit destination; preview by default; nothing else.
  assert.deepEqual(parseTextTodoRequest({ projectId: 4 }), {
    projectId: 4,
    mode: 'preview',
  })
  assert.deepEqual(parseTextTodoRequest({ projectId: 4, mode: 'create' }), {
    projectId: 4,
    mode: 'create',
  })
  rejectsTodo(() => parseTextTodoRequest({}), /explicit destination/, 400)
  rejectsTodo(
    () => parseTextTodoRequest({ projectId: '4' }),
    /explicit destination/,
    400,
  )
  rejectsTodo(
    () => parseTextTodoRequest({ projectId: 4, mode: 'auto' }),
    /preview or create/,
    400,
  )
  rejectsTodo(
    () => parseTextTodoRequest({ projectId: 4, userId: 1 }),
    /Unknown field/,
    400,
  )
  rejectsTodo(
    () => assertTextTodoSource({ status: 'PENDING' }, 'json'),
    /DONE/,
    409,
  )
  rejectsTodo(
    () => assertTextTodoSource({ status: 'DONE' }, 'text'),
    /JSON-output/,
    409,
  )
  assertTextTodoSource({ status: 'DONE' }, 'json')

  // Automatic creation is explicit configuration on a JSON schedule only.
  const sched = {
    name: 'Todo digest',
    recurrence: { kind: 'daily', time: '08:00' },
    dueMinutes: 60,
    model: 'qwen3:4b',
    template: { prompt: 'p', format: 'json' },
  }
  assert.equal(parseTextScheduleInput(sched).todoAutoCreate, false)
  assert.equal(parseTextScheduleInput(sched).todoProjectId, null)
  const auto = parseTextScheduleInput({
    ...sched,
    todoProjectId: 3,
    todoAutoCreate: true,
  })
  assert.equal(auto.todoAutoCreate, true)
  assert.throws(
    () => parseTextScheduleInput({ ...sched, todoAutoCreate: true }),
    /destination Project and JSON/,
  )
  assert.throws(
    () =>
      parseTextScheduleInput({
        ...sched,
        template: { prompt: 'p' },
        todoProjectId: 3,
        todoAutoCreate: true,
      }),
    /destination Project and JSON/,
  )
  assert.throws(
    () => parseTextScheduleInput({ ...sched, todoProjectId: 0 }),
    TextScheduleError,
  )

  // Wiring: canonical permission, receipt, admin route, auto path.
  const access = readFileSync('server/utils/todoProjectAccess.ts', 'utf8')
  assert.match(access, /!userIsAdmin\(user\) && project\.userId !== user\.id/)
  const todoPost = readFileSync('server/api/todos/index.post.ts', 'utf8')
  assert.match(
    todoPost,
    /await assertCanAddProjectTodos\(auth\.user, projectId\)/,
  )
  const handler = readFileSync('server/utils/textTodoHandler.ts', 'utf8')
  assert.match(handler, /await assertCanAddProjectTodos\(actor, projectId\)/)
  assert.match(handler, /if \(mode === 'preview'\) \{\s+return/)
  assert.match(handler, /tx\.textTodoReceipt\.create\(/)
  assert.match(handler, /category: 'AGENT'/)
  assert.match(handler, /userId: actor\.id/)
  assert.doesNotMatch(handler, /fetch\(|\$fetch|process\.env|child_process/)
  const route = readFileSync('server/api/text-jobs/[id]/todos.post.ts', 'utf8')
  assert.match(route, /await requireAdminApiUser\(event\)/)
  assert.match(route, /origin: 'MANUAL'/)
  for (const file of ['index.post.ts', '[id].patch.ts']) {
    const r = readFileSync(`server/api/text-schedules/${file}`, 'utf8')
    assert.match(
      r,
      /assertCanAddProjectTodos\(auth\.user, input\.todoProjectId\)/,
      file,
    )
  }
  const runner = readFileSync('server/utils/textScheduleRunner.ts', 'utf8')
  assert.match(runner, /reconcileScheduledTextTodos\(now\)/)
  const schema = readFileSync('prisma/text-job.prisma', 'utf8')
  assert.match(schema, /model TextTodoReceipt \{[\s\S]*jobId\s+Int\s+@unique/)
  const migration = readFileSync(
    'prisma/migrations/20261212150000_text_todo_handler/migration.sql',
    'utf8',
  )
  assert.match(migration, /UNIQUE INDEX `TextTodoReceipt_jobId_key`/)
  assert.match(
    migration,
    /ADD COLUMN `todoAutoCreate` BOOLEAN NOT NULL DEFAULT false/,
  )
  console.log('TextJob contract: validated Todo handler (t-020) checks passed')
}

// Admin Text Manager (t-022): request summary, start windows, page + tab.
{
  const stored = JSON.stringify({
    messages: [
      { role: 'system', content: 'Be brief.' },
      { role: 'user', content: 'Name three moons.' },
    ],
    maxTokens: 256,
    temperature: 0.4,
    format: 'text',
  })
  assert.deepEqual(adminTextJobRequest(stored), {
    system: 'Be brief.',
    prompt: 'Name three moons.',
    format: 'text',
    maxTokens: 256,
    temperature: 0.4,
  })
  assert.equal(adminTextJobRequest('{broken'), null)
  assert.equal(adminTextJobRequest(null), null)
  const listRoute = readFileSync('server/api/text-jobs/index.get.ts', 'utf8')
  assert.match(listRoute, /requireAdminApiUser/)
  assert.match(listRoute, /request: adminTextJobRequest\(job\.request\)/)
  assert.doesNotMatch(
    readFileSync('server/api/text-jobs/[id].get.ts', 'utf8'),
    /adminTextJobRequest/,
    'the owner-facing job route keeps the request private',
  )

  const at = new Date('2026-12-12T20:00:00Z')
  const now = textJobWindow(0, 60, at)
  assert.equal(now.notBefore, null)
  assert.equal(now.deadlineAt.toISOString(), '2026-12-12T21:00:00.000Z')
  const later = textJobWindow(30, 60, at)
  assert.equal(later.notBefore?.toISOString(), '2026-12-12T20:30:00.000Z')
  assert.equal(later.deadlineAt.toISOString(), '2026-12-12T21:30:00.000Z')
  assert.throws(() => textJobWindow(-1, 60, at), /Start/)
  assert.throws(() => textJobWindow(8 * 24 * 60, 60, at), /Start/)
  assert.throws(() => textJobWindow(0, 1, at), /Due target/)

  assert.equal(textManagerView('queue'), 'queue')
  assert.equal(textManagerView('duties'), 'duties')
  assert.equal(textManagerView('nope'), 'compose')
  assert.equal(checkpointMonogram('qwen3:8b'), '8B')
  assert.equal(checkpointMonogram('Qwen/Qwen3-4B-GGUF/x.gguf'), '4B')
  assert.equal(checkpointSize(2.5 * 1024 ** 3), '2.5 GB')
  assert.match(TEXT_MANAGER_SPLASH, /^\/images\/admin\/text-manager\//)

  const page = readFileSync('pages/admin/text-manager.vue', 'utf8')
  assert.match(page, /userStore\.isAdmin/)
  assert.match(page, /<header-page-bar compact>/)
  for (const part of [
    '<text-manager-splash',
    '<text-manager-checkpoints',
    '<text-manager-composer',
    '<text-manager-latest',
    '<textjob-schedules open',
  ]) {
    assert.ok(page.includes(part), `Text Manager renders ${part}`)
  }
  assert.match(page, /<textjob-queue-browser[\s\S]*?managed/)
  const tab = readFileSync('content/channels/admin/text-manager.md', 'utf8')
  assert.match(tab, /\nchannelKey: admin\n/)
  assert.match(tab, /\nroute: \/admin\/text-manager\n/)
  assert.match(tab, /\nrequiredRole: ADMIN\n/)
  assert.match(tab, /\ntitleArt: \/title-art\/admin-text-manager\.webp\n/)

  const browser = readFileSync(
    'components/art/textjob-queue-browser.vue',
    'utf8',
  )
  assert.match(browser, /<details\s+v-if="!managed"/)
  assert.match(browser, /<textjob-schedules v-if="!managed" \/>/)
  assert.match(browser, /textJobStore\.reuseJob\(job\)/)
  const checkpoints = readFileSync(
    'components/text-manager/text-manager-checkpoints.vue',
    'utf8',
  )
  assert.match(checkpoints, /:disabled="!model\.served"/)
  const store = readFileSync('stores/textJobStore.ts', 'utf8')
  assert.match(store, /if \(!model\?\.served\) \{/)
  assert.match(store, /notBefore: window\.notBefore\.toISOString\(\)/)
  console.log('TextJob contract: Admin Text Manager (t-022) checks passed')
}

console.log('TextJob contract: all checks passed')
