// /server/utils/textJobContract.ts
//
// Durable private TextJob contract (text-generation/t-016).
//
// A TextJob is a queued, local-only text generation request that a trusted
// home worker claims under an expiring lease, renews with heartbeats, and
// finishes with a validated result. This module is the pure half of that
// contract: request validation, provider/model defaults, claim eligibility,
// retry backoff, cancellation and result/provenance validation. It is
// deliberately Prisma-free (same discipline as textGenerationDispatch.ts) so
// utils/scripts/verifyTextJobContract.ts runs under contract-tests.yml without
// DATABASE_URL.
//
// Boundaries this module enforces, not merely documents:
// - Local providers only (`ollama`, `comfy`). Cloud dialects are rejected so a
//   queued job can never create an implicit paid call.
// - The default provider is configuration, not a benchmark verdict. t-015
//   owns default-engine selection; t-017 owns shared GPU arbitration. Nothing
//   here starts a consumer: jobs wait until a capable worker explicitly claims.
import { randomUUID } from 'node:crypto'
import {
  buildGenerationPayload,
  normalizeGenerationMessages,
  parseGenerationResponse,
  type GenerationMessage,
} from './textGenerationDispatch'

export const TEXT_JOB_PROVIDERS = ['ollama', 'comfy'] as const
export type TextJobProvider = (typeof TEXT_JOB_PROVIDERS)[number]

export const TEXT_JOB_STATUSES = [
  'PENDING',
  'CLAIMED',
  'DONE',
  'FAILED',
  'CANCELLED',
] as const
export type TextJobStatus = (typeof TEXT_JOB_STATUSES)[number]

export const TEXT_JOB_TERMINAL_STATUSES: readonly TextJobStatus[] = [
  'DONE',
  'FAILED',
  'CANCELLED',
]

export const TEXT_JOB_LEASE_MS = 5 * 60_000
/** A live worker renews at least every 10 seconds while it writes, and is
 * silent only while a model loads (33 seconds at most in Ferngrotto's log). */
export const TEXT_JOB_ABANDONED_AFTER_MS = 60_000
export const TEXT_JOB_DEFAULT_MAX_ATTEMPTS = 3
export const TEXT_JOB_MAX_ATTEMPTS_LIMIT = 5
export const TEXT_JOB_PRIORITY_MIN = -100
export const TEXT_JOB_PRIORITY_MAX = 100
export const TEXT_JOB_MAX_TOKENS_LIMIT = 8192
export const TEXT_JOB_MAX_PROMPT_CHARS = 200_000
export const TEXT_JOB_MAX_MESSAGES = 64
export const TEXT_JOB_MAX_RESULT_CHARS = 400_000
export const TEXT_JOB_MAX_SCHEDULE_AHEAD_MS = 30 * 24 * 60 * 60_000
const RETRY_BASE_MS = 30_000
const RETRY_CAP_MS = 15 * 60_000

/** Someone is waiting for the answer. The home scheduler (Conductor
 * gpu_scheduler.py) gives jobs at or above this the next turn on the GPU. */
export const TEXT_JOB_INTERACTIVE_PRIORITY = 80

const CLOUD_PROVIDERS = new Set(['openai', 'anthropic', 'custom', 'cloud'])
const MODEL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}$/
const WORKER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/
const IDEMPOTENCY_PATTERN = /^[A-Za-z0-9._:-]{8,80}$/
const LEASE_TOKEN_PATTERN =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/

export class TextJobContractError extends Error {
  readonly statusCode: number
  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'TextJobContractError'
    this.statusCode = statusCode
  }
}

