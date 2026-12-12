// /server/utils/blueskyOAuthConfig.ts
//
// Pure helpers for Connect with Bluesky (AT Protocol OAuth). Nothing here
// touches the database, the request or the signing key, so the contract test
// can run it without a server. The live client lives in blueskyOAuth.ts.
import { SocialNetworkError, isSafePublicHttpsUrl } from './agentSocialNetworks'

export const BLUESKY_OAUTH_SCOPE = 'atproto transition:generic'
export const BLUESKY_OAUTH_KEY_ENV = 'BLUESKY_OAUTH_PRIVATE_KEY'
export const BLUESKY_OAUTH_BASE_URL_ENV = 'BLUESKY_OAUTH_BASE_URL'
export const DEFAULT_KIND_ROBOTS_BASE_URL = 'https://kindrobots.org'
export const DEFAULT_RAINBOW_BASE_URL = 'https://rainbowbutterflies.org'
export const BLUESKY_OAUTH_STATE_TTL_MS = 60 * 60 * 1000
export const BLUESKY_OAUTH_PENDING_TTL_MS = 15 * 60 * 1000
export const BLUESKY_CONFIRM_PARAM = 'bluesky_confirm'
const CONFIRM_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,64}$/
const RETURN_TO_FALLBACK = '/agents/social/bluesky'

export function oauthPaths(baseUrl: string) {
  return {
    clientId: `${baseUrl}/api/oauth/bluesky/client-metadata.json`,
    jwksUri: `${baseUrl}/api/oauth/bluesky/jwks.json`,
    redirectUri: `${baseUrl}/api/oauth/bluesky/callback`,
  }
}

/** The public origin Kind Robots serves its OAuth client documents from. */
export function readOAuthBaseUrl(value: string | undefined): string | null {
  const raw = (value || DEFAULT_KIND_ROBOTS_BASE_URL).trim()
  if (!isSafePublicHttpsUrl(raw)) return null
  const url = new URL(raw)
  if (url.pathname !== '/' || url.search || url.hash) return null
  return url.origin
}

export function readRainbowBaseUrl(value: string | undefined): string {
  const raw = (value || '').trim()
  if (raw && isSafePublicHttpsUrl(raw)) return new URL(raw).origin
  return DEFAULT_RAINBOW_BASE_URL
}

export function buildBlueskyClientMetadata(baseUrl: string) {
  const paths = oauthPaths(baseUrl)
  return {
    client_id: paths.clientId,
    client_name: 'Kind Robots',
    client_uri: baseUrl,
    redirect_uris: [paths.redirectUri] as [string],
    grant_types: ['authorization_code', 'refresh_token'] as [
      'authorization_code',
      'refresh_token',
    ],
    response_types: ['code'] as ['code'],
    scope: BLUESKY_OAUTH_SCOPE,
    application_type: 'web' as const,
    token_endpoint_auth_method: 'private_key_jwt' as const,
    token_endpoint_auth_signing_alg: 'ES256',
    dpop_bound_access_tokens: true,
    jwks_uri: paths.jwksUri,
  }
}

/** True when the env value at least looks like a key we can import. */
export function looksLikeSigningKey(value: string | undefined): boolean {
  const raw = (value || '').trim()
  if (!raw) return false
  if (raw.startsWith('{')) {
    try {
      const jwk = JSON.parse(raw) as Record<string, unknown>
      return (
        jwk.kty === 'EC' && jwk.crv === 'P-256' && typeof jwk.d === 'string'
      )
    } catch {
      return false
    }
  }
  return raw.includes('BEGIN PRIVATE KEY')
}

/** Docker env files hold one line, so a PEM arrives with literal \n. */
export function normalizeSigningKeyInput(value: string): string {
  const raw = value.trim()
  return raw.startsWith('{') ? raw : raw.replace(/\\n/g, '\n')
}

function hasControlCharacter(value: string) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code < 0x20 || code === 0x7f) return true
  }
  return false
}

/** Only a same-site path on the Rainbow page may be the place we return to. */
export function safeReturnTo(value: unknown): string {
  if (typeof value !== 'string') return RETURN_TO_FALLBACK
  if (hasControlCharacter(value)) return RETURN_TO_FALLBACK
  const raw = value.trim()
  if (
    !raw.startsWith('/') ||
    raw.startsWith('//') ||
    raw.includes('\\') ||
    raw.length > 200
  ) {
    return RETURN_TO_FALLBACK
  }
  const url = new URL(raw, DEFAULT_RAINBOW_BASE_URL)
  if (url.origin !== DEFAULT_RAINBOW_BASE_URL) return RETURN_TO_FALLBACK
  url.searchParams.delete(BLUESKY_CONFIRM_PARAM)
  url.searchParams.delete('error')
  url.searchParams.delete('connected')
  return `${url.pathname}${url.search}`
}

export function rainbowReturnUrl(
  rainbowBaseUrl: string,
  returnTo: string,
  result: { confirm: string } | { error: 'denied' | 'failed' },
): string {
  const url = new URL(safeReturnTo(returnTo), rainbowBaseUrl)
  if ('confirm' in result) {
    url.searchParams.set(BLUESKY_CONFIRM_PARAM, result.confirm)
  } else {
    url.searchParams.set('error', result.error)
  }
  return url.href
}

export type BlueskyOAuthAppState = {
  profileId: number
  userId: number
  returnTo: string
}

export function encodeAppState(state: BlueskyOAuthAppState): string {
  return JSON.stringify({
    p: state.profileId,
    u: state.userId,
    r: safeReturnTo(state.returnTo),
  })
}

export function decodeAppState(
  value: string | null | undefined,
): BlueskyOAuthAppState | null {
  if (!value) return null
  try {
    const data = JSON.parse(value) as Record<string, unknown>
    const profileId = Number(data.p)
    const userId = Number(data.u)
    if (!Number.isInteger(profileId) || profileId <= 0) return null
    if (!Number.isInteger(userId) || userId <= 0) return null
    return { profileId, userId, returnTo: safeReturnTo(data.r) }
  } catch {
    return null
  }
}

export function parseOAuthStartInput(raw: unknown) {
  if (raw === undefined || raw === null) return { returnTo: RETURN_TO_FALLBACK }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new SocialNetworkError('invalid_input', 'Send a JSON object.', 400)
  }
  const body = raw as Record<string, unknown>
  for (const key of Object.keys(body)) {
    if (!['handle', 'returnTo'].includes(key)) {
      throw new SocialNetworkError(
        'invalid_input',
        `Unsupported field: ${key}.`,
        400,
      )
    }
  }
  return { handle: body.handle, returnTo: safeReturnTo(body.returnTo) }
}

export function parseConfirmInput(raw: unknown): string {
  const body =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {}
  const token = typeof body.token === 'string' ? body.token.trim() : ''
  if (!CONFIRM_TOKEN_PATTERN.test(token)) {
    throw new SocialNetworkError(
      'oauth_confirm_invalid',
      'That Bluesky sign-in link is not valid. Please start again.',
      400,
    )
  }
  return token
}

/** Map a callback failure to the one word we show back on Rainbow. */
export function callbackErrorKind(
  params: URLSearchParams,
): 'denied' | 'failed' {
  return params.get('error') === 'access_denied' ? 'denied' : 'failed'
}
