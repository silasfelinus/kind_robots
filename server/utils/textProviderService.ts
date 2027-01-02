// /server/utils/textProviderService.ts
//
// Shared mechanics for the three chat streaming routes
// (server/api/chats/{openai,anthropic,ollama}/stream.post.ts) -- text-generation/t-002.
//
// Each route stayed a ~250-320 line, mostly-duplicated file: the same optional
// server resolution, the same provider-key precedence, the same SSE/ndjson
// header setup, the same byte-relay-then-mana-trailer pump, the same error
// status-code extraction, and three independently-drifted cost estimators
// (one of which -- the OpenAI route's -- didn't multiply by `n`, undercharging
// multi-completion requests). This module extracts the provider-agnostic
// mechanics so the three routes become thin adapters over it; each route keeps
// only what's genuinely provider-specific (message normalization shape,
// upstream payload shape, and the provider's own auth-header convention).
//
// Behavior is intentionally unchanged for every existing caller: same request
// URLs, same request/response shapes, same content-types, same two-phase
// error semantics (pre-stream createError vs. mid-stream `event: error`
// frame). The one deliberate change is cost estimation -- every route now
// calls the single shared `estimateTextCostUsd` (./manaCost) instead of a
// local per-route estimator, per the text-generation BRIEF.md's success
// criteria ("exactly one cost-estimation code path is used for text
// generation, not four").
import { Buffer } from 'node:buffer'
import { createError, setHeader, type H3Event } from 'h3'
import type { Server } from '~/prisma/generated/prisma/client'
import type { GenerationMessage } from './textGenerationDispatch'
import {
  DEFAULT_IDLE_TIMEOUT_MS,
  DEFAULT_MAX_RESPONSE_BYTES,
} from './networkSafety'

export type TextStreamManaResult = {
  balance: number
  charged: number
  free: boolean
}

export function normalizeChatMessages(messages: unknown): GenerationMessage[] {
  if (!Array.isArray(messages)) return []

  return messages
    .filter((message): message is GenerationMessage => {
      if (!message || typeof message !== 'object') return false

      const entry = message as Partial<GenerationMessage>

      return (
        typeof entry.content === 'string' &&
        (entry.role === 'system' ||
          entry.role === 'user' ||
          entry.role === 'assistant')
      )
    })
    .map((message) => ({
      role: message.role,
      content: message.content,
    }))
}

export function normalizeBotCafeMessages(input: {
  messages?: unknown
  system?: string
  prompt?: string
}): GenerationMessage[] {
  if (Array.isArray(input.messages) && input.messages.length) {
    return normalizeChatMessages(input.messages)
  }

  return [
    ...(input.system
      ? [{ role: 'system' as const, content: input.system }]
      : []),
    ...(input.prompt
      ? [{ role: 'user' as const, content: input.prompt }]
      : []),
  ]
}

/**
 * The three chat routes accept an optional `serverId`/`serverName` -- OpenAI
 * and Anthropic fall back to the public cloud API when neither is given;
 * Ollama has no cloud fallback and always resolves a stored `Server` (see
 * `resolveServer` directly in ollama/stream.post.ts for that required case).
 *
 * `serverResolver.ts` (and the Prisma client it pulls in) is imported
 * dynamically here, not at module scope: this file's pure mechanics
 * (`resolveApiKeyPrecedence`, `buildTextServerAuthHeaders`, etc.) are
 * exercised directly by `utils/scripts/verifyTextProviderService.ts`, which
 * runs under `contract-tests.yml` -- a workflow explicitly documented as
 * DB-free. A static Prisma-touching import here would break that invariant
 * for every pure helper in the file, not just this one function.
 */
export async function resolveOptionalTextServer(input: {
  userId: number
  serverId?: number | null
  serverName?: string | null
}): Promise<Server | null> {
  if (!input.serverId && !input.serverName) {
    return null
  }

  const { resolveServer } = await import('./serverResolver')

  return await resolveServer({
    userId: input.userId,
    serverId: input.serverId ?? null,
    serverName: input.serverName ?? null,
    capability: 'text',
  })
}

function cleanProviderKey(value?: string | null): string {
  return (
    value
      ?.trim()
      .replace(/^Bearer\s+/i, '')
      .trim() || ''
  )
}