function fail(message: string, statusCode = 400): never {
  throw new TextJobContractError(message, statusCode)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function isTextJobProvider(value: unknown): value is TextJobProvider {
  return (
    typeof value === 'string' &&
    (TEXT_JOB_PROVIDERS as readonly string[]).includes(value)
  )
}

export type TextJobDefaults = {
  provider: TextJobProvider
  models: Partial<Record<TextJobProvider, string>>
}

/** Configurable local default. Reads only these variables; an unset or
 * invalid provider falls back to `ollama`, and an invalid model name is
 * ignored rather than trusted. A cloud value is never accepted here. */
export function textJobDefaultsFromEnv(
  env: Record<string, string | undefined>,
): TextJobDefaults {
  const configured = env.TEXT_JOB_DEFAULT_PROVIDER?.trim().toLowerCase()
  const provider = isTextJobProvider(configured) ? configured : 'ollama'
  const models: TextJobDefaults['models'] = {}
  const ollama = env.TEXT_JOB_DEFAULT_OLLAMA_MODEL?.trim()
  const comfy = env.TEXT_JOB_DEFAULT_COMFY_MODEL?.trim()
  if (ollama && MODEL_PATTERN.test(ollama)) models.ollama = ollama
  if (comfy && MODEL_PATTERN.test(comfy)) models.comfy = comfy
  return { provider, models }
}

export type TextJobRequest = {
  messages: GenerationMessage[]
  maxTokens: number
  temperature: number | null
  format: 'text' | 'json'
  /** A ChatMessagePicture that goes to the worker with the last user message.
   * Set by the server for a chat reply only; an enqueue body cannot name one. */
  pictureId?: number
}

export type TextJobEnqueueInput = {
  provider: TextJobProvider
  model: string
  priority: number
  deadlineAt: Date | null
  notBefore: Date | null
  maxAttempts: number
  idempotencyKey: string | null
  request: TextJobRequest
}

function optionalDate(value: unknown, label: string): Date | null {
  if (value == null || value === '') return null
  if (typeof value !== 'string' && typeof value !== 'number') {
    fail(`${label} must be an ISO timestamp.`)
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) fail(`${label} must be a valid timestamp.`)
  return date
}

function integerInRange(
  value: unknown,
  label: string,
  min: number,
  max: number,
  fallback: number,
): number {
  if (value == null) return fallback
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    fail(`${label} must be an integer.`)
  }
  if (value < min || value > max) {
    fail(`${label} must be between ${min} and ${max}.`)
  }
  return value
}

function parseMessages(value: unknown): GenerationMessage[] | null {
  if (value == null) return null
  if (!Array.isArray(value) || value.length === 0) {
    fail('messages must be a non-empty array.')
  }
  if (value.length > TEXT_JOB_MAX_MESSAGES) {
    fail(`At most ${TEXT_JOB_MAX_MESSAGES} messages are allowed.`)
  }
  return value.map((entry) => {
    if (
      !isRecord(entry) ||
      (entry.role !== 'system' &&
        entry.role !== 'user' &&
        entry.role !== 'assistant') ||
      typeof entry.content !== 'string'
    ) {
      fail('Each message needs a system, user or assistant role and text.')
    }
    return { role: entry.role, content: entry.content }
  })
}

/** Validates an enqueue body and fills local defaults. Throws
 * TextJobContractError (400) on anything malformed; never coerces a cloud
 * provider into a local one. */
