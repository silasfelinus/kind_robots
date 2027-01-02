import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { test } from 'node:test'
import { createEvent, type H3Event } from 'h3'
import {
  buildBotFieldGenerationPrompt,
  normalizeBotGenerationFields,
  parseBotFieldGenerationResponse,
} from '../stores/helpers/botFieldGeneration'
import {
  handleCharacterGenerateRequest,
  parseCharacterGenerateBody,
  parseGeneratedCharacterJson,
} from '../server/utils/characterGenerate'

function createJsonPostEvent(rawBody: string | undefined): {
  event: H3Event
  res: { statusCode: number }
} {
  const req = Object.assign(new EventEmitter(), {
    url: '/api/characters/generate',
    method: 'POST',
    headers:
      rawBody === undefined
        ? {}
        : {
            'content-type': 'application/json',
            'content-length': String(Buffer.byteLength(rawBody)),
          },
    socket: { remoteAddress: '127.0.0.1' },
  })

  if (rawBody !== undefined) {
    queueMicrotask(() => {
      req.emit('data', Buffer.from(rawBody))
      req.emit('end')
    })
  } else {
    queueMicrotask(() => {
      req.emit('end')
    })
  }

  const res = {
    statusCode: 200,
    headers: {} as Record<string, string | string[]>,
    setHeader(name: string, value: string | string[] | number) {
      this.headers[name.toLowerCase()] = Array.isArray(value)
        ? value.map(String)
        : String(value)
    },
    getHeader(name: string) {
      return this.headers[name.toLowerCase()]
    },
    end() {},
  }

  return { event: createEvent(req as never, res as never), res }
}

function getStatusCode(error: unknown): number | undefined {
  return typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    typeof (error as { statusCode: unknown }).statusCode === 'number'
    ? (error as { statusCode: number }).statusCode
    : undefined
}

function stubErrorHandler(error: unknown) {
  const statusCode = getStatusCode(error) ?? 400
  const message = error instanceof Error ? error.message : 'Unknown error'
  return { success: false, message, statusCode }
}

test(
  'normalizeBotGenerationFields filters non-text/unknown fields and deduplicates',
  () => {
    assert.deepEqual(
      normalizeBotGenerationFields([
        'name',
        'avatarImage',
        'userId',
        'tagline',
        'name',
        'prompt',
      ]),
      ['name', 'tagline', 'prompt'],
    )
  },
)

test(
  'buildBotFieldGenerationPrompt excludes sensitive fields and lists requested fields',
  () => {
    const { system, prompt } = buildBotFieldGenerationPrompt(
      {
        id: 42,
        userId: 99,
        apiKey: 'secret-token',
        name: 'Dotti',
        tagline: 'Tiny robot',
        theme: 'cyber-cafe',
      },
      ['tagline', 'personality'],
    )

    assert.match(system, /JSON object/i)
    assert.match(prompt, /Dotti/)
    assert.match(prompt, /cyber-cafe/)
    assert.match(prompt, /Fields to upgrade: tagline, personality/)
    assert.doesNotMatch(prompt, /secret-token/)
    assert.doesNotMatch(prompt, /userId/)
  },
)

test(
  'parseBotFieldGenerationResponse extracts only requested non-empty string fields',
  () => {
    const raw = [
      '```json',
      JSON.stringify({
        name: '  Dotti Prime  ',
        tagline: '',
        personality: 'Warm and inventive',
        userId: '999',
        avatarImage: 'https://evil.example/a.png',
        prompt: 123,
      }),
      '```',
    ].join('\n')

    assert.deepEqual(
      parseBotFieldGenerationResponse(raw, [
        'name',
        'tagline',
        'personality',
        'prompt',
      ]),
      {
        name: 'Dotti Prime',
        personality: 'Warm and inventive',
      },
    )

    const longName = 'A'.repeat(300)
    const clamped = parseBotFieldGenerationResponse(
      JSON.stringify({ name: longName }),
      ['name'],
    )
    assert.equal(clamped.name?.length, 256)

    assert.deepEqual(parseBotFieldGenerationResponse('[1, 2, 3]', ['name']), {})
    assert.deepEqual(parseBotFieldGenerationResponse('not json', ['name']), {})
  },
)