/**
 * Shared provider-key precedence across OpenAI and Anthropic: an explicit
 * per-request key, then the resolved server's stored key, then the
 * system/runtime env key. (Ollama servers use `buildServerAuthHeaders`
 * instead -- their auth shape is generic per `Server.authType`, not a single
 * provider key.)
 */
export function resolveApiKeyPrecedence(options: {
  userApiKey?: string | null
  serverApiKey?: string | null
  runtimeApiKey?: string | null
}): string {
  return (
    cleanProviderKey(options.userApiKey) ||
    cleanProviderKey(options.serverApiKey) ||
    cleanProviderKey(options.runtimeApiKey)
  )
}

/** Gated variant of `resolveApiKeyPrecedence` for routes that sit behind
 * `manaGate`. Same precedence (user key > stored Server key > site/runtime
 * key), except the site key is only reachable when the gate said it may be
 * (`gate.siteKeyAllowed` -- see server/utils/siteProviderKeyPolicy.ts). A
 * request whose charge was waived because it claimed its own resource, but
 * which attached no key of its own, gets a 402 here instead of silently
 * spending the site's provider credits. Returns '' (for the caller's own
 * `assertProviderApiKey`) only when no key exists at any level. */
export function resolveGatedProviderKey(options: {
  siteKeyAllowed: boolean
  targetAllowsSiteKey?: boolean
  userApiKey?: string | null
  serverApiKey?: string | null
  runtimeApiKey?: string | null
  providerLabel: string
}): string {
  const ownKey =
    cleanProviderKey(options.userApiKey) ||
    cleanProviderKey(options.serverApiKey)

  if (ownKey) return ownKey

  const runtimeKey = cleanProviderKey(options.runtimeApiKey)

  if (runtimeKey && options.targetAllowsSiteKey === false) {
    throw createError({
      statusCode: 403,
      message:
        `The site's ${options.providerLabel} key cannot be sent to a ` +
        `non-official custom server. Supply a userApiKey or store an apiKey ` +
        `on the server.`,
    })
  }

  if (runtimeKey && !options.siteKeyAllowed) {
    throw createError({
      statusCode: 402,
      message:
        `This request was not charged because it uses its own resource, so ` +
        `the site's ${options.providerLabel} key cannot back it. Supply a ` +
        `userApiKey, choose a server that stores its own key, or drop ` +
        `useOwnResource to pay with mana.`,
    })
  }

  return runtimeKey
}

/** Auth-header construction for a stored `Server` profile, generalized from
 * the Ollama route's `authType`-driven builder (`NONE`/`BEARER`/`HEADER`/
 * `API_KEY`). Any text-capable server type can reuse this -- it does not
 * assume Ollama specifically.
 *
 * Deliberately named/kept distinct from `serverApi.ts`'s own
 * `buildServerAuthHeaders` (used by the health-check routes and
 * `textServer.ts`) rather than merged with it: that one omits
 * `Content-Type` (its GET-only health callers don't send a body) and adds
 * `Accept`, a different header contract than the chat routes' original,
 * preserved-as-is behavior. Unifying the two is a reasonable follow-up but
 * is out of scope here -- it would change response headers those other
 * callers currently send. */
export function buildTextServerAuthHeaders(server: {
  apiKey?: string | null
  apiKeyName?: string | null
  authType?: string | null
}): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  const token = server.apiKey?.trim()

  if (!token || server.authType === 'NONE') {
    return headers
  }

  if (server.authType === 'BEARER') {
    headers.Authorization = token.startsWith('Bearer ')
      ? token
      : `Bearer ${token}`

    return headers
  }

  if (server.authType === 'HEADER' || server.authType === 'API_KEY') {
    headers[server.apiKeyName || 'X-API-Key'] = token
    return headers
  }

  return headers
}

/** Resolves the system/runtime-config OpenAI key -- the lowest-precedence
 * input to `resolveApiKeyPrecedence` for the OpenAI cloud path. Was
 * previously three byte-identical copies (chats/openai/stream.post.ts,
 * chats/anthropic/stream.post.ts's Anthropic counterpart, and
 * generate/text.post.ts) before text-generation/t-008 consolidated them. */
