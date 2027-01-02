import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { loadModule, serveRoutes } from './helpers/animatorSceneServer'

const require = createRequire(import.meta.url)
const { createPinia, setActivePinia } =
  require('pinia') as typeof import('pinia')
const { reactive } = require('vue') as typeof import('vue')

type FetchCall = {
  url: string
  method: string
  body: Record<string, unknown> | null
  retries?: number
  timeout?: number
}

type MockFetchReply = {
  success: boolean
  data?: unknown
  message?: string
  status?: number
}

const prismaClientStub = [
  'export const Prisma = {',
  '  PrismaClientKnownRequestError: class extends Error {},',
  '}',
].join('\n')

async function createPromptStoreFixture(
  responder: (call: FetchCall) => MockFetchReply,
) {
  const calls: FetchCall[] = []
  const errors: string[] = []
  const user = reactive({
    userId: 7,
    authenticatedUserId: 7,
    isAdmin: false,
    token: 'test-token',
    ensureRealUser: async () => ({ success: true, message: 'ok' }),
  })

  Object.assign(globalThis, {
    promptContractFixture: {
      user,
      handleError: (_error: unknown, context: string) => {
        errors.push(context)
      },
      fetch: async (
        url: string,
        options: RequestInit = {},
        retries?: number,
        timeout?: number,
      ) => {
        const call: FetchCall = {
          url,
          method: options.method ?? 'GET',
          body: options.body ? JSON.parse(String(options.body)) : null,
          retries,
          timeout,
        }
        calls.push(call)
        return responder(call)
      },
    },
  })

  const stubs = {
    userStore:
      'export const useUserStore = () => globalThis.promptContractFixture.user',
    dreamStore:
      'export const useDreamStore = () => ({ createDream: async () => ({ success: true }) })',
    utils: [
      'export const performFetch = (...args) => globalThis.promptContractFixture.fetch(...args)',
      'export const handleError = (...args) => globalThis.promptContractFixture.handleError(...args)',
    ].join('\n'),
    snapshotLoader: [
      'export const loadSnapshot = async () => []',
      'export const markSnapshotActive = () => {}',
    ].join('\n'),
    safeStorage: [
      'export const safeGetLocalStorage = () => null',
      'export const safeParseArray = () => []',
      'export const safeParseObject = (_raw, fallback) => fallback',
      'export const safeRemoveLocalStorage = () => {}',
      'export const safeSetLocalStorage = () => {}',
    ].join('\n'),
  }

  setActivePinia(createPinia())
  const mod = await loadModule<typeof import('../stores/promptStore')>(
    'stores/promptStore.ts',
    stubs,
  )

  return {
    calls,
    errors,
    store: mod.usePromptStore(),
  }
}

test('promptStore routes completions through /api/generate/text and retires generateFields', async () => {
  const { store, calls } = await createPromptStoreFixture((call) => {
    if (call.url === '/api/generate/text') {
      return {
        success: true,
        data: { text: 'A luminous clockwork moth perched on a teacup.' },
      }
    }
    return { success: false, message: `Unexpected ${call.url}` }
  })

  assert.equal('generateFields' in store, false)

  const completed = await store.streamPromptCompletion('  Describe a moth  ')
  assert.equal(completed, 'A luminous clockwork moth perched on a teacup.')
  assert.equal(store.streamedText, completed)
  assert.equal(store.isStreaming, false)
  assert.equal(calls.length, 1)
  assert.equal(calls[0]!.url, '/api/generate/text')
  assert.equal(calls[0]!.method, 'POST')
  assert.deepEqual(calls[0]!.body, {
    prompt: 'Describe a moth',
    stream: false,
  })

  store.promptField = 'tin robot gardening'
  const variation = await store.generateVariation()
  assert.equal(variation.success, true)
  assert.equal(
    variation.data,
    'A luminous clockwork moth perched on a teacup.',
  )
  assert.equal(store.promptField, variation.data)
  assert.equal(calls.length, 2)
  assert.equal(calls[1]!.url, '/api/generate/text')
})