export function parseTextJobEnqueue(
  body: unknown,
  defaults: TextJobDefaults,
  now: Date = new Date(),
): TextJobEnqueueInput {
  if (!isRecord(body)) fail('Invalid request.')

  const rawProvider =
    typeof body.provider === 'string' ? body.provider.trim().toLowerCase() : ''
  if (rawProvider && CLOUD_PROVIDERS.has(rawProvider)) {
    fail('TextJobs run on local providers only; cloud providers are refused.')
  }
  if (rawProvider && !isTextJobProvider(rawProvider)) {
    fail('provider must be ollama or comfy.')
  }
  const provider: TextJobProvider = isTextJobProvider(rawProvider)
    ? rawProvider
    : defaults.provider

  const rawModel = typeof body.model === 'string' ? body.model.trim() : ''
  const model = rawModel || defaults.models[provider] || ''
  if (!model) fail(`A model is required for provider ${provider}.`)
  if (!MODEL_PATTERN.test(model)) fail('model contains unsupported characters.')

  const prompt = typeof body.prompt === 'string' ? body.prompt : null
  const system = typeof body.system === 'string' ? body.system : null
  const explicit = parseMessages(body.messages)
  if (!explicit && !prompt?.trim()) fail('A prompt or messages are required.')
  // Every local provider here speaks the Ollama-style chat shape: system as
  // a leading message. Reuse the shared normalization rather than a fork.
  const messages = normalizeGenerationMessages(
    { prompt, system, messages: explicit },
    'ollama',
  )
  const chars = messages.reduce((sum, m) => sum + m.content.length, 0)
  if (chars > TEXT_JOB_MAX_PROMPT_CHARS) {
    fail(`Prompt text exceeds ${TEXT_JOB_MAX_PROMPT_CHARS} characters.`)
  }

  const maxTokens = integerInRange(
    body.maxTokens,
    'maxTokens',
    1,
    TEXT_JOB_MAX_TOKENS_LIMIT,
    1024,
  )
  let temperature: number | null = null
  if (body.temperature != null) {
    if (
      typeof body.temperature !== 'number' ||
      !Number.isFinite(body.temperature) ||
      body.temperature < 0 ||
      body.temperature > 2
    ) {
      fail('temperature must be between 0 and 2.')
    }
    temperature = body.temperature
  }
  const format = body.format == null ? 'text' : body.format
  if (format !== 'text' && format !== 'json') {
    fail('format must be text or json.')
  }

  const priority = integerInRange(
    body.priority,
    'priority',
    TEXT_JOB_PRIORITY_MIN,
    TEXT_JOB_PRIORITY_MAX,
    0,
  )
  const maxAttempts = integerInRange(
    body.maxAttempts,
    'maxAttempts',
    1,
    TEXT_JOB_MAX_ATTEMPTS_LIMIT,
    TEXT_JOB_DEFAULT_MAX_ATTEMPTS,
  )
  const deadlineAt = optionalDate(body.deadlineAt, 'deadlineAt')
  const notBefore = optionalDate(body.notBefore, 'notBefore')
  const horizon = now.getTime() + TEXT_JOB_MAX_SCHEDULE_AHEAD_MS
  if (deadlineAt && deadlineAt.getTime() <= now.getTime()) {
    fail('deadlineAt must be in the future.')
  }
  if (deadlineAt && deadlineAt.getTime() > horizon) {
    fail('deadlineAt is too far in the future.')
  }
  if (notBefore && notBefore.getTime() > horizon) {
    fail('notBefore is too far in the future.')
  }
  if (deadlineAt && notBefore && notBefore.getTime() >= deadlineAt.getTime()) {
    fail('notBefore must be earlier than deadlineAt.')
  }

  let idempotencyKey: string | null = null
  if (body.idempotencyKey != null) {
    if (
      typeof body.idempotencyKey !== 'string' ||
      !IDEMPOTENCY_PATTERN.test(body.idempotencyKey)
    ) {
      fail('idempotencyKey must be 8-80 letters, digits or ._:-')
    }
    idempotencyKey = body.idempotencyKey
  }

  return {
    provider,
    model,
    priority,
    deadlineAt,
    notBefore,
    maxAttempts,
    idempotencyKey,
    request: { messages, maxTokens, temperature, format },
  }
}

export function parseStoredTextJobRequest(raw: string): TextJobRequest {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    fail('Stored TextJob request is not valid JSON.', 409)
  }
  if (!isRecord(value)) fail('Stored TextJob request is invalid.', 409)
  const messages = parseMessages(value.messages)
  if (
    !messages ||
    typeof value.maxTokens !== 'number' ||
    (value.temperature !== null && typeof value.temperature !== 'number') ||
    (value.format !== 'text' && value.format !== 'json')
  ) {
    fail('Stored TextJob request is invalid.', 409)
  }
  return {
    messages,
    maxTokens: value.maxTokens,
    temperature: value.temperature as number | null,
    format: value.format,
    ...(typeof value.pictureId === 'number' &&
    Number.isSafeInteger(value.pictureId) &&
    value.pictureId > 0
      ? { pictureId: value.pictureId }
      : {}),
  }
}

export type TextJobClaimFilter = {
  workerId: string
  providers: TextJobProvider[]
  models: string[] | null
  /** Only claim jobs at or above this priority. */
  minPriority?: number
}

/** A worker must name itself and declare explicit local capabilities; an
 * empty or unknown capability list never claims anything. */
export function parseTextJobClaim(body: Record<string, unknown>) {
  const workerId = body.workerId
  if (typeof workerId !== 'string' || !WORKER_PATTERN.test(workerId)) {
    fail('A worker id of 1-80 letters, digits or ._- is required.')
  }
  const providers = body.providers
  if (
    !Array.isArray(providers) ||
    providers.length < 1 ||
    providers.length > TEXT_JOB_PROVIDERS.length ||
    new Set(providers).size !== providers.length ||
    !providers.every(isTextJobProvider)
  ) {
    fail('Explicit ollama or comfy worker capability required.')
  }
  let models: string[] | null = null
  if (body.models != null) {
    if (
      !Array.isArray(body.models) ||
      body.models.length < 1 ||
      body.models.length > 50 ||
      !body.models.every((m) => typeof m === 'string' && MODEL_PATTERN.test(m))
    ) {
      fail('models must list 1-50 installed model names.')
    }
    models = [...new Set(body.models as string[])]
  }
  const minPriority = body.minPriority ?? null
  if (minPriority !== null && !Number.isSafeInteger(minPriority)) {
    fail('minPriority must be an integer.')
  }
  return {
    workerId,
    providers,
    models,
    ...(minPriority === null ? {} : { minPriority: minPriority as number }),
  } satisfies TextJobClaimFilter
}