export function getRuntimeOpenAiKey(
  config: ReturnType<typeof useRuntimeConfig>,
): string {
  return String(config.openaiApiKey || process.env.OPENAI_API_KEY || '').trim()
}

/** Anthropic counterpart to `getRuntimeOpenAiKey` -- see that function's doc
 * comment. */
export function getRuntimeAnthropicKey(
  config: ReturnType<typeof useRuntimeConfig>,
): string {
  return String(
    config.anthropicApiKey ||
      process.env.ANTHROPIC_API_KEY ||
      process.env.CLAUDE_API_KEY ||
      '',
  ).trim()
}

export type CloudTextProvider = 'openai' | 'anthropic'

/**
 * Auth-header construction for the two direct cloud provider dialects:
 * OpenAI-style `Authorization: Bearer <key>`, and Anthropic's `x-api-key` +
 * pinned `anthropic-version`. Shared by the legacy `chats/openai` and
 * `chats/anthropic` streaming routes and the unified `generate/text`
 * endpoint's OpenAI/Anthropic branches -- previously three independently-
 * maintained copies of the same two-branch dialect switch
 * (text-generation/t-008, kaizen from t-001/t-003/t-004). Ollama servers use
 * `buildTextServerAuthHeaders` instead -- their auth shape is generic per
 * `Server.authType`, not a single provider key convention.
 */
export function buildCloudProviderAuthHeaders(
  provider: CloudTextProvider,
  apiKey: string,
): Record<string, string> {
  if (provider === 'anthropic') {
    return {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    }
  }

  return {
    'Content-Type': 'application/json',
    Authorization: apiKey.startsWith('Bearer ') ? apiKey : `Bearer ${apiKey}`,
  }
}

export function setStreamHeaders(event: H3Event, contentType: string): void {
  setHeader(event, 'Content-Type', contentType)
  setHeader(event, 'Cache-Control', 'no-cache, no-transform')
  setHeader(event, 'Connection', 'keep-alive')
  setHeader(event, 'X-Accel-Buffering', 'no')
}

export function attachPrematureCloseAbort(
  event: H3Event,
  abortController: AbortController,
): () => void {
  const res = event.node.res
  const onClose = () => {
    if (!res.writableEnded) {
      abortController.abort()
    }
  }

  res.on('close', onClose)

  return () => {
    res.off('close', onClose)
  }
}

export function isPrematureDisconnect(
  event: H3Event,
  abortController: AbortController,
): boolean {
  return (
    abortController.signal.aborted &&
    (event.node.res.destroyed || event.node.res.writableEnded)
  )
}

export async function relayUpstreamMeteredStream(options: {
  event: H3Event
  upstream: Response
  contentType: string
  providerName: string
  logLabel: string
  abortController: AbortController
  commit: () => Promise<TextStreamManaResult>
}): Promise<void> {
  const {
    event,
    upstream,
    contentType,
    providerName,
    logLabel,
    abortController,
    commit,
  } = options

  if (!upstream.ok || !upstream.body) {
    const details = await readUpstreamErrorDetail(upstream, {
      abortController,
    })

    throw createError({
      statusCode: upstream.ok ? 502 : upstream.status,
      message: `${providerName} stream failed: ${upstream.statusText}. ${details}`,
    })
  }

  setStreamHeaders(event, contentType)

  return await sendMeteredStream(event, upstream.body, logLabel, commit, {
    abortController,
  })
}

export type SendMeteredStreamOptions = {
  /** Total bytes relayed before the pump aborts the upstream stream and
   * surfaces an `event: error` frame -- caps how much an upstream server
   * (private/self-hosted, so not necessarily well-behaved) can make this
   * process buffer/relay for one request. */
  maxBytes?: number
  /** Aborts the pump if no chunk arrives from upstream within this window --
   * an upstream that accepts the connection but never sends (or stalls
   * mid-stream) would otherwise hold the response open indefinitely. */
  idleTimeoutMs?: number
  /** Aborted when the pump gives up for any reason (idle timeout, size cap,
   * client disconnect) so the upstream connection this controller's signal
   * was given to (see `safeFetch`'s `signal` option) actually tears down
   * instead of continuing to run/bill on the provider side unread. */
  abortController?: AbortController
}

