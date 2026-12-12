// Connect with Bluesky contract: the pure helpers, plus a full sign-in run
// against a stand-in Bluesky (no network, no real account, nothing posted).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { exportJWK, generateKeyPair } from 'jose'
import {
  JoseKey,
  NodeOAuthClient,
  OAuthCallbackError,
  requestLocalLock,
} from '@atproto/oauth-client-node'
import {
  BLUESKY_CONFIRM_PARAM,
  buildBlueskyClientMetadata,
  callbackErrorKind,
  decodeAppState,
  encodeAppState,
  looksLikeSigningKey,
  normalizeSigningKeyInput,
  parseConfirmInput,
  parseOAuthStartInput,
  rainbowReturnUrl,
  readOAuthBaseUrl,
  readRainbowBaseUrl,
  safeReturnTo,
} from '../../server/utils/blueskyOAuthConfig'
import {
  SocialNetworkError,
  readBlueskyHandle,
  type FetchLike,
} from '../../server/utils/agentSocialNetworks'

const BASE = 'https://kindrobots.org'
const RAINBOW = 'https://rainbowbutterflies.org'
const SAMPLE_DID = 'did:plc:' + 'b'.repeat(24)
const PDS = 'https://pds.example.com'
const ISSUER = 'https://auth.example.com'

// --- Base URLs ------------------------------------------------------------
assert.equal(readOAuthBaseUrl(undefined), BASE)
assert.equal(readOAuthBaseUrl('https://kindrobots.org/'), BASE)
assert.equal(readOAuthBaseUrl('http://kindrobots.org'), null)
assert.equal(readOAuthBaseUrl('https://kindrobots.org/app'), null)
assert.equal(readOAuthBaseUrl('https://localhost'), null)
assert.equal(readRainbowBaseUrl(undefined), RAINBOW)
assert.equal(readRainbowBaseUrl('javascript:alert(1)'), RAINBOW)

// --- Where the person lands afterwards ------------------------------------
assert.equal(
  safeReturnTo('/agents/social/bluesky?profile=7'),
  '/agents/social/bluesky?profile=7',
)
for (const hostile of [
  'https://evil.example',
  '//evil.example/x',
  '/\\evil.example',
  'javascript:alert(1)',
  '/x\n',
  42,
  '/' + 'a'.repeat(300),
]) {
  assert.equal(safeReturnTo(hostile), '/agents/social/bluesky', String(hostile))
}
assert.equal(
  safeReturnTo('/agents/social/bluesky?profile=7&error=x&bluesky_confirm=y'),
  '/agents/social/bluesky?profile=7',
)
const landed = new URL(
  rainbowReturnUrl(RAINBOW, '/agents/social/bluesky?profile=7', {
    confirm: 'c'.repeat(43),
  }),
)
assert.equal(landed.origin, RAINBOW)
assert.equal(landed.searchParams.get('profile'), '7')
assert.equal(landed.searchParams.get(BLUESKY_CONFIRM_PARAM), 'c'.repeat(43))
assert.equal(
  new URL(rainbowReturnUrl(RAINBOW, '//evil', { error: 'denied' })).href,
  `${RAINBOW}/agents/social/bluesky?error=denied`,
)
assert.equal(
  callbackErrorKind(new URLSearchParams('error=access_denied')),
  'denied',
)
assert.equal(callbackErrorKind(new URLSearchParams('error=server')), 'failed')

// --- State carried through the sign-in ------------------------------------
const encoded = encodeAppState({
  profileId: 7,
  userId: 3,
  returnTo: '/agents/social/bluesky?profile=7',
})
assert.deepEqual(decodeAppState(encoded), {
  profileId: 7,
  userId: 3,
  returnTo: '/agents/social/bluesky?profile=7',
})
assert.equal(decodeAppState('{"p":-1,"u":3}'), null)
assert.equal(decodeAppState('not json'), null)
assert.equal(decodeAppState(null), null)

// --- Request bodies ------------------------------------------------------
assert.deepEqual(parseOAuthStartInput(undefined), {
  returnTo: '/agents/social/bluesky',
})
assert.throws(
  () => parseOAuthStartInput({ handle: 'a', extra: 1 }),
  SocialNetworkError,
)
assert.equal(parseConfirmInput({ token: 'a'.repeat(43) }), 'a'.repeat(43))
for (const bad of [{}, { token: 'short' }, { token: 'a'.repeat(43) + '!' }]) {
  assert.throws(() => parseConfirmInput(bad), SocialNetworkError)
}

