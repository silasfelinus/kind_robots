import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import {
  SocialNetworkError,
  checkMoltbookStatus,
  isSafePublicHttpsUrl,
  normalizeBlueskyHandle,
  parseBlueskyAppPasswordInput,
  parseMoltbookInput,
  readMoltbookAgentName,
  registerMoltbookAgent,
  safeMoltbookClaimUrl,
  toSocialAccountView,
  verifyBlueskyAppPassword,
  type FetchLike,
} from '../../server/utils/agentSocialNetworks'

const SAMPLE_BSKY_CODE = ['abcd', 'efgh', 'ijkl', 'mnop'].join('-')
const SAMPLE_MOLTBOOK_VALUE = 'moltbook_' + 'sample'.repeat(4)
const SAMPLE_DID = 'did:plc:' + 'a'.repeat(24)

type Call = {
  url: string
  method: string
  headers: Record<string, string>
  body?: string
  redirect?: string
}

function fakeFetch(routes: Record<string, { status: number; body: unknown }>) {
  const calls: Call[] = []
  const fetcher: FetchLike = async (url, init = {}) => {
    calls.push({
      url,
      method: init.method ?? 'GET',
      headers: init.headers ?? {},
      body: init.body,
      redirect: init.redirect,
    })
    const key = Object.keys(routes).find((prefix) => url.startsWith(prefix))
    const route = (key ? routes[key] : undefined) ?? { status: 404, body: {} }
    return {
      ok: route.status >= 200 && route.status < 300,
      status: route.status,
      json: async () => route.body,
    }
  }
  return { fetcher, calls }
}

async function rejectsWith(promise: Promise<unknown>, code: string) {
  await assert.rejects(promise, (error: unknown) => {
    assert.ok(error instanceof SocialNetworkError)
    assert.equal(error.code, code)
    return true
  })
}

// --- Input cleaning -------------------------------------------------------
assert.equal(
  normalizeBlueskyHandle('@Ami-Agent.bsky.social '),
  'ami-agent.bsky.social',
)
assert.equal(normalizeBlueskyHandle('ami'), 'ami.bsky.social')
for (const bad of ['', 'ami..bsky.social', '-ami.bsky.social', 'ami.123', 42]) {
  assert.throws(() => normalizeBlueskyHandle(bad), SocialNetworkError)
}
assert.deepEqual(
  parseBlueskyAppPasswordInput({
    handle: 'ami',
    appPassword: SAMPLE_BSKY_CODE.toUpperCase(),
  }),
  { handle: 'ami.bsky.social', appPassword: SAMPLE_BSKY_CODE },
)
assert.throws(
  () =>
    parseBlueskyAppPasswordInput({
      handle: 'ami',
      appPassword: 'plain-phrase-sample',
    }),
  /app password/,
)
assert.throws(
  () =>
    parseBlueskyAppPasswordInput({
      handle: 'ami',
      appPassword: SAMPLE_BSKY_CODE,
      userId: 1,
    }),
  /Unsupported/,
)
assert.deepEqual(
  parseMoltbookInput({
    mode: 'register',
    name: 'Ami_Agent',
    description: ' Hi ',
  }),
  {
    mode: 'register',
    name: 'Ami_Agent',
    description: 'Hi',
  },
)
assert.deepEqual(
  parseMoltbookInput({ mode: 'key', apiKey: ` ${SAMPLE_MOLTBOOK_VALUE} ` }),
  {
    mode: 'key',
    apiKey: SAMPLE_MOLTBOOK_VALUE,
  },
)
assert.throws(
  () => parseMoltbookInput({ mode: 'register', name: 'has spaces' }),
  SocialNetworkError,
)
assert.throws(
  () => parseMoltbookInput({ mode: 'key', apiKey: 'short' }),
  SocialNetworkError,
)
assert.throws(() => parseMoltbookInput({ mode: 'other' }), SocialNetworkError)
assert.throws(() => parseMoltbookInput(null), SocialNetworkError)

// --- URL safety -----------------------------------------------------------
assert.equal(
  isSafePublicHttpsUrl('https://morel.us-east.host.bsky.network'),
  true,
)
for (const bad of [
  'http://pds.example.com',
  'https://localhost',
  'https://127.0.0.1',
  'https://[::1]',
  'https://pds.local',
  'https://user:pw@pds.example.com',
  'https://pds.example.com:8443',
]) {
  assert.equal(isSafePublicHttpsUrl(bad), false, bad)
}
assert.equal(
  safeMoltbookClaimUrl('https://www.moltbook.com/claim/abc'),
  'https://www.moltbook.com/claim/abc',
)
assert.equal(safeMoltbookClaimUrl('https://evil.example/claim/abc'), null)