export function isTextJobLeaseToken(value: unknown): value is string {
  return typeof value === 'string' && LEASE_TOKEN_PATTERN.test(value)
}

export function newTextJobLeaseToken(): string {
  return randomUUID()
}

export function textJobLeaseExpiry(now: Date): Date {
  return new Date(now.getTime() + TEXT_JOB_LEASE_MS)
}

/** Leases a polling worker has abandoned: its own, and quiet for a while. A
 * poll alone is no proof, because two copies of one relay share a worker id. */
export function textJobAbandonedWhere(workerId: string, now: Date) {
  return {
    status: 'CLAIMED',
    leaseOwner: workerId,
    leaseExpiresAt: { gte: now },
    heartbeatAt: { lt: new Date(now.getTime() - TEXT_JOB_ABANDONED_AFTER_MS) },
  }
}

/** Prisma `where` for jobs a worker may claim right now. Expired leases with
 * attempts left are reclaimable; a pending cancellation is never handed out. */
/**
 * Observe the queue portion of a first interactive turn on the server clock.
 * Scheduled starts, retries, and priority-boosted forum drafts are not chat waits.
 */
export function firstInteractiveQueueWaitMs(
  job: {
    attempts: number
    priority: number
    createdAt: Date
    notBefore: Date | null
    idempotencyKey: string | null
  },
  claimedAt: Date,
): number | null {
  if (
    job.attempts !== 0 ||
    job.priority < TEXT_JOB_INTERACTIVE_PRIORITY ||
    /^(forumbot|film-script):/.test(job.idempotencyKey ?? '')
  )
    return null
  const created = job.createdAt.getTime()
  const scheduled = job.notBefore?.getTime()
  if (
    scheduled !== undefined &&
    (!Number.isFinite(scheduled) || scheduled > created)
  )
    return null
  const wait = claimedAt.getTime() - created
  return Number.isSafeInteger(wait) &&
    wait >= 0 &&
    wait <= TEXT_JOB_MAX_SCHEDULE_AHEAD_MS
    ? wait
    : null
}

export function textJobClaimableWhere(filter: TextJobClaimFilter, now: Date) {
  return {
    provider: { in: filter.providers },
    ...(filter.models ? { model: { in: filter.models } } : {}),
    ...(filter.minPriority === undefined
      ? {}
      : { priority: { gte: filter.minPriority } }),
    cancelRequestedAt: null,
    AND: [
      { OR: [{ notBefore: null }, { notBefore: { lte: now } }] },
      { OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: now } }] },
      { OR: [{ deadlineAt: null }, { deadlineAt: { gt: now } }] },
      {
        OR: [
          { status: 'PENDING' },
          { status: 'CLAIMED', leaseExpiresAt: { lt: now } },
        ],
      },
    ],
  }
}

/** Highest priority first, then oldest. Deadline escalation and fairness
 * belong to the shared scheduler (t-017), not this contract. */
export const TEXT_JOB_CLAIM_ORDER = [
  { priority: 'desc' as const },
  { id: 'asc' as const },
]

/** Prisma `where` that only matches the live lease the caller holds. */
export function textJobLeaseWhere(id: number, leaseToken: string, now: Date) {
  return {
    id,
    status: 'CLAIMED' as const,
    leaseToken,
    leaseExpiresAt: { gt: now },
  }
}

/** Exponential backoff after a failed attempt: 30s, 60s, 120s ... capped at
 * 15 minutes. `attempts` is the number of attempts already made (>= 1). */
export function textJobRetryDelayMs(attempts: number): number {
  const exponent = Math.max(0, Math.min(attempts - 1, 20))
  return Math.min(RETRY_CAP_MS, RETRY_BASE_MS * 2 ** exponent)
}

export type TextJobFailureDecision =
  | { status: 'PENDING'; nextAttemptAt: Date }
  | { status: 'FAILED'; nextAttemptAt: null }

/** Decides whether a failed attempt is retried. A non-retryable failure, an
 * exhausted attempt budget, or a retry that would land after the deadline
 * ends the job as FAILED. A waiting person's job is retried at once: after a
 * delay the home GPU would already be drawing a picture. */
