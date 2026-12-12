// Contract test for the durable private TextJob contract (text-generation/t-016).
// Pure: no DATABASE_URL, no network. Run: npm run test:text-job-contract
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  TEXT_JOB_LEASE_MS,
  TextJobContractError,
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
  textJobClaimableWhere,
  textJobDefaultsFromEnv,
  textJobLeaseExpiry,
  textJobLeaseWhere,
  textJobRetryDelayMs,
} from '../../server/utils/textJobContract'

import { summarizeTextJobs } from '../../server/utils/textJobSummary'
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
    deadlineAt: new Date(now.getTime() + 10_000),
    now,
  }).status,
  'FAILED',
)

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
const view = publicTextJob({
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
} as Parameters<typeof publicTextJob>[0])
assert.equal('leaseToken' in view, false)
assert.equal('request' in view, false)
assert.deepEqual(view.result, done.result)
assert.equal(view.provenance, null)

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
const queueControl = readFileSync('server/utils/queueControl.ts', 'utf8')
assert.match(queueControl, /ART_QUEUE_CONTROL_ID = 1/)
assert.match(queueControl, /TEXT_LANE_CONTROL_ID = 2/)
assert.match(
  queueControl,
  /getQueueControl\(\): Promise<QueueControlState> \{\n  return readControl\(ART_QUEUE_CONTROL_ID\)/,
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

console.log('TextJob contract: all checks passed')