// --- Signing key shape ----------------------------------------------------
const { privateKey } = await generateKeyPair('ES256', { extractable: true })
const privateJwk = JSON.stringify({
  ...(await exportJWK(privateKey)),
  kid: 'kr-bluesky-1',
  alg: 'ES256',
})
assert.equal(looksLikeSigningKey(privateJwk), true)
assert.equal(looksLikeSigningKey(''), false)
assert.equal(looksLikeSigningKey('{"kty":"EC","crv":"P-256"}'), false)
assert.equal(
  normalizeSigningKeyInput('-----BEGIN PRIVATE KEY-----\\nabc'),
  '-----BEGIN PRIVATE KEY-----\nabc',
)

// --- Handle lookup after sign-in ------------------------------------------
const handleFetch: FetchLike = async (url) => ({
  ok: true,
  status: 200,
  json: async () =>
    url.includes(encodeURIComponent(SAMPLE_DID))
      ? { did: SAMPLE_DID, handle: 'Sample.Example.com' }
      : {},
})
assert.equal(
  await readBlueskyHandle(SAMPLE_DID, handleFetch),
  'sample.example.com',
)
assert.equal(await readBlueskyHandle('did:bad', handleFetch), null)

// --- Full sign-in against a stand-in Bluesky ------------------------------
function memoryStore<V>() {
  const map = new Map<string, V>()
  return {
    map,
    store: {
      get: async (key: string) => map.get(key),
      set: async (key: string, value: V) => void map.set(key, value),
      del: async (key: string) => void map.delete(key),
    },
  }
}

const seen: { url: string; method: string; body: string }[] = []
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

