import assert from 'node:assert/strict'
import dns from 'node:dns'
import { test } from 'node:test'
import { callBrainstormProvider } from '../server/utils/brainstorm/brainstormProvider'
import { callSuggestProvider } from '../server/utils/suggest/suggestProviders'

function getStatusCode(error: unknown): number | undefined {
  return typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    typeof (error as { statusCode: unknown }).statusCode === 'number'
    ? (error as { statusCode: number }).statusCode
    : undefined
}

async function withStubbedNetwork(
  fetchImpl: typeof fetch,
  run: () => Promise<void>,
): Promise<void> {
  const originalFetch = globalThis.fetch
  const originalLookup = dns.promises.lookup

  globalThis.fetch = fetchImpl
  dns.promises.lookup = (async () => [
    { address: '198.51.100.10', family: 4 },
  ]) as unknown as typeof dns.promises.lookup

  try {
    await run()
  } finally {
    globalThis.fetch = originalFetch
    dns.promises.lookup = originalLookup
  }
}

function createAbortError(): Error {
  const error = new Error('Aborted')
  error.name = 'AbortError'
  return error
}

function createAbortAwareHangingFetch(
  onSignal: (signal: AbortSignal | undefined) => void,
): typeof fetch {
  return ((_input: RequestInfo | URL, init?: RequestInit) => {
    const signal = init?.signal ?? undefined
    onSignal(signal)
    return new Promise<Response>((_resolve, reject) => {
      if (signal?.aborted) {
        reject(signal.reason ?? createAbortError())
        return
      }
      signal?.addEventListener(
        'abort',
        () => {
          reject(signal.reason ?? createAbortError())
        },
        { once: true },
      )
    })
  }) as typeof fetch
}

