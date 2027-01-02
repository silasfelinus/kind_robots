// /utils/scripts/verifyTextProviderService.ts
//
// Regression guard for text-generation/t-002: the shared mechanics extracted
// from the three chat streaming routes (server/api/chats/{openai,anthropic,
// ollama}/stream.post.ts) into server/utils/textProviderService.ts. Covers
// the pure, DB-free helpers directly -- provider-key precedence, auth-header
// construction per Server.authType, the mana refId shape, and error
// status-code extraction. `resolveOptionalTextServer` (the one function that
// touches Prisma via serverResolver) is intentionally not exercised here;
// server resolution itself is already covered by serverResolver's own
// callers/tests -- this guard is about the mechanics that moved, not
// re-testing Prisma access.
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { EventEmitter } from 'node:events'
import type { H3Event } from 'h3'
import { clampInt } from '../../server/utils/requestValues'
import {
  assertProviderApiKey,
  attachPrematureCloseAbort,
  buildChatRefId,
  buildCloudProviderAuthHeaders,
  buildTextServerAuthHeaders,
  getErrorStatusCode,
  getRuntimeAnthropicKey,
  getRuntimeOpenAiKey,
  isPrematureDisconnect,
  normalizeBotCafeMessages,
  normalizeChatMessages,
  readJsonWithSizeCap,
  readUpstreamErrorDetail,
  relayUpstreamMeteredStream,
  resolveApiKeyPrecedence,
  sendMeteredStream,
} from '../../server/utils/textProviderService'

let failures = 0

function check(label: string, fn: () => void): void {
  try {
    fn()
    console.log(`ok - ${label}`)
  } catch (error) {
    failures += 1
    console.error(`FAIL - ${label}`)
    console.error(error instanceof Error ? error.message : error)
  }
}

// -- resolveApiKeyPrecedence -------------------------------------------------

check('userApiKey wins over server and runtime keys', () => {
  assert.equal(
    resolveApiKeyPrecedence({
      userApiKey: 'sk-user',
      serverApiKey: 'sk-server',
      runtimeApiKey: 'sk-runtime',
    }),
    'sk-user',
  )
})

check('serverApiKey wins over runtime key when no userApiKey', () => {
  assert.equal(
    resolveApiKeyPrecedence({
      serverApiKey: 'sk-server',
      runtimeApiKey: 'sk-runtime',
    }),
    'sk-server',
  )
})

check('runtimeApiKey is the last fallback', () => {
  assert.equal(
    resolveApiKeyPrecedence({ runtimeApiKey: 'sk-runtime' }),
    'sk-runtime',
  )
})

check('all-empty precedence resolves to an empty string, not throwing', () => {
  assert.equal(resolveApiKeyPrecedence({}), '')
})

check('a "Bearer " prefix on a stored key is stripped', () => {
  assert.equal(
    resolveApiKeyPrecedence({ serverApiKey: 'Bearer sk-server' }),
    'sk-server',
  )
})

check('whitespace-only keys are treated as absent', () => {
  assert.equal(
    resolveApiKeyPrecedence({
      userApiKey: '   ',
      serverApiKey: 'sk-server',
    }),
    'sk-server',
  )
})

// -- buildTextServerAuthHeaders ----------------------------------------------

check('NONE authType omits Authorization, keeps Content-Type', () => {
  const headers = buildTextServerAuthHeaders({
    apiKey: 'secret',
    authType: 'NONE',
  }) as Record<string, string>

  assert.equal(headers['Content-Type'], 'application/json')
  assert.equal('Authorization' in headers, false)
})

check('no apiKey at all omits Authorization', () => {
  const headers = buildTextServerAuthHeaders({
    authType: 'BEARER',
  }) as Record<string, string>

  assert.equal('Authorization' in headers, false)
})

check('BEARER authType sets a "Bearer <token>" Authorization header', () => {
  const headers = buildTextServerAuthHeaders({
    apiKey: 'secret-token',
    authType: 'BEARER',
  }) as Record<string, string>

  assert.equal(headers.Authorization, 'Bearer secret-token')
})

check(
  'BEARER authType does not double-prefix an already-prefixed token',
  () => {
    const headers = buildTextServerAuthHeaders({
      apiKey: 'Bearer secret-token',
      authType: 'BEARER',
    }) as Record<string, string>

    assert.equal(headers.Authorization, 'Bearer secret-token')
  },
)

check('HEADER authType uses the custom apiKeyName', () => {
  const headers = buildTextServerAuthHeaders({
    apiKey: 'secret-token',
    apiKeyName: 'X-Custom-Key',
    authType: 'HEADER',
  }) as Record<string, string>

  assert.equal(headers['X-Custom-Key'], 'secret-token')
})