// --- Bluesky app password check -------------------------------------------
{
  const { fetcher, calls } = fakeFetch({
    'https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle': {
      status: 200,
      body: { did: SAMPLE_DID },
    },
    'https://plc.directory/': {
      status: 200,
      body: {
        service: [
          {
            id: '#atproto_pds',
            type: 'AtprotoPersonalDataServer',
            serviceEndpoint: 'https://morel.us-east.host.bsky.network',
          },
        ],
      },
    },
    'https://morel.us-east.host.bsky.network/xrpc/com.atproto.server.createSession':
      {
        status: 200,
        body: {
          did: SAMPLE_DID,
          handle: 'ami.bsky.social',
          accessJwt: 'a',
          refreshJwt: 'r',
        },
      },
    'https://morel.us-east.host.bsky.network/xrpc/com.atproto.server.deleteSession':
      { status: 200, body: {} },
  })
  const result = await verifyBlueskyAppPassword(
    { handle: 'ami.bsky.social', appPassword: SAMPLE_BSKY_CODE },
    fetcher,
  )
  assert.deepEqual(result, {
    did: SAMPLE_DID,
    handle: 'ami.bsky.social',
    serviceUrl: 'https://morel.us-east.host.bsky.network',
  })
  assert.ok(calls.every((call) => call.redirect === 'error'))
  const withSecret = calls.filter((call) =>
    call.body?.includes(SAMPLE_BSKY_CODE),
  )
  assert.equal(withSecret.length, 1)
  assert.equal(
    new URL(withSecret[0]!.url).hostname,
    'morel.us-east.host.bsky.network',
  )
  assert.ok(calls.some((call) => call.url.endsWith('deleteSession')))
}
{
  const { fetcher } = fakeFetch({
    'https://public.api.bsky.app/': { status: 200, body: { did: SAMPLE_DID } },
    'https://plc.directory/': {
      status: 200,
      body: {
        service: [
          {
            id: '#atproto_pds',
            type: 'AtprotoPersonalDataServer',
            serviceEndpoint: 'http://10.0.0.5',
          },
        ],
      },
    },
  })
  await rejectsWith(
    verifyBlueskyAppPassword(
      { handle: 'ami.bsky.social', appPassword: SAMPLE_BSKY_CODE },
      fetcher,
    ),
    'bluesky_unsupported_host',
  )
}
{
  const { fetcher } = fakeFetch({
    'https://public.api.bsky.app/': { status: 200, body: { did: SAMPLE_DID } },
    'https://plc.directory/': {
      status: 200,
      body: {
        service: [
          {
            id: '#atproto_pds',
            type: 'AtprotoPersonalDataServer',
            serviceEndpoint: 'https://pds.example.com',
          },
        ],
      },
    },
    'https://pds.example.com/': {
      status: 401,
      body: { error: 'AuthenticationRequired' },
    },
  })
  await rejectsWith(
    verifyBlueskyAppPassword(
      { handle: 'ami.bsky.social', appPassword: SAMPLE_BSKY_CODE },
      fetcher,
    ),
    'bluesky_rejected',
  )
}
{
  const { fetcher } = fakeFetch({
    'https://public.api.bsky.app/': {
      status: 400,
      body: { error: 'InvalidRequest' },
    },
  })
  await rejectsWith(
    verifyBlueskyAppPassword(
      { handle: 'nobody.bsky.social', appPassword: SAMPLE_BSKY_CODE },
      fetcher,
    ),
    'bluesky_handle_not_found',
  )
}

// --- Moltbook -------------------------------------------------------------
{
  const { fetcher, calls } = fakeFetch({
    'https://www.moltbook.com/api/v1/agents/register': {
      status: 201,
      body: {
        agent: {
          api_key: SAMPLE_MOLTBOOK_VALUE,
          claim_url: 'https://www.moltbook.com/claim/sample',
          verification_code: 'reef-X4B2',
        },
      },
    },
  })
  const registered = await registerMoltbookAgent(
    { name: 'Ami', description: 'Hi' },
    fetcher,
  )
  assert.deepEqual(registered, {
    apiKey: SAMPLE_MOLTBOOK_VALUE,
    claimUrl: 'https://www.moltbook.com/claim/sample',
    verificationCode: 'reef-X4B2',
    handle: 'Ami',
  })
  assert.equal(calls[0]!.method, 'POST')
  assert.deepEqual(JSON.parse(calls[0]!.body ?? '{}'), {
    name: 'Ami',
    description: 'Hi',
  })
}
{
  const { fetcher } = fakeFetch({
    'https://www.moltbook.com/api/v1/agents/register': {
      status: 200,
      body: {
        api_key: SAMPLE_MOLTBOOK_VALUE,
        claim_url: 'https://evil.example/claim',
        verification_code: 'x',
      },
    },
  })
  await rejectsWith(
    registerMoltbookAgent({ name: 'Ami', description: '' }, fetcher),
    'moltbook_register_failed',
  )
}
{
  const { fetcher } = fakeFetch({
    'https://www.moltbook.com/api/v1/agents/register': {
      status: 409,
      body: {},
    },
  })
  await rejectsWith(
    registerMoltbookAgent({ name: 'Ami', description: '' }, fetcher),
    'moltbook_name_taken',
  )
}
{
  const { fetcher, calls } = fakeFetch({
    'https://www.moltbook.com/api/v1/agents/status': {
      status: 200,
      body: { status: 'claimed' },
    },
    'https://www.moltbook.com/api/v1/agents/me': {
      status: 200,
      body: { agent: { name: 'Ami' } },
    },
  })
  assert.equal(
    await checkMoltbookStatus(SAMPLE_MOLTBOOK_VALUE, fetcher),
    'connected',
  )
  assert.equal(
    await readMoltbookAgentName(SAMPLE_MOLTBOOK_VALUE, fetcher),
    'Ami',
  )
  for (const call of calls) {
    assert.equal(new URL(call.url).hostname, 'www.moltbook.com')
    assert.equal(call.headers.Authorization, `Bearer ${SAMPLE_MOLTBOOK_VALUE}`)
    assert.equal(call.redirect, 'error')
  }
}
{
  const pending = fakeFetch({
    'https://www.moltbook.com/api/v1/agents/status': {
      status: 200,
      body: { status: 'pending_claim' },
    },
  })
  assert.equal(
    await checkMoltbookStatus(SAMPLE_MOLTBOOK_VALUE, pending.fetcher),
    'pending_claim',
  )
  const revoked = fakeFetch({
    'https://www.moltbook.com/api/v1/agents/status': { status: 401, body: {} },
  })
  assert.equal(
    await checkMoltbookStatus(SAMPLE_MOLTBOOK_VALUE, revoked.fetcher),
    'needs_attention',
  )
}
{
  const offline: FetchLike = async () => {
    throw new Error('offline')
  }
  await rejectsWith(
    checkMoltbookStatus(SAMPLE_MOLTBOOK_VALUE, offline),
    'network_unreachable',
  )
}