const fakeBluesky = async (
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> => {
  const request = new Request(input, init)
  const body = request.method === 'GET' ? '' : await request.text()
  seen.push({ url: request.url, method: request.method, body })
  const url = new URL(request.url)
  if (
    decodeURIComponent(request.url) === `https://plc.directory/${SAMPLE_DID}`
  ) {
    return json({
      '@context': ['https://www.w3.org/ns/did/v1'],
      id: SAMPLE_DID,
      alsoKnownAs: ['at://sample.example.com'],
      service: [
        {
          id: '#atproto_pds',
          type: 'AtprotoPersonalDataServer',
          serviceEndpoint: PDS,
        },
      ],
    })
  }
  if (request.url === `${PDS}/.well-known/oauth-protected-resource`) {
    return json({ resource: PDS, authorization_servers: [ISSUER] })
  }
  if (request.url === `${ISSUER}/.well-known/oauth-authorization-server`) {
    return json({
      issuer: ISSUER,
      authorization_endpoint: `${ISSUER}/oauth/authorize`,
      token_endpoint: `${ISSUER}/oauth/token`,
      pushed_authorization_request_endpoint: `${ISSUER}/oauth/par`,
      revocation_endpoint: `${ISSUER}/oauth/revoke`,
      require_pushed_authorization_requests: true,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none', 'private_key_jwt'],
      token_endpoint_auth_signing_alg_values_supported: ['ES256'],
      dpop_signing_alg_values_supported: ['ES256'],
      scopes_supported: ['atproto', 'transition:generic'],
      authorization_response_iss_parameter_supported: true,
      client_id_metadata_document_supported: true,
      protected_resources: [PDS],
    })
  }
  if (url.href === `${ISSUER}/oauth/par`) {
    return json(
      {
        request_uri: 'urn:ietf:params:oauth:request_uri:sample',
        expires_in: 60,
      },
      201,
    )
  }
  if (url.href === `${ISSUER}/oauth/token`) {
    return json({
      access_token: 'sample-access',
      token_type: 'DPoP',
      refresh_token: 'sample-refresh',
      expires_in: 3600,
      scope: 'atproto transition:generic',
      sub: SAMPLE_DID,
    })
  }
  if (url.href === `${ISSUER}/oauth/revoke`)
    return new Response(null, { status: 200 })
  return json({ error: 'not_found' }, 404)
}

const states = memoryStore<unknown>()
const sessions = memoryStore<unknown>()
const client = new NodeOAuthClient({
  clientMetadata: buildBlueskyClientMetadata(BASE),
  keyset: [await JoseKey.fromImportable(privateJwk, 'kr-bluesky-1')],
  requestLock: requestLocalLock,
  fetch: fakeBluesky as typeof fetch,
  handleResolver: { resolve: async () => SAMPLE_DID as `did:plc:${string}` },
  stateStore: states.store as never,
  sessionStore: sessions.store as never,
})

assert.equal(
  client.clientMetadata.client_id,
  `${BASE}/api/oauth/bluesky/client-metadata.json`,
)
assert.deepEqual(client.clientMetadata.redirect_uris, [
  `${BASE}/api/oauth/bluesky/callback`,
])
assert.equal(client.jwks.keys.length, 1)
assert.equal(
  'd' in client.jwks.keys[0]!,
  false,
  'public jwks never carries the private key',
)

const authorizeUrl = await client.authorize('sample.example.com', {
  state: encoded,
})
assert.equal(authorizeUrl.origin, ISSUER)
assert.equal(
  authorizeUrl.searchParams.get('client_id'),
  client.clientMetadata.client_id,
)
const par = seen.find((call) => call.url === `${ISSUER}/oauth/par`)
assert.ok(par, 'sign-in is pushed to the authorization server first')
const parBody = new URLSearchParams(par.body)
assert.equal(
  parBody.get('client_assertion_type'),
  'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
)
assert.ok(parBody.get('client_assertion'), 'client signs with its private key')
assert.equal(parBody.get('code_challenge_method'), 'S256')
assert.equal(states.map.size, 1)
const [stateKey] = [...states.map.keys()]

// The person cancels: we get the app state back and show "denied".
await assert.rejects(
  client.callback(
    new URLSearchParams({
      state: stateKey!,
      error: 'access_denied',
      iss: ISSUER,
    }),
  ),
  (error: unknown) => {
    assert.ok(error instanceof OAuthCallbackError)
    assert.deepEqual(decodeAppState(error.state), decodeAppState(encoded))
    return true
  },
)
assert.equal(states.map.size, 0, 'a used sign-in cannot be replayed')

// The person approves: tokens land in the session store under their DID.
await client.authorize('sample.example.com', { state: encoded })
const [approvedKey] = [...states.map.keys()]
const result = await client.callback(
  new URLSearchParams({
    state: approvedKey!,
    code: 'sample-code',
    iss: ISSUER,
  }),
)
assert.equal(result.session.did, SAMPLE_DID)
assert.deepEqual(decodeAppState(result.state), decodeAppState(encoded))
assert.ok(sessions.map.has(SAMPLE_DID))
await assert.rejects(
  client.callback(
    new URLSearchParams({ state: approvedKey!, code: 'again', iss: ISSUER }),
  ),
  OAuthCallbackError,
)

// Disconnect revokes at Bluesky and forgets the session.
await client.revoke(SAMPLE_DID)
assert.equal(sessions.map.has(SAMPLE_DID), false)
assert.ok(seen.some((call) => call.url === `${ISSUER}/oauth/revoke`))

// --- Static checks on the live code ---------------------------------------
const live = readFileSync('server/utils/blueskyOAuth.ts', 'utf8')
assert.match(live, /encryptSecret\(JSON\.stringify\(value\)\)/)
assert.match(live, /process\.env\[BLUESKY_OAUTH_KEY_ENV\]/)
assert.doesNotMatch(live, /console\./)
const callback = readFileSync(
  'server/api/oauth/bluesky/callback.get.ts',
  'utf8',
)
assert.match(callback, /savePendingConnection/)
assert.doesNotMatch(callback, /saveSocialAccount|console\./)
const confirm = readFileSync(
  'server/api/agent-profiles/[id]/social-accounts/bluesky/oauth-confirm.post.ts',
  'utf8',
)
assert.match(confirm, /pending\.userId !== userId/)
assert.match(confirm, /pending\.profileId !== profile\.id/)
const keyScript = readFileSync('scripts/generate-bluesky-oauth-key.mjs', 'utf8')
assert.match(keyScript, /process\.stdout\.isTTY/)

console.log('ok bluesky oauth contract')
