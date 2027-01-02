import { createError } from 'h3'
import {
  buildCloudProviderAuthHeaders,
  readJsonWithSizeCap,
  readUpstreamErrorDetail,
} from './textProviderService'
import {
  COMIC_EDITOR_MODEL,
  COMIC_EDITOR_SCHEMA,
  COMIC_EDITOR_SYSTEM,
  normalizeComicEditorCritique,
  type ComicEditorCritique,
} from '../../utils/comicEditor'

export const ANTHROPIC_MESSAGES_URL = 'https://api.anthropic.com/v1/messages'
export const COMIC_EDITOR_BETAS = ['server-side-fallback-2026-07-01'] as const

const COMIC_EDITOR_MAX_TOKENS = 16_000
const DEFAULT_EDITOR_TIMEOUT_MS = 180_000
const DEFAULT_EDITOR_MAX_RETRIES = 1
const DEFAULT_RETRY_DELAY_MS = 500
const MAX_RETRY_DELAY_MS = 60_000

type AnthropicContentBlock = {
  type?: unknown
  text?: unknown
}

type AnthropicMessagePayload = {
  model?: unknown
  stop_reason?: unknown
  content?: unknown
}

export type ComicEditorAnthropicOptions = {
  apiKey: string
  request: string
  timeoutMs?: number
  maxRetries?: number
  fetchImpl?: typeof fetch
  sleep?: (ms: number) => Promise<void>
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

export function shouldRetryAnthropicStatus(
  status: number,
  headers: Pick<Headers, 'get'>,
): boolean {
  const override = headers.get('x-should-retry')
  if (override === 'true') return true
  if (override === 'false') return false
  return status === 408 || status === 409 || status === 429 || status >= 500
}

export function retryDelayMs(
  headers: Pick<Headers, 'get'>,
  maxDelayMs = MAX_RETRY_DELAY_MS,
  fallbackMs = DEFAULT_RETRY_DELAY_MS,
): number | null {
  const limit = Math.max(0, maxDelayMs)
  const retryAfterMs = headers.get('retry-after-ms')?.trim()
  if (retryAfterMs) {
    const parsed = Number(retryAfterMs)
    if (Number.isFinite(parsed) && parsed >= 0) {
      const delay = Math.round(parsed)
      return delay <= limit ? delay : null
    }
  }

  const retryAfter = headers.get('retry-after')?.trim()
  if (retryAfter) {
    const seconds = Number(retryAfter)
    if (Number.isFinite(seconds) && seconds >= 0) {
      const delay = Math.round(seconds * 1000)
      return delay <= limit ? delay : null
    }
    const targetMs = Date.parse(retryAfter)
    if (Number.isFinite(targetMs)) {
      const delay = Math.max(0, Math.round(targetMs - Date.now()))
      return delay <= limit ? delay : null
    }
  }

  return Math.min(fallbackMs, limit)
}

function isTimeoutError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'TimeoutError' || error.name === 'AbortError')
  )
}

function mapUpstreamStatus(status: number): number {
  if (status === 529) return 503
  return status >= 400 && status <= 599 ? status : 502
}

function extractAnthropicText(content: unknown): string {
  if (!Array.isArray(content)) return ''
  return (content as AnthropicContentBlock[])
    .map((block) =>
      block &&
      typeof block === 'object' &&
      block.type === 'text' &&
      typeof block.text === 'string'
        ? block.text
        : '',
    )
    .join('')
    .trim()
}

export function parseComicEditorCritique(
  raw: string,
): ComicEditorCritique | null {
  try {
    return normalizeComicEditorCritique(JSON.parse(raw))
  } catch {
    return null
  }
}

export async function requestComicEditorCritique(
  options: ComicEditorAnthropicOptions,
): Promise<{ critique: ComicEditorCritique; model: string }> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_EDITOR_TIMEOUT_MS
  const maxRetries = Math.max(
    0,
    options.maxRetries ?? DEFAULT_EDITOR_MAX_RETRIES,
  )
  const fetchImpl = options.fetchImpl ?? fetch
  const sleep = options.sleep ?? defaultSleep

  const headers: Record<string, string> = {
    ...buildCloudProviderAuthHeaders('anthropic', options.apiKey),
    'anthropic-beta': COMIC_EDITOR_BETAS.join(','),
  }
  const body = JSON.stringify({
    model: COMIC_EDITOR_MODEL,
    max_tokens: COMIC_EDITOR_MAX_TOKENS,
    fallbacks: 'default',
    thinking: { type: 'adaptive' },
    output_config: {
      effort: 'high',
      format: { type: 'json_schema', schema: COMIC_EDITOR_SCHEMA },
    },
    system: [
      {
        type: 'text',
        text: COMIC_EDITOR_SYSTEM,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [{ role: 'user', content: options.request }],
  })

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const abortController = new AbortController()
    const timer = setTimeout(() => {
      abortController.abort(
        new DOMException('Anthropic request timed out', 'TimeoutError'),
      )
    }, timeoutMs)

    try {
      let response: Response
      try {
        response = await fetchImpl(ANTHROPIC_MESSAGES_URL, {
          method: 'POST',
          headers,
          body,
          signal: abortController.signal,
        })
      } catch (error) {
        if (attempt < maxRetries) {
          await sleep(DEFAULT_RETRY_DELAY_MS)
          continue
        }
        if (isTimeoutError(error)) {
          throw createError({
            statusCode: 504,
            message: 'The editor timed out waiting for Anthropic.',
          })
        }
        throw createError({
          statusCode: 502,
          message:
            error instanceof Error && error.message
              ? error.message
              : 'Could not reach Anthropic.',
        })
      }

      if (!response.ok) {
        if (
          attempt < maxRetries &&
          shouldRetryAnthropicStatus(response.status, response.headers)
        ) {
          const delayMs = retryDelayMs(
            response.headers,
            Math.min(MAX_RETRY_DELAY_MS, timeoutMs),
          )
          if (delayMs !== null) {
            await response.body?.cancel().catch(() => {})
            await sleep(delayMs)
            continue
          }
        }
        const detail = await readUpstreamErrorDetail(response, {
          abortController,
        })
        throw createError({
          statusCode: mapUpstreamStatus(response.status),
          message: detail || `Anthropic request failed (${response.status}).`,
        })
      }

      let payload: AnthropicMessagePayload | null
      try {
        payload = (await readJsonWithSizeCap(response, undefined, {
          idleTimeoutMs: timeoutMs,
          abortController,
        })) as AnthropicMessagePayload | null
      } catch (error) {
        if (isTimeoutError(error)) {
          throw createError({
            statusCode: 504,
            message: 'The editor timed out waiting for Anthropic.',
          })
        }
        throw error
      }

      if (payload?.stop_reason === 'refusal') {
        throw createError({
          statusCode: 422,
          message: 'The editor declined to judge this one.',
        })
      }

      const critique = parseComicEditorCritique(
        extractAnthropicText(payload?.content),
      )
      if (!critique) {
        throw createError({
          statusCode: 502,
          message: 'The editor returned something unreadable. Try again.',
        })
      }

      const model =
        typeof payload?.model === 'string' && payload.model.trim()
          ? payload.model.trim()
          : COMIC_EDITOR_MODEL

      return { critique, model }
    } finally {
      clearTimeout(timer)
    }
  }

  throw createError({
    statusCode: 502,
    message: 'Could not reach Anthropic.',
  })
}