// --- Views never carry secrets --------------------------------------------
{
  const view = toSocialAccountView({
    platform: 'moltbook',
    status: 'pending_claim',
    method: 'registered',
    handle: 'Ami',
    did: null,
    claimUrl: 'https://www.moltbook.com/claim/sample',
    verificationCode: 'reef-X4B2',
    connectedAt: null,
    lastCheckedAt: new Date('2026-12-12T00:00:00Z'),
    encryptedSecret: 'iv.tag.cipher',
  } as Parameters<typeof toSocialAccountView>[0])
  assert.deepEqual(Object.keys(view).sort(), [
    'claimUrl',
    'connectedAt',
    'did',
    'handle',
    'lastCheckedAt',
    'method',
    'platform',
    'status',
    'verificationCode',
  ])
  const connected = toSocialAccountView({
    ...view,
    status: 'connected',
    connectedAt: null,
    lastCheckedAt: null,
  })
  assert.equal(connected.claimUrl, null)
  assert.equal(connected.verificationCode, null)
}

// --- Schema, migration and routes -----------------------------------------
const schema = readFileSync('prisma/agent-profile.prisma', 'utf8')
const migration = readFileSync(
  'prisma/migrations/20261212030000_agent_social_accounts/migration.sql',
  'utf8',
)
const storage = readFileSync('server/utils/agentSocialAccounts.ts', 'utf8')
const networks = readFileSync('server/utils/agentSocialNetworks.ts', 'utf8')
assert.match(schema, /model AgentSocialAccount \{/)
assert.match(schema, /encryptedSecret\s+String\s+@db\.Text/)
assert.match(schema, /@@unique\(\[agentProfileId, platform\]\)/)
assert.match(schema, /SocialAccounts AgentSocialAccount\[\]/)
assert.match(migration, /CREATE TABLE `AgentSocialAccount`/)
assert.doesNotMatch(migration, /DROP|ALTER TABLE `AgentProfile`/i)
assert.match(storage, /encryptSecret\(input\.secret\)/)
const selectBlock = storage.slice(
  storage.indexOf('const accountSelect'),
  storage.indexOf('} as const'),
)
assert.doesNotMatch(selectBlock, /encryptedSecret/)
assert.match(storage, /requireHumanOrRainbowApiUser/)
assert.match(storage, /profile_not_found/)

const routeDir = 'server/api/agent-profiles/[id]/social-accounts'
function filesIn(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? filesIn(path) : [path]
  })
}
const routes = filesIn(routeDir)
  .map((path) => path.slice(routeDir.length + 1))
  .sort()
assert.deepEqual(routes, [
  'bluesky.delete.ts',
  'bluesky/app-password.post.ts',
  'bluesky/oauth-confirm.post.ts',
  'bluesky/oauth-start.post.ts',
  'index.get.ts',
  'moltbook.delete.ts',
  'moltbook.post.ts',
  'moltbook/refresh.post.ts',
])
for (const route of routes) {
  const source = readFileSync(join(routeDir, route), 'utf8')
  assert.match(source, /startSocialAccountRoute\(event\)/, route)
  assert.match(source, /socialAccountFailure\(/, route)
  assert.doesNotMatch(source, /console\.|encryptedSecret|decryptSecret/, route)
}
for (const [name, source] of [
  ['storage', storage],
  ['networks', networks],
] as const) {
  assert.doesNotMatch(source, /console\./, name)
}
assert.doesNotMatch(networks, /from 'h3'|useRuntimeConfig|prisma/)

console.log('ok agent social accounts contract')
