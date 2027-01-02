import crypto from 'node:crypto'
import {
  createError,
  deleteCookie,
  getCookie,
  getQuery,
  isError,
  sendRedirect,
  setCookie,
  setHeader,
  type H3Event,
} from 'h3'
import {
  clearKindSessionCookie,
  setKindSessionCookie,
} from './kindSessionCookie'
import { toSessionUser } from './sessionUser'
import { logSafeError } from './error'

export const GOOGLE_OAUTH_STATE_COOKIE = 'kind-google-oauth-state'
export const GOOGLE_OAUTH_HANDOFF_COOKIE = 'kind-google-oauth-handoff'
export const GOOGLE_OAUTH_COOKIE_PATH = '/api/auth/google'

const GOOGLE_OAUTH_STATE_TTL_SECONDS = 10 * 60
const GOOGLE_OAUTH_HANDOFF_TTL_MS = 2 * 60 * 1000
const MAX_PENDING_HANDOFFS = 1000

export type GoogleTokenResponse = {
  access_token?: string
  expires_in?: number
  refresh_token?: string
  scope?: string
  token_type?: string
  id_token?: string
}

export type GoogleUserInfoResponse = {
  sub?: unknown
  email?: unknown
  email_verified?: unknown
  name?: unknown
  picture?: unknown
}

export type VerifiedGoogleProfile = {
  email: string
  googleId: string
  name: string
  picture: string
}

export type GoogleUserRecord = {
  id: number
  username: string
  email: string | null
  googleId: string | null
  avatarImage: string | null
  emailVerified: Date | null
  isActive: boolean
  Role: string
}

export type GoogleSessionUserRecord = GoogleUserRecord & {
  UserRoles: { role: string }[]
}

export type GoogleUserUpdateData = {
  googleId?: string
  emailVerified?: Date
  avatarImage?: string
}

export type GoogleUserCreateData = {
  email: string
  googleId: string
  username: string
  avatarImage: string | null
  emailVerified: Date
}

export type GoogleCallbackUserStore<
  TUser extends GoogleUserRecord = GoogleUserRecord,
> = {
  findByEmail: (email: string) => Promise<TUser | null>
  findByUsername: (username: string) => Promise<{ id: number } | null>
  create: (data: GoogleUserCreateData) => Promise<TUser>
  update: (id: number, data: GoogleUserUpdateData) => Promise<TUser>
}

export type GoogleSessionUserStore<
  TSessionUser extends GoogleUserRecord & {
    UserRoles: { role: TSessionUser['Role'] }[]
  } = GoogleSessionUserRecord,
> = {
  findByIdWithRoles: (id: number) => Promise<TSessionUser | null>
}

export type GoogleCallbackDeps<
  TUser extends GoogleUserRecord = GoogleUserRecord,
> = {
  users: GoogleCallbackUserStore<TUser>
  createToken: (user: TUser) => Promise<string>
  fetchFn?: typeof fetch
  clientId?: string
  clientSecret?: string
  redirectUri?: string
  now?: () => number
}

export type GoogleSessionExchangeDeps<
  TSessionUser extends GoogleUserRecord & {
    UserRoles: { role: TSessionUser['Role'] }[]
  } = GoogleSessionUserRecord,
> = {
  users: GoogleSessionUserStore<TSessionUser>
  now?: () => number
}

type PendingGoogleHandoff = {
  userId: number
  token: string
  expiresAt: number
}

const pendingHandoffs = new Map<string, PendingGoogleHandoff>()

function cookieSecurityOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: GOOGLE_OAUTH_COOKIE_PATH,
  }
}

function setNoStoreHeaders(event: H3Event): void {
  setHeader(event, 'Cache-Control', 'no-store')
  setHeader(event, 'Pragma', 'no-cache')
}

export function getGoogleRedirectUri(): string {
  return (
    process.env.GOOGLE_REDIRECT_URI ||
    'https://kindrobots.org/api/auth/google/callback'
  )
}

export function generateOAuthNonce(): string {
  return crypto.randomBytes(32).toString('base64url')
}