export function decideTextJobFailure(input: {
  attempts: number
  maxAttempts: number
  retryable: boolean
  priority: number
  deadlineAt: Date | null
  now: Date
}): TextJobFailureDecision {
  if (!input.retryable || input.attempts >= input.maxAttempts) {
    return { status: 'FAILED', nextAttemptAt: null }
  }
  const nextAttemptAt = new Date(
    input.now.getTime() +
      (input.priority >= TEXT_JOB_INTERACTIVE_PRIORITY
        ? 0
        : textJobRetryDelayMs(input.attempts)),
  )
  if (input.deadlineAt && nextAttemptAt >= input.deadlineAt) {
    return { status: 'FAILED', nextAttemptAt: null }
  }
  return { status: 'PENDING', nextAttemptAt }
}

export type TextJobCancelDecision =
  | { action: 'cancel-now' }
  | { action: 'request' }
  | { action: 'already-requested' }
  | { action: 'terminal'; status: TextJobStatus }

/** Pending jobs cancel immediately. A claimed job records the request; the
 * worker sees it on its next heartbeat and acknowledges, or the lease
 * expires and the reaper finalizes it. Terminal jobs are left alone. */
export function decideTextJobCancel(job: {
  status: string
  cancelRequestedAt: Date | null
}): TextJobCancelDecision {
  if (TEXT_JOB_TERMINAL_STATUSES.includes(job.status as TextJobStatus)) {
    return { action: 'terminal', status: job.status as TextJobStatus }
  }
  if (job.status === 'PENDING') return { action: 'cancel-now' }
  if (job.cancelRequestedAt) return { action: 'already-requested' }
  return { action: 'request' }
}

export type TextJobResult = {
  text: string
  finishReason: string | null
  usage: {
    promptTokens: number | null
    completionTokens: number | null
  }
  durationMs: number | null
}

export type TextJobProvenance = {
  workerId: string
  provider: TextJobProvider
  model: string
  modelDigest: string | null
  engineVersion: string | null
  attempt: number
  completedAt: string
}

function optionalCount(value: unknown, label: string): number | null {
  if (value == null) return null
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    fail(`${label} must be a non-negative integer.`)
  }
  return value
}

/** Validates a worker's completion against the job it claimed. The worker
 * must echo the claimed provider and model; a JSON-format job must return
 * parseable JSON. */
export function parseTextJobCompletion(
  body: Record<string, unknown>,
  job: {
    provider: string
    model: string
    attempts: number
    leaseOwner: string | null
    request: TextJobRequest
  },
  now: Date,
): { result: TextJobResult; provenance: TextJobProvenance } {
  const raw = body.result
  if (!isRecord(raw)) fail('A result object is required.')
  if (raw.provider !== job.provider || raw.model !== job.model) {
    fail('Result provider and model must match the claimed job.', 409)
  }
  if (typeof raw.text !== 'string') fail('result.text must be a string.')
  if (raw.text.length > TEXT_JOB_MAX_RESULT_CHARS) {
    fail(`result.text exceeds ${TEXT_JOB_MAX_RESULT_CHARS} characters.`)
  }
  if (job.request.format === 'json') {
    try {
      JSON.parse(raw.text)
    } catch {
      fail('A json-format job must return parseable JSON text.')
    }
  }
  const usage = isRecord(raw.usage) ? raw.usage : {}
  const finishReason =
    typeof raw.finishReason === 'string' ? raw.finishReason.slice(0, 40) : null
  const modelDigest =
    typeof raw.modelDigest === 'string' &&
    /^sha256:[a-f0-9]{64}$/.test(raw.modelDigest)
      ? raw.modelDigest
      : null
  const engineVersion =
    typeof raw.engineVersion === 'string' &&
    /^[A-Za-z0-9._+-]{1,40}$/.test(raw.engineVersion)
      ? raw.engineVersion
      : null
  if (!isTextJobProvider(job.provider)) {
    fail('Stored TextJob provider is invalid.', 409)
  }
  return {
    result: {
      text: raw.text,
      finishReason,
      usage: {
        promptTokens: optionalCount(usage.promptTokens, 'usage.promptTokens'),
        completionTokens: optionalCount(
          usage.completionTokens,
          'usage.completionTokens',
        ),
      },
      durationMs: optionalCount(raw.durationMs, 'result.durationMs'),
    },
    provenance: {
      workerId: job.leaseOwner ?? 'unknown',
      provider: job.provider,
      model: job.model,
      modelDigest,
      engineVersion,
      attempt: job.attempts,
      completedAt: now.toISOString(),
    },
  }
}