test(
  'parseCharacterGenerateBody rejects non-object, malformed, and prototype-key inputs with 400',
  () => {
    const badBodies: unknown[] = [
      undefined,
      null,
      'hello',
      123,
      true,
      [],
      {},
      { character: null, fieldsToUpgrade: ['name'] },
      { character: ['not-object'], fieldsToUpgrade: ['name'] },
      { character: { name: 'Pip' }, fieldsToUpgrade: 'name' },
      { character: { name: 'Pip' }, fieldsToUpgrade: [] },
      { character: { name: 'Pip', level: 5 }, fieldsToUpgrade: ['level'] },
      {
        character: { name: 'Pip' },
        fieldsToUpgrade: ['toString', '__proto__', 'constructor'],
      },
      {
        character: { name: 'Pip' },
        fieldsToUpgrade: ['name'],
        instructions: 42,
      },
    ]

    for (const input of badBodies) {
      assert.throws(
        () => parseCharacterGenerateBody(input),
        (error: unknown) => getStatusCode(error) === 400,
        `expected 400 for body: ${JSON.stringify(input)}`,
      )
    }
  },
)

test(
  'parseCharacterGenerateBody accepts valid payloads and deduplicates valid string fields',
  () => {
    const parsed = parseCharacterGenerateBody({
      character: {
        id: 7,
        name: 'Pip',
        backstory: 'Raised by clockwork owls.',
        level: 3,
      },
      fieldsToUpgrade: ['name', 'backstory', 'name', 'level', 'missing'],
      instructions: 'Keep it playful.',
    })

    assert.deepEqual(parsed.validFields, ['name', 'backstory'])
    assert.equal(parsed.characterId, 7)
    assert.equal(parsed.instructions, 'Keep it playful.')
  },
)

test('parseGeneratedCharacterJson validates parsed JSON shape', () => {
  assert.deepEqual(
    parseGeneratedCharacterJson('{"name":"Pip","backstory":"Bold"}'),
    { name: 'Pip', backstory: 'Bold' },
  )

  for (const bad of ['null', '[]', '{}', '{"name":""}', '{"name":123}']) {
    assert.throws(() => parseGeneratedCharacterJson(bad))
  }
})

test(
  'handleCharacterGenerateRequest returns HTTP 400 for empty or malformed bodies without calling auth',
  async () => {
    const malformedPayloads = [
      undefined,
      'null',
      '"just-a-string"',
      '42',
      '[]',
      '{"character":null,"fieldsToUpgrade":["name"]}',
      '{not-json',
    ]

    for (const payload of malformedPayloads) {
      let gateCalled = false
      const { event, res } = createJsonPostEvent(payload)
      const result = await handleCharacterGenerateRequest(event, {
        authAndTextGate: async () => {
          gateCalled = true
          return {
            cost: 1,
            free: false,
            commit: async () => ({ balance: 99 }),
          }
        },
        errorHandler: stubErrorHandler,
        getApiKey: () => undefined,
      })

      assert.equal(
        res.statusCode,
        400,
        `expected HTTP 400 for payload: ${String(payload)}`,
      )
      assert.equal(result.success, false)
      assert.equal(result.data, null)
      assert.equal(gateCalled, false)
    }
  },
)

test(
  'handleCharacterGenerateRequest commits mana and returns upgraded character on valid response',
  async () => {
    let committedRef = ''
    let capturedSource: { type: 'CHARACTER'; id: number } | null = null
    const { event, res } = createJsonPostEvent(
      JSON.stringify({
        character: { id: 12, name: 'Pip', backstory: 'Old story' },
        fieldsToUpgrade: ['backstory'],
      }),
    )

    const result = await handleCharacterGenerateRequest(event, {
      authAndTextGate: async (_ev, input) => {
        capturedSource = input.source
        return {
          cost: 5,
          free: false,
          commit: async (refId) => {
            committedRef = refId
            return { balance: 95 }
          },
        }
      },
      errorHandler: stubErrorHandler,
      getApiKey: () => 'sk-test-key',
      fetchFn: (async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    name: 'Pip',
                    backstory: 'Forged in a clockwork belfry.',
                  }),
                },
              },
            ],
          }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        )) as typeof fetch,
    })

    assert.equal(res.statusCode, 200)
    assert.equal(result.success, true)
    assert.deepEqual(capturedSource, { type: 'CHARACTER', id: 12 })
    assert.match(committedRef, /^character-generate:12:/)
    assert.deepEqual(result.data, {
      name: 'Pip',
      backstory: 'Forged in a clockwork belfry.',
    })
    assert.deepEqual(result.mana, { balance: 95, charged: 5, free: false })
  },
)