export type ReadBodyWithSizeCapOptions = {
  idleTimeoutMs?: number
  abortController?: AbortController
}

async function readChunkWithTimeout(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  idleTimeoutMs: number,
): Promise<ReadableStreamReadResult<Uint8Array>> {
  let timer: ReturnType<typeof setTimeout>

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          new Error(`Upstream response idle for over ${idleTimeoutMs}ms.`),
        ),
      idleTimeoutMs,
    )
  })

  try {
    return await Promise.race([reader.read(), timeout])
  } finally {
    clearTimeout(timer!)
  }
}

/**
 * Relays the upstream byte stream to the client as-is, then appends the
 * synthetic `event: mana` trailer frame (or `event: error` if the pump or
 * `onComplete` -- the mana-gate commit -- throws). Identical across all three
 * routes today except for the console.error log label, which callers pass in
 * as `logLabel` so the failure is still attributable to its route.
 *
 * Enforces a response-size cap and a per-chunk idle timeout (text-generation
 * /t-005), and tears down the upstream request if the client disconnects
 * mid-stream (`event.node.res`'s premature `close` event) rather than
 * continuing to relay/bill for a response nobody is reading.
 */
export function sendMeteredStream(
  event: H3Event,
  body: ReadableStream<Uint8Array>,
  logLabel: string,
  onComplete: () => Promise<TextStreamManaResult>,
  options: SendMeteredStreamOptions = {},
): Promise<void> {
  const reader = body.getReader()
  const res = event.node.res
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_RESPONSE_BYTES
  const idleTimeoutMs = options.idleTimeoutMs ?? DEFAULT_IDLE_TIMEOUT_MS
  let bytesReceived = 0
  let clientDisconnected = false

  const isDisconnected = () =>
    clientDisconnected ||
    Boolean(options.abortController?.signal.aborted) ||
    res.destroyed ||
    res.writableEnded

  const onClientDisconnect = () => {
    if (res.writableEnded) return
    clientDisconnected = true
    options.abortController?.abort()
    reader.cancel().catch(() => {})
  }

  res.on('close', onClientDisconnect)

  const pump = async () => {
    try {
      while (true) {
        const { done, value } = await readChunkWithTimeout(
          reader,
          idleTimeoutMs,
        )

        if (done) break

        if (isDisconnected()) {
          await reader.cancel().catch(() => {})
          return
        }

        bytesReceived += value.byteLength

        if (bytesReceived > maxBytes) {
          throw new Error(
            `Upstream ${logLabel} response exceeded ${maxBytes} bytes; aborted.`,
          )
        }

        res.write(value)
      }

      if (isDisconnected()) {
        return
      }

      const mana = await onComplete()

      if (!res.destroyed && !res.writableEnded) {
        res.write(
          `event: mana\ndata: ${JSON.stringify({
            mana,
          })}\n\n`,
        )
      }
    } catch (err) {
      options.abortController?.abort()
      await reader.cancel().catch(() => {})

      if (clientDisconnected || res.destroyed || res.writableEnded) {
        return
      }

      const safeMessage =
        err instanceof Error ? err.message : 'Streaming response failed.'
      console.error(`[${logLabel} stream pump] error:`, safeMessage)

      res.write(
        `event: error\ndata: ${JSON.stringify({
          message: safeMessage,
        })}\n\n`,
      )
    } finally {
      res.off('close', onClientDisconnect)
      try {
        reader.releaseLock()
      } catch {
        // no-op
      }
      if (!res.writableEnded) {
        try {
          res.end()
        } catch {
          // no-op
        }
      }
    }
  }

  return pump()
}

