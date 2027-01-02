import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ANTHROPIC_MESSAGES_URL,
  COMIC_EDITOR_BETAS,
  requestComicEditorCritique,
  retryDelayMs,
  shouldRetryAnthropicStatus,
} from '../server/utils/comicEditorAnthropic'
import {
  COMIC_EDITOR_MODEL,
  COMIC_EDITOR_SCHEMA,
  COMIC_EDITOR_SYSTEM,
} from '../utils/comicEditor'

const VALID_CRITIQUE = {
  verdict: 'close',
  headline: 'Strong hook, weak second-act turn.',
  strengths: ['Opening image carries real menace.'],
  problems: [
    {
      area: 'plot',
      severity: 'high',
      issue: 'The reveal arrives via monologue instead of action.',
    },
  ],
  questions: ['What does the protagonist lose if she stays quiet?'],
  bar: 'Make the betrayal visible in two silent panels.',
}

const jsonResponse = (body: unknown, init?: ResponseInit) => {
  const headers = new Headers(init?.headers)
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  return new Response(JSON.stringify(body), { ...init, headers })
}

test('sends beta Messages request and parses critique blocks', async () => {
  const seen: Array<{ url: string; init: RequestInit }> = []
  const fetchImpl = (async (
    input: string | URL | Request,
    init?: RequestInit,
  ) => {
    seen.push({ url: String(input), init: init ?? {} })
    return jsonResponse({
      model: 'claude-opus-5-5-20260701',
      stop_reason: 'end_turn',
      content: [
        { type: 'thinking', thinking: 'weighing pacing' },
        { type: 'text', text: JSON.stringify(VALID_CRITIQUE).slice(0, 40) },
        { type: 'text', text: JSON.stringify(VALID_CRITIQUE).slice(40) },
      ],
    })
  }) as unknown as typeof fetch

  const result = await requestComicEditorCritique({
    apiKey: 'sk-ant-test',
    request: 'Judge this pitch.',
    fetchImpl,
  })

  assert.equal(seen.length, 1)
  assert.equal(seen[0]!.url, ANTHROPIC_MESSAGES_URL)
  assert.equal(seen[0]!.init.method, 'POST')

  const headers = seen[0]!.init.headers as Record<string, string>
  assert.equal(headers['Content-Type'], 'application/json')
  assert.equal(headers['x-api-key'], 'sk-ant-test')
  assert.equal(headers['anthropic-version'], '2023-06-01')
  assert.equal(headers['anthropic-beta'], COMIC_EDITOR_BETAS.join(','))

  const payload = JSON.parse(String(seen[0]!.init.body)) as Record<
    string,
    unknown
  >
  assert.equal('betas' in payload, false)
  assert.equal(payload.model, COMIC_EDITOR_MODEL)
  assert.equal(payload.max_tokens, 16_000)
  assert.equal(payload.fallbacks, 'default')
  assert.deepEqual(payload.thinking, { type: 'adaptive' })
  assert.deepEqual(payload.output_config, {
    effort: 'high',
    format: { type: 'json_schema', schema: COMIC_EDITOR_SCHEMA },
  })
  assert.deepEqual(payload.system, [
    {
      type: 'text',
      text: COMIC_EDITOR_SYSTEM,
      cache_control: { type: 'ephemeral' },
    },
  ])
  assert.deepEqual(payload.messages, [
    { role: 'user', content: 'Judge this pitch.' },
  ])

  assert.equal(result.model, 'claude-opus-5-5-20260701')
  assert.deepEqual(result.critique, VALID_CRITIQUE)
})

test('rejects refusal responses with 422', async () => {
  const fetchImpl = (async () =>
    jsonResponse({
      model: COMIC_EDITOR_MODEL,
      stop_reason: 'refusal',
      content: [{ type: 'text', text: 'Cannot comply.' }],
    })) as unknown as typeof fetch

  await assert.rejects(
    () =>
      requestComicEditorCritique({
        apiKey: 'sk-ant-test',
        request: 'Judge this.',
        fetchImpl,
      }),
    (error: unknown) => {
      assert.equal((error as { statusCode?: number }).statusCode, 422)
      assert.equal(
        (error as { message?: string }).message,
        'The editor declined to judge this one.',
      )
      return true
    },
  )
})

test('rejects unreadable or invalid critique JSON with 502', async () => {
  const fetchImpl = (async () =>
    jsonResponse({
      model: COMIC_EDITOR_MODEL,
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: 'not json' }],
    })) as unknown as typeof fetch

  await assert.rejects(
    () =>
      requestComicEditorCritique({
        apiKey: 'sk-ant-test',
        request: 'Judge this.',
        fetchImpl,
      }),
    (error: unknown) => {
      assert.equal((error as { statusCode?: number }).statusCode, 502)
      assert.equal(
        (error as { message?: string }).message,
        'The editor returned something unreadable. Try again.',
      )
      return true
    },
  )
})

test('retries once on 429 honoring retry-after-ms', async () => {
  let calls = 0
  const delays: number[] = []
  const fetchImpl = (async () => {
    calls += 1
    if (calls === 1) {
      return jsonResponse(
        { error: { message: 'Rate limited' } },
        { status: 429, headers: { 'retry-after-ms': '250' } },
      )
    }
    return jsonResponse({
      model: COMIC_EDITOR_MODEL,
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: JSON.stringify(VALID_CRITIQUE) }],
    })
  }) as unknown as typeof fetch

  const result = await requestComicEditorCritique({
    apiKey: 'sk-ant-test',
    request: 'Judge this.',
    maxRetries: 1,
    fetchImpl,
    sleep: async (ms) => {
      delays.push(ms)
    },
  })

  assert.equal(calls, 2)
  assert.deepEqual(delays, [250])
  assert.equal(result.critique.verdict, 'close')
})