test('promptStore.streamPromptCompletion handles failures without storing text', async () => {
  const { store, errors } = await createPromptStoreFixture(() => ({
    success: false,
    status: 502,
    message: 'Upstream text service unavailable',
  }))

  const result = await store.streamPromptCompletion('Write a reward')
  assert.equal(result, '')
  assert.equal(store.streamedText, '')
  assert.equal(store.isStreaming, false)
  assert.equal(store.lastError, 'Upstream text service unavailable')
  assert.deepEqual(errors, ['streaming prompt completion'])
})

test('GET /api/prompts enforces bounded take and skip defaults and caps', async () => {
  const recordedQueries: Array<Record<string, unknown>> = []

  Object.assign(globalThis, {
    promptsListFixture: {
      findMany: async (args: Record<string, unknown>) => {
        recordedQueries.push(args)
        return [{ id: 12, prompt: 'starlit greenhouse' }]
      },
    },
  })

  const stubs = {
    client: prismaClientStub,
    prisma:
      'export default { prompt: { findMany: (args) => globalThis.promptsListFixture.findMany(args) } }',
    authGuard: 'export const getOptionalApiUser = async () => null',
    contentAccess:
      'export const visibilityWhere = async () => ({ isPublic: true, isMature: false })',
  }

  const server = await serveRoutes(
    [['get', '/api/prompts', 'server/api/prompts/index.get.ts']],
    stubs,
  )

  try {
    const defaultRes = await fetch(`${server.base}/api/prompts`)
    assert.equal(defaultRes.status, 200)
    const defaultJson = (await defaultRes.json()) as {
      success: boolean
      data: unknown[]
      meta: { take: number; skip: number }
    }
    assert.equal(defaultJson.success, true)
    assert.deepEqual(defaultJson.meta, { take: 100, skip: 0 })
    assert.equal(recordedQueries[0]!.take, 100)
    assert.equal(recordedQueries[0]!.skip, 0)
    assert.deepEqual(recordedQueries[0]!.orderBy, { id: 'desc' })

    const pagedRes = await fetch(`${server.base}/api/prompts?take=25&skip=10`)
    assert.equal(pagedRes.status, 200)
    assert.equal(recordedQueries[1]!.take, 25)
    assert.equal(recordedQueries[1]!.skip, 10)

    const cappedRes = await fetch(
      `${server.base}/api/prompts?take=9999&skip=999999`,
    )
    assert.equal(cappedRes.status, 200)
    assert.equal(recordedQueries[2]!.take, 250)
    assert.equal(recordedQueries[2]!.skip, 100_000)

    const invalidRes = await fetch(`${server.base}/api/prompts?take=0&skip=-5`)
    assert.equal(invalidRes.status, 200)
    assert.equal(recordedQueries[3]!.take, 100)
    assert.equal(recordedQueries[3]!.skip, 0)
  } finally {
    server.close()
  }
})