export async function readTextWithSizeCap(
  response: Response,
  maxBytes: number = DEFAULT_MAX_RESPONSE_BYTES,
  options: ReadBodyWithSizeCapOptions = {},
): Promise<string> {
  const idleTimeoutMs = options.idleTimeoutMs ?? DEFAULT_IDLE_TIMEOUT_MS

  if (!response.body) {
    const text = await response.text()
    if (Buffer.byteLength(text, 'utf-8') > maxBytes) {
      throw createError({
        statusCode: 502,
        message: `Upstream response exceeded ${maxBytes} bytes.`,
      })
    }
    return text
  }

  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0

  try {
    while (true) {
      let readResult: ReadableStreamReadResult<Uint8Array>
      try {
        readResult = await readChunkWithTimeout(reader, idleTimeoutMs)
      } catch (error) {
        options.abortController?.abort()
        await reader.cancel().catch(() => {})
        if (
          error instanceof Error &&
          error.message.startsWith('Upstream response idle for over ')
        ) {
          throw createError({
            statusCode: 504,
            message: error.message,
          })
        }
        throw error
      }

      const { done, value } = readResult
      if (done) break

      total += value.byteLength

      if (total > maxBytes) {
        options.abortController?.abort()
        await reader.cancel().catch(() => {})

        throw createError({
          statusCode: 502,
          message: `Upstream response exceeded ${maxBytes} bytes.`,
        })
      }

      chunks.push(value)
    }
  } finally {
    try {
      reader.releaseLock()
    } catch {
      // no-op
    }
  }

  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))).toString(
    'utf-8',
  )
}

/**
 * Reads a one-shot (non-streaming) upstream JSON response with the same
 * response-size cap and idle timeout `sendMeteredStream` enforces for
 * streaming responses -- `response.json()` alone has no size limit or read
 * timeout and throws an untyped SyntaxError on non-JSON upstream bodies.
 */
export async function readJsonWithSizeCap(
  response: Response,
  maxBytes: number = DEFAULT_MAX_RESPONSE_BYTES,
  options: ReadBodyWithSizeCapOptions = {},
): Promise<unknown> {
  const text = await readTextWithSizeCap(response, maxBytes, options)

  try {
    return JSON.parse(text)
  } catch {
    throw createError({
      statusCode: 502,
      message: 'Upstream returned invalid JSON.',
    })
  }
}

export async function readUpstreamErrorDetail(
  response: Response,
  options: ReadBodyWithSizeCapOptions = {},
): Promise<string> {
  const rawText = await readTextWithSizeCap(response, 64 * 1024, {
    idleTimeoutMs: options.idleTimeoutMs ?? 10_000,
    abortController: options.abortController,
  }).catch(() => '')

  const trimmed = rawText.trim()
  if (!trimmed) return ''

  try {
    const parsed = JSON.parse(trimmed) as {
      error?: { message?: unknown } | string
      message?: unknown
    }
    if (
      typeof parsed.error === 'object' &&
      parsed.error !== null &&
      typeof parsed.error.message === 'string' &&
      parsed.error.message.trim()
    ) {
      return parsed.error.message.trim()
    }
    if (typeof parsed.error === 'string' && parsed.error.trim()) {
      return parsed.error.trim()
    }
    if (typeof parsed.message === 'string' && parsed.message.trim()) {
      return parsed.message.trim()
    }
  } catch {
    // Non-JSON error body; fall back to bounded raw text below.
  }

  return trimmed.slice(0, 500)
}

export function getErrorStatusCode(error: unknown): number {
  return typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    typeof error.statusCode === 'number'
    ? error.statusCode
    : 500
}

/** `refId` shape used for the mana-transaction ledger: chat-scoped when a
 * `chatId` was supplied, otherwise a per-request synthetic id so one-shot
 * (non-chat) callers still get a distinct, traceable refId. */
export function buildChatRefId(
  providerLabel: string,
  chatId: number | string | null | undefined,
): string {
  return chatId ? `chat:${chatId}` : `${providerLabel}:${Date.now()}`
}

/** Asserts a resolved provider API key is present and looks like the right
 * provider's key shape, throwing the same 500 + explanatory-hint shape every
 * route already used when the app's own authorization key gets passed where
 * a provider key belongs. */
export function assertProviderApiKey(input: {
  apiKey: string
  providerLabel: string
  expectedPrefix?: string
}): void {
  const { apiKey, providerLabel, expectedPrefix } = input

  if (!apiKey) {
    throw createError({
      statusCode: 500,
      message: `No ${providerLabel} API key is configured.`,
    })
  }

  if (expectedPrefix && !apiKey.startsWith(expectedPrefix)) {
    throw createError({
      statusCode: 500,
      message:
        `${providerLabel} provider key is invalid. Expected a ${providerLabel} key ` +
        `starting with "${expectedPrefix}". The app authorization key is probably ` +
        'being used as the provider key.',
    })
  }
}