test('does not retry 401 and surfaces upstream error detail', async () => {
  let calls = 0
  const fetchImpl = (async () => {
    calls += 1
    return jsonResponse(
      { error: { message: 'invalid x-api-key' } },
      { status: 401 },
    )
  }) as unknown as typeof fetch

  await assert.rejects(
    () =>
      requestComicEditorCritique({
        apiKey: 'bad-key',
        request: 'Judge this.',
        maxRetries: 1,
        fetchImpl,
        sleep: async () => {},
      }),
    (error: unknown) => {
      assert.equal((error as { statusCode?: number }).statusCode, 401)
      assert.equal((error as { message?: string }).message, 'invalid x-api-key')
      return true
    },
  )
  assert.equal(calls, 1)
})

test('maps exhausted 529 overloaded responses to 503', async () => {
  let calls = 0
  const fetchImpl = (async () => {
    calls += 1
    return jsonResponse(
      { error: { message: 'Overloaded' } },
      { status: 529 },
    )
  }) as unknown as typeof fetch

  await assert.rejects(
    () =>
      requestComicEditorCritique({
        apiKey: 'sk-ant-test',
        request: 'Judge this.',
        maxRetries: 1,
        fetchImpl,
        sleep: async () => {},
      }),
    (error: unknown) => {
      assert.equal((error as { statusCode?: number }).statusCode, 503)
      assert.equal((error as { message?: string }).message, 'Overloaded')
      return true
    },
  )
  assert.equal(calls, 2)
})

test('retries transient timeouts once and maps exhaustion to 504', async () => {
  let calls = 0
  const fetchImpl = (async () => {
    calls += 1
    throw new DOMException('Timed out', 'TimeoutError')
  }) as unknown as typeof fetch

  await assert.rejects(
    () =>
      requestComicEditorCritique({
        apiKey: 'sk-ant-test',
        request: 'Judge this.',
        maxRetries: 1,
        fetchImpl,
        sleep: async () => {},
      }),
    (error: unknown) => {
      assert.equal((error as { statusCode?: number }).statusCode, 504)
      return true
    },
  )
  assert.equal(calls, 2)
})

test('honors retry-after delays above 10s within budget', async () => {
  let calls = 0
  const delays: number[] = []
  const fetchImpl = (async () => {
    calls += 1
    if (calls === 1) {
      return jsonResponse(
        { error: { message: 'Rate limited' } },
        { status: 429, headers: { 'retry-after': '30' } },
      )
    }
    return jsonResponse({
      model: COMIC_EDITOR_MODEL,
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: JSON.stringify(VALID_CRITIQUE) }],
    })
  }) as unknown as typeof fetch

  const result = await requestComicEditorCritique({
    apiKey: 'sk-ant-test',
    request: 'Judge this.',
    maxRetries: 1,
    fetchImpl,
    sleep: async (ms) => {
      delays.push(ms)
    },
  })

  assert.equal(calls, 2)
  assert.deepEqual(delays, [30_000])
  assert.equal(result.critique.verdict, 'close')
})

test('does not retry prematurely when retry-after exceeds budget', async () => {
  let calls = 0
  const delays: number[] = []
  const fetchImpl = (async () => {
    calls += 1
    return jsonResponse(
      { error: { message: 'Rate limit window is 2 minutes' } },
      { status: 429, headers: { 'retry-after': '120' } },
    )
  }) as unknown as typeof fetch

  await assert.rejects(
    () =>
      requestComicEditorCritique({
        apiKey: 'sk-ant-test',
        request: 'Judge this.',
        maxRetries: 1,
        fetchImpl,
        sleep: async (ms) => {
          delays.push(ms)
        },
      }),
    (error: unknown) => {
      assert.equal((error as { statusCode?: number }).statusCode, 429)
      assert.equal(
        (error as { message?: string }).message,
        'Rate limit window is 2 minutes',
      )
      return true
    },
  )

  assert.equal(calls, 1)
  assert.deepEqual(delays, [])
})

test('retry helpers honor x-should-retry and retry-after budget', () => {
  assert.equal(
    shouldRetryAnthropicStatus(500, new Headers({ 'x-should-retry': 'false' })),
    false,
  )
  assert.equal(
    shouldRetryAnthropicStatus(400, new Headers({ 'x-should-retry': 'true' })),
    true,
  )
  assert.equal(shouldRetryAnthropicStatus(429, new Headers()), true)
  assert.equal(shouldRetryAnthropicStatus(400, new Headers()), false)

  assert.equal(retryDelayMs(new Headers({ 'retry-after': '2' })), 2000)
  assert.equal(retryDelayMs(new Headers({ 'retry-after': '30' })), 30_000)
  assert.equal(retryDelayMs(new Headers({ 'retry-after': '120' })), null)
  assert.equal(retryDelayMs(new Headers({ 'retry-after': '15' }), 10_000), null)
  assert.equal(retryDelayMs(new Headers({ 'retry-after-ms': '75' })), 75)
  assert.equal(
    retryDelayMs(new Headers({ 'retry-after-ms': '   ' }), 60_000, 500),
    500,
  )
  assert.equal(retryDelayMs(new Headers(), 60_000, 500), 500)
})