/** Safe public view of a stored job: lease tokens never leave the server
 * except in the claim response to the worker that won the lease. */
export function publicTextJob(job: {
  id: number
  createdAt: Date
  updatedAt: Date | null
  userId: number
  status: string
  provider: string
  model: string
  priority: number
  deadlineAt: Date | null
  notBefore: Date | null
  attempts: number
  maxAttempts: number
  nextAttemptAt: Date | null
  leaseOwner: string | null
  leaseExpiresAt: Date | null
  heartbeatAt: Date | null
  cancelRequestedAt: Date | null
  result: string | null
  provenance: string | null
  error: string | null
  finishedAt: Date | null
}) {
  const parse = (value: string | null) => {
    if (!value) return null
    try {
      return JSON.parse(value) as unknown
    } catch {
      return null
    }
  }
  return {
    id: job.id,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    userId: job.userId,
    status: job.status,
    provider: job.provider,
    model: job.model,
    priority: job.priority,
    deadlineAt: job.deadlineAt,
    // A worker cannot claim this row past its deadline even if its next
    // summary poll has not yet recorded the durable FAILED outcome.
    missedPendingDeadline:
      job.status === 'PENDING' &&
      job.cancelRequestedAt === null &&
      job.deadlineAt !== null &&
      job.deadlineAt.getTime() <= Date.now(),
    notBefore: job.notBefore,
    attempts: job.attempts,
    maxAttempts: job.maxAttempts,
    nextAttemptAt: job.nextAttemptAt,
    leaseOwner: job.leaseOwner,
    leaseExpiresAt: job.leaseExpiresAt,
    heartbeatAt: job.heartbeatAt,
    cancelRequestedAt: job.cancelRequestedAt,
    result: job.status === 'DONE' ? parse(job.result) : null,
    provenance: parse(job.provenance),
    error: job.error,
    finishedAt: job.finishedAt,
  }
}

/** Admin-only summary of a stored request (text-generation/t-022) so the
 * Text Manager can show and reuse what was asked. Never part of
 * publicTextJob: only the admin list route attaches it. */
export function adminTextJobRequest(raw: string | null) {
  if (!raw) return null
  try {
    const request = parseStoredTextJobRequest(raw)
    const content = (role: GenerationMessage['role']) =>
      request.messages
        .filter((message) => message.role === role)
        .map((message) => message.content)
        .join('\n\n')
    return {
      system: content('system') || null,
      prompt: content('user'),
      format: request.format,
      maxTokens: request.maxTokens,
      temperature: request.temperature,
    }
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// Ollama adapter (pure). The worker posts `body` to its loopback Ollama
// `path` and hands the raw JSON back to `parseOllamaTextJobResponse`.
// Payload shape and response parsing reuse textGenerationDispatch so a
// TextJob and the live /api/generate/text Ollama path cannot drift.

export function buildOllamaTextJobRequest(job: {
  provider: string
  model: string
  request: TextJobRequest
}) {
  if (job.provider !== 'ollama') fail('Not an Ollama TextJob.', 409)
  const payload = buildGenerationPayload('ollama', {
    messages: job.request.messages,
    model: job.model,
    temperature: job.request.temperature,
    maxTokens: job.request.maxTokens,
    stream: false,
  }) as Record<string, unknown>
  if (job.request.format === 'json') payload.format = 'json'
  return { method: 'POST' as const, path: '/api/chat', body: payload }
}

export function parseOllamaTextJobResponse(
  job: { model: string },
  raw: unknown,
): Record<string, unknown> {
  const parsed = parseGenerationResponse('ollama', raw)
  const sameModel =
    !parsed.model ||
    parsed.model === job.model ||
    (!job.model.includes(':') && parsed.model === `${job.model}:latest`)
  if (!sameModel) {
    fail('Ollama answered with a different model than the job requested.', 409)
  }
  return {
    provider: 'ollama',
    model: job.model,
    text: parsed.text,
    finishReason: parsed.finishReason,
    usage: {
      promptTokens: parsed.usage.promptTokens,
      completionTokens: parsed.usage.completionTokens,
    },
    durationMs:
      isRecord(raw) && typeof raw.total_duration === 'number'
        ? Math.round(raw.total_duration / 1e6)
        : null,
  }
}