check('API_KEY authType defaults to X-API-Key when apiKeyName is unset', () => {
  const headers = buildTextServerAuthHeaders({
    apiKey: 'secret-token',
    authType: 'API_KEY',
  }) as Record<string, string>

  assert.equal(headers['X-API-Key'], 'secret-token')
})

// -- buildCloudProviderAuthHeaders ---------------------------------------------
// text-generation/t-008: the shared dialect switch behind both the legacy
// chats/openai + chats/anthropic streaming routes' fetch headers and
// generate/text.post.ts's buildUpstreamAuth for those same two providers.

check('openai dialect sets a Bearer Authorization header', () => {
  const headers = buildCloudProviderAuthHeaders('openai', 'sk-real-key')

  assert.equal(headers['Content-Type'], 'application/json')
  assert.equal(headers.Authorization, 'Bearer sk-real-key')
  assert.equal('x-api-key' in headers, false)
})

check(
  'openai dialect does not double-prefix an already-Bearer-prefixed key',
  () => {
    const headers = buildCloudProviderAuthHeaders(
      'openai',
      'Bearer sk-real-key',
    )

    assert.equal(headers.Authorization, 'Bearer sk-real-key')
  },
)

check(
  'anthropic dialect sets x-api-key and a pinned anthropic-version, no Authorization',
  () => {
    const headers = buildCloudProviderAuthHeaders('anthropic', 'sk-ant-key')

    assert.equal(headers['Content-Type'], 'application/json')
    assert.equal(headers['x-api-key'], 'sk-ant-key')
    assert.equal(headers['anthropic-version'], '2023-06-01')
    assert.equal('Authorization' in headers, false)
  },
)

// -- getRuntimeOpenAiKey / getRuntimeAnthropicKey ------------------------------

check('getRuntimeOpenAiKey prefers runtimeConfig over the env var', () => {
  const prevEnv = process.env.OPENAI_API_KEY
  process.env.OPENAI_API_KEY = 'sk-env'

  try {
    assert.equal(
      getRuntimeOpenAiKey({ openaiApiKey: 'sk-config' } as never),
      'sk-config',
    )
  } finally {
    if (prevEnv === undefined) delete process.env.OPENAI_API_KEY
    else process.env.OPENAI_API_KEY = prevEnv
  }
})

check('getRuntimeOpenAiKey falls back to OPENAI_API_KEY and trims it', () => {
  const prevEnv = process.env.OPENAI_API_KEY
  process.env.OPENAI_API_KEY = '  sk-env  '

  try {
    assert.equal(getRuntimeOpenAiKey({} as never), 'sk-env')
  } finally {
    if (prevEnv === undefined) delete process.env.OPENAI_API_KEY
    else process.env.OPENAI_API_KEY = prevEnv
  }
})

check(
  'getRuntimeAnthropicKey falls back to CLAUDE_API_KEY when ANTHROPIC_API_KEY is unset',
  () => {
    const prevAnthropic = process.env.ANTHROPIC_API_KEY
    const prevClaude = process.env.CLAUDE_API_KEY
    delete process.env.ANTHROPIC_API_KEY
    process.env.CLAUDE_API_KEY = 'sk-ant-claude-env'

    try {
      assert.equal(getRuntimeAnthropicKey({} as never), 'sk-ant-claude-env')
    } finally {
      if (prevAnthropic === undefined) delete process.env.ANTHROPIC_API_KEY
      else process.env.ANTHROPIC_API_KEY = prevAnthropic
      if (prevClaude === undefined) delete process.env.CLAUDE_API_KEY
      else process.env.CLAUDE_API_KEY = prevClaude
    }
  },
)

// -- buildChatRefId -----------------------------------------------------------

check('a chatId produces a chat-scoped refId', () => {
  assert.equal(buildChatRefId('openai', 42), 'chat:42')
})

check('no chatId produces a provider-labeled synthetic refId', () => {
  const refId = buildChatRefId('ollama', null)

  assert.match(refId, /^ollama:\d+$/)
})

// -- assertProviderApiKey ------------------------------------------------------

check(
  'missing apiKey throws a 500 with a "no ... key configured" message',
  () => {
    assert.throws(
      () =>
        assertProviderApiKey({
          apiKey: '',
          providerLabel: 'OpenAI',
        }),
      (error: unknown) =>
        error instanceof Error &&
        (error as { statusCode?: number }).statusCode === 500 &&
        /no openai api key is configured/i.test(error.message),
    )
  },
)

check('an apiKey matching the expected prefix does not throw', () => {
  assertProviderApiKey({
    apiKey: 'sk-real-key',
    providerLabel: 'OpenAI',
    expectedPrefix: 'sk-',
  })
})