test('POST /api/prompts/generate returns standard error envelope on all failure paths', async () => {
  type PromptFixture = {
    id: number
    userId: number
    prompt: string
    artPrompt: string | null
    isPublic: boolean
    isMature: boolean
    imagePath: string | null
  }

  type GenerateScenario = {
    auth: {
      isValid: boolean
      user: { id: number; Role?: string } | null
      kind?: string
    }
    prompt: PromptFixture | null
    safeFetchImpl: () => Promise<{
      ok: boolean
      status: number
      json: () => Promise<unknown>
    }>
  }

  const scenario: GenerateScenario = {
    auth: { isValid: false, user: null },
    prompt: null,
    safeFetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ images: [] }),
    }),
  }

  Object.assign(globalThis, {
    promptGenerateFixture: {
      getScenario: () => scenario,
    },
  })

  const stubs = {
    client: prismaClientStub,
    validateKey:
      'export const validateApiKey = async () => globalThis.promptGenerateFixture.getScenario().auth',
    prisma: [
      'export default {',
      '  prompt: {',
      '    findUnique: async () => globalThis.promptGenerateFixture.getScenario().prompt,',
      '    update: async () => ({}),',
      '  },',
      '  artImage: {',
      '    create: async () => ({ id: 99 }),',
      '  },',
      '}',
    ].join('\n'),
    serverResolver: [
      'export const resolveServer = async () => ({ id: 3, title: "RenderBox" })',
      'export const getServerEndpoint = () => "http://renderbox.local/sdapi/v1/txt2img"',
    ].join('\n'),
    safeFetch:
      'export const safeFetch = () => globalThis.promptGenerateFixture.getScenario().safeFetchImpl()',
    karma: 'export const awardKarma = async () => {}',
    authUser: 'export const userIsAdmin = (user) => user?.Role === "ADMIN"',
    generatedArtCollections:
      'export const attachCompletedArtImageToCollections = async () => {}',
  }

  const server = await serveRoutes(
    [['post', '/api/prompts/generate', 'server/api/prompts/generate.post.ts']],
    stubs,
  )

  async function postGenerate(body: unknown) {
    const res = await fetch(`${server.base}/api/prompts/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    return {
      status: res.status,
      json: (await res.json()) as Record<string, unknown>,
    }
  }

  try {
    const unauth = await postGenerate({ promptId: 1 })
    assert.equal(unauth.status, 401)
    assert.equal(unauth.json.success, false)
    assert.equal(unauth.json.statusCode, 401)
    assert.equal(unauth.json.message, 'Unauthorized')
    assert.equal('error' in unauth.json, false)

    scenario.auth = {
      isValid: true,
      user: { id: 7, Role: 'USER' },
      kind: 'user',
    }
    const badBody = await postGenerate({
      prompt: {},
      fieldsToUpgrade: ['prompt'],
    })
    assert.equal(badBody.status, 400)
    assert.equal(badBody.json.success, false)
    assert.equal(badBody.json.statusCode, 400)
    assert.equal(badBody.json.message, 'promptId is required')
    assert.equal('error' in badBody.json, false)

    const missing = await postGenerate({ promptId: 404 })
    assert.equal(missing.status, 404)
    assert.equal(missing.json.success, false)
    assert.equal(missing.json.statusCode, 404)
    assert.equal(missing.json.message, 'Prompt not found')
    assert.equal('error' in missing.json, false)

    scenario.prompt = {
      id: 10,
      userId: 99,
      prompt: 'rainbow owl',
      artPrompt: null,
      isPublic: true,
      isMature: false,
      imagePath: null,
    }
    const forbidden = await postGenerate({ promptId: 10 })
    assert.equal(forbidden.status, 403)
    assert.equal(forbidden.json.success, false)
    assert.equal(forbidden.json.statusCode, 403)
    assert.equal(
      forbidden.json.message,
      'You do not have permission to generate art for this prompt.',
    )
    assert.equal('error' in forbidden.json, false)

    scenario.prompt.userId = 7
    scenario.safeFetchImpl = async () => ({
      ok: false,
      status: 503,
      json: async () => ({}),
    })
    const upstreamFail = await postGenerate({ promptId: 10 })
    assert.equal(upstreamFail.status, 502)
    assert.equal(upstreamFail.json.success, false)
    assert.equal(upstreamFail.json.statusCode, 502)
    assert.equal(upstreamFail.json.message, 'Server responded 503')
    assert.equal('error' in upstreamFail.json, false)

    scenario.safeFetchImpl = async () => ({
      ok: true,
      status: 200,
      json: async () => ({ images: [] }),
    })
    const noImage = await postGenerate({ promptId: 10 })
    assert.equal(noImage.status, 502)
    assert.equal(noImage.json.success, false)
    assert.equal(noImage.json.statusCode, 502)
    assert.equal(noImage.json.message, 'No image returned from server')
    assert.equal('error' in noImage.json, false)
  } finally {
    server.close()
  }
})