function createHangingBodyResponse(): Response {
  const stream = new ReadableStream<Uint8Array>({
    start() {},
  })
  return new Response(stream, {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

test(
  'callSuggestProvider (anthropic) aborts stalled upstream fetch with 504',
  { timeout: 5_000 },
  async () => {
    const observed: { signal?: AbortSignal } = {}
    const startedAt = Date.now()

    await withStubbedNetwork(
      createAbortAwareHangingFetch((signal) => {
        observed.signal = signal
      }),
      async () => {
        await assert.rejects(
          () =>
            callSuggestProvider('sys', 'user', {
              provider: 'anthropic',
              model: 'claude-sonnet-5',
              apiKey: 'sk-ant-test',
              timeoutMs: 30,
            }),
          (error: unknown) =>
            getStatusCode(error) === 504 &&
            /timed out/i.test(String((error as Error).message)),
        )
      },
    )

    assert.ok(Date.now() - startedAt < 5_000)
    assert.ok(observed.signal, 'expected fetch to receive an AbortSignal')
    assert.equal(observed.signal?.aborted, true)
  },
)

test(
  'callSuggestProvider (anthropic) aborts stalled response body with 504',
  { timeout: 5_000 },
  async () => {
    const observed: { signal?: AbortSignal } = {}
    const startedAt = Date.now()

    await withStubbedNetwork(
      (async (_input: RequestInfo | URL, init?: RequestInit) => {
        observed.signal = init?.signal ?? undefined
        return createHangingBodyResponse()
      }) as typeof fetch,
      async () => {
        await assert.rejects(
          () =>
            callSuggestProvider('sys', 'user', {
              provider: 'anthropic',
              model: 'claude-sonnet-5',
              apiKey: 'sk-ant-test',
              timeoutMs: 30,
            }),
          (error: unknown) =>
            getStatusCode(error) === 504 &&
            /idle/i.test(String((error as Error).message)),
        )
      },
    )

    assert.ok(Date.now() - startedAt < 5_000)
    assert.ok(observed.signal, 'expected fetch to receive an AbortSignal')
    assert.equal(observed.signal?.aborted, true)
  },
)

test('callSuggestProvider (anthropic) returns trimmed text on success', async () => {
  await withStubbedNetwork(
    (async () =>
      new Response(
        JSON.stringify({
          content: [{ type: 'text', text: '  hello from claude  ' }],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )) as typeof fetch,
    async () => {
      const result = await callSuggestProvider('sys', 'user', {
        provider: 'anthropic',
        model: 'claude-sonnet-5',
        apiKey: 'sk-ant-test',
        timeoutMs: 500,
      })
      assert.equal(result, 'hello from claude')
    },
  )
})

test(
  'callSuggestProvider (anthropic) surfaces non-OK errors without awaiting stuck stream cancel',
  { timeout: 5_000 },
  async () => {
    const observed: { signal?: AbortSignal } = {}
    const startedAt = Date.now()

    await withStubbedNetwork(
      (async (_input: RequestInfo | URL, init?: RequestInit) => {
        observed.signal = init?.signal ?? undefined
        const stream = new ReadableStream<Uint8Array>({
          start() {},
          cancel() {
            return new Promise<void>(() => {})
          },
        })
        return new Response(stream, {
          status: 502,
          statusText: 'Bad Gateway',
        })
      }) as typeof fetch,
      async () => {
        await assert.rejects(
          () =>
            callSuggestProvider('sys', 'user', {
              provider: 'anthropic',
              model: 'claude-sonnet-5',
              apiKey: 'sk-ant-test',
              timeoutMs: 100,
            }),
          (error: unknown) => getStatusCode(error) === 502,
        )
      },
    )

    assert.ok(Date.now() - startedAt < 5_000)
    assert.ok(observed.signal, 'expected fetch to receive an AbortSignal')
    assert.equal(observed.signal?.aborted, true)
  },
)

test(
  'callBrainstormProvider (openai) aborts stalled upstream fetch with 504',
  { timeout: 5_000 },
  async () => {
    const observed: { signal?: AbortSignal } = {}
    const startedAt = Date.now()

    await withStubbedNetwork(
      createAbortAwareHangingFetch((signal) => {
        observed.signal = signal
      }),
      async () => {
        await assert.rejects(
          () =>
            callBrainstormProvider('sys', 'user', {
              provider: 'openai',
              model: 'gpt-4o-mini',
              apiKey: 'sk-openai-test',
              count: 2,
              timeoutMs: 30,
            }),
          (error: unknown) =>
            getStatusCode(error) === 504 &&
            /timed out/i.test(String((error as Error).message)),
        )
      },
    )

    assert.ok(Date.now() - startedAt < 5_000)
    assert.ok(observed.signal, 'expected fetch to receive an AbortSignal')
    assert.equal(observed.signal?.aborted, true)
  },
)

test(
  'callBrainstormProvider (openai) aborts stalled response body with 504',
  { timeout: 5_000 },
  async () => {
    const observed: { signal?: AbortSignal } = {}
    const startedAt = Date.now()

    await withStubbedNetwork(
      (async (_input: RequestInfo | URL, init?: RequestInit) => {
        observed.signal = init?.signal ?? undefined
        return createHangingBodyResponse()
      }) as typeof fetch,
      async () => {
        await assert.rejects(
          () =>
            callBrainstormProvider('sys', 'user', {
              provider: 'openai',
              model: 'gpt-4o-mini',
              apiKey: 'sk-openai-test',
              count: 2,
              timeoutMs: 30,
            }),
          (error: unknown) =>
            getStatusCode(error) === 504 &&
            /idle/i.test(String((error as Error).message)),
        )
      },
    )

    assert.ok(Date.now() - startedAt < 5_000)
    assert.ok(observed.signal, 'expected fetch to receive an AbortSignal')
    assert.equal(observed.signal?.aborted, true)
  },
)

test('callBrainstormProvider (openai) returns extracted response text and surfaces HTTP errors', async () => {
  await withStubbedNetwork(
    (async () =>
      new Response(JSON.stringify({ output_text: '{"candidates":[]}' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch,
    async () => {
      const result = await callBrainstormProvider('sys', 'user', {
        provider: 'openai',
        model: 'gpt-4o-mini',
        apiKey: 'sk-openai-test',
        count: 2,
        timeoutMs: 500,
      })
      assert.equal(result, '{"candidates":[]}')
    },
  )

  await withStubbedNetwork(
    (async () =>
      new Response(
        JSON.stringify({ error: { message: 'rate limit exceeded' } }),
        {
          status: 429,
          statusText: 'Too Many Requests',
          headers: { 'content-type': 'application/json' },
        },
      )) as typeof fetch,
    async () => {
      await assert.rejects(
        () =>
          callBrainstormProvider('sys', 'user', {
            provider: 'openai',
            model: 'gpt-4o-mini',
            apiKey: 'sk-openai-test',
            count: 2,
            timeoutMs: 500,
          }),
        (error: unknown) =>
          getStatusCode(error) === 429 &&
          /rate limit exceeded/i.test(String((error as Error).message)),
      )
    },
  )
})