check('an apiKey NOT matching the expected prefix throws a 500', () => {
  assert.throws(
    () =>
      assertProviderApiKey({
        apiKey: 'app-authorization-key',
        providerLabel: 'Anthropic',
        expectedPrefix: 'sk-ant-',
      }),
    (error: unknown) =>
      error instanceof Error &&
      (error as { statusCode?: number }).statusCode === 500,
  )
})

check('no expectedPrefix skips the shape check entirely', () => {
  assertProviderApiKey({
    apiKey: 'whatever-a-custom-server-issues',
    providerLabel: 'OpenAI-compatible',
  })
})

// -- getErrorStatusCode --------------------------------------------------------

check(
  'an error-like object with a numeric statusCode is passed through',
  () => {
    assert.equal(getErrorStatusCode({ statusCode: 402 }), 402)
  },
)

check('a plain Error without statusCode defaults to 500', () => {
  assert.equal(getErrorStatusCode(new Error('boom')), 500)
})

check('a non-object thrown value defaults to 500', () => {
  assert.equal(getErrorStatusCode('boom'), 500)
})

async function checkAsync(
  label: string,
  fn: () => Promise<void>,
): Promise<void> {
  try {
    await fn()
    console.log(`ok - ${label}`)
  } catch (error) {
    failures += 1
    console.error(`FAIL - ${label}`)
    console.error(error instanceof Error ? error.message : error)
  }
}

function createFakeStreamEvent() {
  const resEmitter = new EventEmitter()
  const chunks: string[] = []
  const headers: Record<string, string> = {}
  const res = Object.assign(resEmitter, {
    writableEnded: false,
    destroyed: false,
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value
    },
    write(chunk: Uint8Array | string) {
      chunks.push(
        typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8'),
      )
      return true
    },
    end() {
      this.writableEnded = true
      resEmitter.emit('close')
      return this
    },
  })

  return {
    event: { node: { req: new EventEmitter(), res } } as unknown as H3Event,
    res,
    chunks,
    headers,
  }
}

// -- clampInt (rounded and truncated callers) ---------------------------------

check('clampInt preserves rounding when callers round before clamping', () => {
  assert.equal(clampInt(Math.round(Number(2.9)), 10, 1, 10), 3)
  assert.equal(clampInt(Math.round(Number(undefined)), 10, 1, 10), 10)
  assert.equal(clampInt(Math.round(Number(999.6)), 1200, 300, 4000), 1000)
})

// -- normalizeChatMessages / normalizeBotCafeMessages -------------------------

check('normalizeChatMessages keeps only valid role/string messages', () => {
  assert.deepEqual(
    normalizeChatMessages([
      { role: 'system', content: 'be kind' },
      { role: 'tool', content: 'ignore' },
      { role: 'user', content: 42 },
      null,
      { role: 'assistant', content: 'hello', extra: true },
    ]),
    [
      { role: 'system', content: 'be kind' },
      { role: 'assistant', content: 'hello' },
    ],
  )
  assert.deepEqual(normalizeChatMessages('not-an-array'), [])
})

check(
  'normalizeBotCafeMessages falls back to system/prompt when messages absent',
  () => {
    assert.deepEqual(
      normalizeBotCafeMessages({ system: 'sys', prompt: 'hi' }),
      [
        { role: 'system', content: 'sys' },
        { role: 'user', content: 'hi' },
      ],
    )
    assert.deepEqual(
      normalizeBotCafeMessages({
        messages: [{ role: 'invalid', content: 'x' }],
        prompt: 'ignored-when-messages-non-empty',
      }),
      [],
    )
  },
)

// -- attachPrematureCloseAbort / isPrematureDisconnect ------------------------

check('attachPrematureCloseAbort aborts only on premature res close', () => {
  const { event, res } = createFakeStreamEvent()
  const controller = new AbortController()
  const detach = attachPrematureCloseAbort(event, controller)

  res.writableEnded = true
  res.emit('close')
  assert.equal(controller.signal.aborted, false)
  assert.equal(isPrematureDisconnect(event, controller), false)

  res.writableEnded = false
  res.emit('close')
  assert.equal(controller.signal.aborted, true)
  assert.equal(isPrematureDisconnect(event, controller), false)

  res.destroyed = true
  assert.equal(isPrematureDisconnect(event, controller), true)

  detach()
  assert.equal(res.listenerCount('close'), 0)
})

// -- sendMeteredStream & readJsonWithSizeCap ----------------------------------