export function constantTimeStringsEqual(a: string, b: string): boolean {
  if (!a || !b) return false
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

export function buildGoogleAuthUrl(
  clientId: string,
  redirectUri: string,
  state: string,
): string {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('scope', 'email profile')
  url.searchParams.set('state', state)
  return url.toString()
}

export function issueGoogleOAuthState(event: H3Event): string {
  const state = generateOAuthNonce()
  setCookie(event, GOOGLE_OAUTH_STATE_COOKIE, state, {
    ...cookieSecurityOptions(),
    maxAge: GOOGLE_OAUTH_STATE_TTL_SECONDS,
  })
  return state
}

export function verifyAndClearGoogleOAuthState(
  event: H3Event,
  queryState: unknown,
): void {
  const cookieState = getCookie(event, GOOGLE_OAUTH_STATE_COOKIE) ?? ''
  deleteCookie(event, GOOGLE_OAUTH_STATE_COOKIE, cookieSecurityOptions())

  if (
    typeof queryState !== 'string' ||
    !constantTimeStringsEqual(queryState, cookieState)
  ) {
    throw createError({
      statusCode: 403,
      message: 'Invalid or expired Google OAuth state.',
    })
  }
}

export function validateGoogleUserInfo(
  userInfo: GoogleUserInfoResponse,
): VerifiedGoogleProfile {
  const email =
    typeof userInfo?.email === 'string'
      ? userInfo.email.trim().toLowerCase()
      : ''
  const googleId =
    typeof userInfo?.sub === 'string' ? userInfo.sub.trim() : ''

  if (!email || !googleId || userInfo?.email_verified !== true) {
    throw createError({
      statusCode: 403,
      message: 'A verified Google email address is required.',
    })
  }

  return {
    email,
    googleId,
    name: typeof userInfo.name === 'string' ? userInfo.name : '',
    picture:
      typeof userInfo.picture === 'string' ? userInfo.picture.trim() : '',
  }
}

async function reserveGoogleUsername(
  name: string,
  googleId: string,
  users: Pick<GoogleCallbackUserStore, 'findByUsername'>,
): Promise<string> {
  const cleanName = name.trim().slice(0, 220)
  const base = cleanName || `user-${googleId.slice(0, 8)}`

  for (let attempt = 0; attempt < 20; attempt++) {
    const suffix =
      attempt === 0
        ? ''
        : `-${googleId.slice(0, 6)}${attempt === 1 ? '' : `-${attempt}`}`
    const candidate = `${base.slice(0, 255 - suffix.length)}${suffix}`
    const existing = await users.findByUsername(candidate)
    if (!existing) return candidate
  }

  return `user-${googleId.slice(0, 20)}`
}

export async function resolveGoogleUser<TUser extends GoogleUserRecord>(
  profile: VerifiedGoogleProfile,
  users: GoogleCallbackUserStore<TUser>,
): Promise<TUser> {
  let user = await users.findByEmail(profile.email)

  if (!user) {
    const username = await reserveGoogleUsername(
      profile.name,
      profile.googleId,
      users,
    )
    user = await users.create({
      email: profile.email,
      googleId: profile.googleId,
      username,
      avatarImage: profile.picture || null,
      emailVerified: new Date(),
    })
    return user
  }

  if (user.id === 10 || user.isActive === false) {
    throw createError({
      statusCode: 403,
      message: 'The Kind Robots account is unavailable.',
    })
  }

  if (user.googleId && user.googleId !== profile.googleId) {
    throw createError({
      statusCode: 403,
      message: 'This email is already linked to a different Google account.',
    })
  }

  const update: GoogleUserUpdateData = {}
  if (!user.googleId) update.googleId = profile.googleId
  if (!user.emailVerified) update.emailVerified = new Date()
  if (!user.avatarImage && profile.picture) {
    update.avatarImage = profile.picture
  }

  if (Object.keys(update).length > 0) {
    user = await users.update(user.id, update)
  }

  return user
}

function hashHandoffCode(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex')
}

function pruneExpiredHandoffs(now: number): void {
  for (const [hash, entry] of pendingHandoffs.entries()) {
    if (entry.expiresAt <= now) {
      pendingHandoffs.delete(hash)
    }
  }

  while (pendingHandoffs.size >= MAX_PENDING_HANDOFFS) {
    const oldestKey = pendingHandoffs.keys().next().value
    if (!oldestKey) break
    pendingHandoffs.delete(oldestKey)
  }
}

export function issueGoogleSessionHandoff(
  event: H3Event,
  userId: number,
  token: string,
  now = Date.now(),
): string {
  pruneExpiredHandoffs(now)
  const code = generateOAuthNonce()
  pendingHandoffs.set(hashHandoffCode(code), {
    userId,
    token,
    expiresAt: now + GOOGLE_OAUTH_HANDOFF_TTL_MS,
  })
  setCookie(event, GOOGLE_OAUTH_HANDOFF_COOKIE, code, {
    ...cookieSecurityOptions(),
    maxAge: Math.floor(GOOGLE_OAUTH_HANDOFF_TTL_MS / 1000),
  })
  return code
}

export function consumeGoogleSessionHandoff(
  event: H3Event,
  now = Date.now(),
): { userId: number; token: string } | null {
  const code = getCookie(event, GOOGLE_OAUTH_HANDOFF_COOKIE)?.trim() ?? ''
  deleteCookie(event, GOOGLE_OAUTH_HANDOFF_COOKIE, cookieSecurityOptions())
  pruneExpiredHandoffs(now)

  if (!code) return null

  const hash = hashHandoffCode(code)
  const entry = pendingHandoffs.get(hash)
  pendingHandoffs.delete(hash)

  if (!entry || entry.expiresAt <= now) return null

  return { userId: entry.userId, token: entry.token }
}

export function clearPendingGoogleHandoffsForTests(): void {
  pendingHandoffs.clear()
}

export async function handleGoogleAuthStart(
  event: H3Event,
  options: { clientId?: string; redirectUri?: string } = {},
) {
  setNoStoreHeaders(event)

  const clientId = String(
    options.clientId ?? process.env.GOOGLE_ID ?? '',
  ).trim()
  if (!clientId) {
    throw createError({
      statusCode: 500,
      message: 'Google OAuth client ID is not configured',
    })
  }

  const state = issueGoogleOAuthState(event)
  const redirectUri = options.redirectUri ?? getGoogleRedirectUri()
  const googleOAuthURL = buildGoogleAuthUrl(clientId, redirectUri, state)

  return sendRedirect(event, googleOAuthURL, 302)
}

export async function handleGoogleAuthCallback<TUser extends GoogleUserRecord>(
  event: H3Event,
  deps: GoogleCallbackDeps<TUser>,
) {
  setNoStoreHeaders(event)

  const query = getQuery(event)
  verifyAndClearGoogleOAuthState(event, query.state)

  const code = typeof query.code === 'string' ? query.code.trim() : ''
  if (!code) {
    throw createError({
      statusCode: 400,
      message: 'Authorization code is missing',
    })
  }

  const clientId = String(deps.clientId ?? process.env.GOOGLE_ID ?? '').trim()
  const clientSecret = String(
    deps.clientSecret ?? process.env.GOOGLE_SECRET ?? '',
  ).trim()
  const redirectUri = deps.redirectUri ?? getGoogleRedirectUri()

  if (!clientId || !clientSecret) {
    throw createError({
      statusCode: 500,
      message: 'Google OAuth credentials are not configured',
    })
  }

  const fetchFn = deps.fetchFn ?? fetch
  const now = deps.now ?? Date.now

  try {
    const tokenResponse = await fetchFn('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    })

    if (!tokenResponse.ok) {
      throw createError({
        statusCode: 401,
        message: 'Google authorization code exchange failed.',
      })
    }

    const tokenPayload = (await tokenResponse.json()) as GoogleTokenResponse
    const accessToken = String(tokenPayload.access_token || '').trim()
    if (!accessToken) {
      throw createError({
        statusCode: 401,
        message: 'Google did not return an access token.',
      })
    }

    const userInfoResponse = await fetchFn(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
      },
    )

    if (!userInfoResponse.ok) {
      throw createError({
        statusCode: 401,
        message: 'Google user information could not be retrieved.',
      })
    }

    const userInfo = (await userInfoResponse.json()) as GoogleUserInfoResponse
    const profile = validateGoogleUserInfo(userInfo)
    const user = await resolveGoogleUser(profile, deps.users)
    const jwt = await deps.createToken(user)

    setKindSessionCookie(event, jwt)
    issueGoogleSessionHandoff(event, user.id, jwt, now())

    return sendRedirect(event, '/auth/google', 302)
  } catch (error) {
    logSafeError('[Google Callback] ❌ Fatal error:', error)
    if (isError(error)) throw error
    throw createError({ statusCode: 500, message: 'Internal Server Error' })
  }
}

export async function handleGoogleSessionExchange<
  TSessionUser extends GoogleUserRecord & {
    UserRoles: { role: TSessionUser['Role'] }[]
  },
>(event: H3Event, deps: GoogleSessionExchangeDeps<TSessionUser>) {
  setNoStoreHeaders(event)

  const now = deps.now ?? Date.now
  const handoff = consumeGoogleSessionHandoff(event, now())

  if (!handoff) {
    throw createError({
      statusCode: 401,
      message: 'Google sign-in session is missing or expired.',
    })
  }

  try {
    const row = await deps.users.findByIdWithRoles(handoff.userId)
    if (!row || row.id === 10 || row.isActive === false) {
      clearKindSessionCookie(event)
      throw createError({
        statusCode: 403,
        message: 'The Kind Robots account is unavailable.',
      })
    }

    setKindSessionCookie(event, handoff.token)

    return {
      success: true,
      data: {
        ...toSessionUser(row),
        token: handoff.token,
      },
    }
  } catch (error) {
    logSafeError('[Google Session Exchange] ❌ Fatal error:', error)
    if (isError(error)) throw error
    throw createError({ statusCode: 500, message: 'Internal Server Error' })
  }
}