async function runAsyncChecks(): Promise<void> {
  await checkAsync(
    'sendMeteredStream relays chunks, commits mana, writes trailer, and settles',
    async () => {
      const { event, res, chunks } = createFakeStreamEvent()
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('data: {"ok":true}\n\n'))
          controller.close()
        },
      })
      let committed = 0

      await sendMeteredStream(event, body, 'test', async () => {
        committed += 1
        return { balance: 99, charged: 1, free: false }
      })

      assert.equal(committed, 1)
      assert.equal(res.writableEnded, true)
      assert.equal(res.listenerCount('close'), 0)
      assert.ok(chunks.join('').includes('event: mana'))
    },
  )

  await checkAsync(
    'sendMeteredStream skips billing when client disconnects mid-stream',
    async () => {
      const { event, res, chunks } = createFakeStreamEvent()
      const abortController = new AbortController()
      let committed = 0

      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('data: first\n\n'))
          setTimeout(() => {
            res.destroyed = true
            res.emit('close')
          }, 10)
        },
      })

      await sendMeteredStream(
        event,
        body,
        'test',
        async () => {
          committed += 1
          return { balance: 99, charged: 1, free: false }
        },
        { abortController, idleTimeoutMs: 500 },
      )

      assert.equal(abortController.signal.aborted, true)
      assert.equal(committed, 0)
      assert.equal(chunks.join('').includes('event: mana'), false)
      assert.equal(chunks.join('').includes('event: error'), false)
      assert.equal(res.listenerCount('close'), 0)
    },
  )

  await checkAsync(
    'readJsonWithSizeCap throws 502 on non-JSON upstream body',
    async () => {
      const response = new Response('<html>502 Bad Gateway</html>', {
        status: 200,
      })

      await assert.rejects(
        () => readJsonWithSizeCap(response),
        (error: unknown) =>
          typeof error === 'object' &&
          error !== null &&
          (error as { statusCode?: number }).statusCode === 502,
      )
    },
  )

  await checkAsync(
    'readJsonWithSizeCap throws 504 when upstream stalls past idleTimeoutMs',
    async () => {
      const abortController = new AbortController()
      const stalledBody = new ReadableStream<Uint8Array>({
        start() {
          // Intentionally never enqueues or closes.
        },
      })
      const response = new Response(stalledBody, { status: 200 })

      await assert.rejects(
        () =>
          readJsonWithSizeCap(response, 1024, {
            idleTimeoutMs: 25,
            abortController,
          }),
        (error: unknown) =>
          typeof error === 'object' &&
          error !== null &&
          (error as { statusCode?: number }).statusCode === 504,
      )
      assert.equal(abortController.signal.aborted, true)
    },
  )

  await checkAsync(
    'readUpstreamErrorDetail parses JSON errors and falls back on HTML',
    async () => {
      const jsonErr = new Response(
        JSON.stringify({ error: { message: 'rate limit exceeded' } }),
        { status: 429 },
      )
      assert.equal(
        await readUpstreamErrorDetail(jsonErr),
        'rate limit exceeded',
      )

      const htmlErr = new Response('<html>Bad Gateway</html>', { status: 502 })
      assert.equal(
        await readUpstreamErrorDetail(htmlErr),
        '<html>Bad Gateway</html>',
      )
    },
  )

  await checkAsync(
    'relayUpstreamMeteredStream sets headers and relays successful stream',
    async () => {
      const { event, chunks, headers } = createFakeStreamEvent()
      const abortController = new AbortController()
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('data: ok\n\n'))
          controller.close()
        },
      })
      const upstream = new Response(body, { status: 200 })

      await relayUpstreamMeteredStream({
        event,
        upstream,
        contentType: 'text/event-stream',
        providerName: 'OpenAI',
        logLabel: 'openai',
        abortController,
        commit: async () => ({ balance: 42, charged: 1, free: false }),
      })

      assert.equal(headers['content-type'], 'text/event-stream')
      assert.ok(chunks.join('').includes('data: ok'))
      assert.ok(chunks.join('').includes('event: mana'))
    },
  )

  await checkAsync(
    'relayUpstreamMeteredStream throws provider-labeled error on upstream failure',
    async () => {
      const { event } = createFakeStreamEvent()
      const abortController = new AbortController()
      const upstream = new Response(
        JSON.stringify({ error: { message: 'overloaded' } }),
        { status: 503, statusText: 'Service Unavailable' },
      )

      await assert.rejects(
        () =>
          relayUpstreamMeteredStream({
            event,
            upstream,
            contentType: 'text/event-stream',
            providerName: 'Anthropic',
            logLabel: 'anthropic',
            abortController,
            commit: async () => ({ balance: 0, charged: 0, free: true }),
          }),
        (error: unknown) =>
          typeof error === 'object' &&
          error !== null &&
          (error as { statusCode?: number }).statusCode === 503 &&
          String((error as { message?: string }).message).includes(
            'Anthropic stream failed: Service Unavailable. overloaded',
          ),
      )
    },
  )

  if (failures > 0) {
    console.error(`\n${failures} failure(s).`)
    process.exitCode = 1
  } else {
    console.log('\nAll text-provider-service self-tests passed.')
  }
}

runAsyncChecks().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
