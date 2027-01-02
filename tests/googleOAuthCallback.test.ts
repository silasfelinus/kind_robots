import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { test } from 'node:test'
import { createEvent, type H3Event } from 'h3'
import {
  clearPendingGoogleHandoffsForTests,
  GOOGLE_OAUTH_HANDOFF_COOKIE,
  GOOGLE_OAUTH_STATE_COOKIE,
  handleGoogleAuthCallback,
  handleGoogleAuthStart,
  handleGoogleSessionExchange,
  type GoogleCallbackUserStore,
  type GoogleSessionUserRecord,
  type GoogleSessionUserStore,
  type GoogleUserRecord,
  type GoogleUserUpdateData,
} from '../server/utils/googleOAuth'
import { KIND_SESSION_COOKIE } from '../server/utils/kindSessionCookie'

type TestUserRecord = GoogleSessionUserRecord & {
  password?: string | null
  apiKey?: string | null
  token?: string | null
}

type MockResponse = {
  statusCode: number
  headers: Record<string, string | string[]>
  body: string
  writableEnded: boolean
  setHeader: (name: string, value: string | string[] | number) => void
  getHeader: (name: string) => string | string[] | undefined
  getHeaders: () => Record<string, string | string[]>
  removeHeader: (name: string) => void
  end: (chunk?: unknown) => void
}

function createMockEvent(options: {
  url: string
  method?: string
  cookie?: string
}): { event: H3Event; res: MockResponse } {
  const req = Object.assign(new EventEmitter(), {
    url: options.url,
    method: options.method ?? 'GET',
    headers: options.cookie ? { cookie: options.cookie } : {},
    socket: { remoteAddress: '127.0.0.1' },
  })

  const headers: Record<string, string | string[]> = {}
  const res: MockResponse = {
    statusCode: 200,
    headers,
    body: '',
    writableEnded: false,
    setHeader(name: string, value: string | string[] | number) {
      headers[name.toLowerCase()] = Array.isArray(value)
        ? value.map(String)
        : String(value)
    },
    getHeader(name: string) {
      return headers[name.toLowerCase()]
    },
    getHeaders() {
      return { ...headers }
    },
    removeHeader(name: string) {
      delete headers[name.toLowerCase()]
    },
    end(chunk?: unknown) {
      if (chunk !== undefined) {
        this.body += String(chunk)
      }
      this.writableEnded = true
    },
  }

  const event = createEvent(req as never, res as never)
  return { event, res }
}

function getSetCookies(res: MockResponse): string[] {
  const raw = res.getHeader('set-cookie')
  if (!raw) return []
  return Array.isArray(raw) ? raw : [raw]
}

function extractCookieValue(
  setCookies: string[],
  name: string,
): string | undefined {
  const prefix = `${name}=`
  const matching = setCookies.filter((cookie) => cookie.startsWith(prefix))
  const last = matching.at(-1)
  if (!last) return undefined
  return last.slice(prefix.length).split(';')[0]
}

function findSetCookie(setCookies: string[], name: string): string | undefined {
  const prefix = `${name}=`
  return setCookies.filter((cookie) => cookie.startsWith(prefix)).at(-1)
}

function createFakeUserRepository(initialUsers: TestUserRecord[] = []) {
  const rows = new Map<number, TestUserRecord>()
  let nextId = 100

  for (const row of initialUsers) {
    rows.set(row.id, { ...row })
    if (row.id >= nextId) nextId = row.id + 1
  }

  const created: TestUserRecord[] = []
  const updated: { id: number; data: GoogleUserUpdateData }[] = []

  const repo: GoogleCallbackUserStore<TestUserRecord> &
    GoogleSessionUserStore<TestUserRecord> = {
    async findByEmail(email) {
      const target = email.toLowerCase()
      for (const row of rows.values()) {
        if (row.email?.toLowerCase() === target) {
          return { ...row }
        }
      }
      return null
    },
    async findByUsername(username) {
      for (const row of rows.values()) {
        if (row.username === username) {
          return { id: row.id }
        }
      }
      return null
    },
    async findByIdWithRoles(id) {
      const row = rows.get(id)
      if (!row) return null
      return {
        ...row,
        UserRoles: row.UserRoles ?? [{ role: row.Role }],
      }
    },
    async create(data) {
      const record: TestUserRecord = {
        id: nextId++,
        email: data.email,
        googleId: data.googleId,
        username: data.username,
        avatarImage: data.avatarImage,
        emailVerified: data.emailVerified,
        isActive: true,
        Role: 'USER',
        UserRoles: [{ role: 'USER' }],
      }
      rows.set(record.id, record)
      created.push(record)
      return { ...record }
    },
    async update(id, data) {
      const existing = rows.get(id)
      if (!existing) throw new Error(`User ${id} not found`)
      const next: TestUserRecord = { ...existing, ...data }
      rows.set(id, next)
      updated.push({ id, data })
      return { ...next }
    },
  }

  return { repo, rows, created, updated }
}

function makeUser(
  overrides: Partial<TestUserRecord> &
    Pick<GoogleUserRecord, 'id' | 'username'>,
): TestUserRecord {
  return {
    email: `${overrides.username}@example.com`,
    googleId: null,
    avatarImage: null,
    emailVerified: null,
    isActive: true,
    Role: 'USER',
    UserRoles: [{ role: 'USER' }],
    ...overrides,
  }
}

function createGoogleFetchMock(userInfo: Record<string, unknown>) {
  let calls = 0
  const fetchFn = (async (input: string | URL | Request) => {
    calls += 1
    const url = String(input)
    if (url === 'https://oauth2.googleapis.com/token') {
      return new Response(
        JSON.stringify({ access_token: 'google-access-tok' }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      )
    }
    if (url === 'https://www.googleapis.com/oauth2/v3/userinfo') {
      return new Response(JSON.stringify(userInfo), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    throw new Error(`Unexpected fetch URL: ${url}`)
  }) as typeof fetch

  return { fetchFn, getCalls: () => calls }
}

test('Google OAuth start sets an HttpOnly SameSite=Lax state cookie and includes matching state in redirect URL', async () => {
  const { event, res } = createMockEvent({ url: '/api/auth/google' })

  await handleGoogleAuthStart(event, {
    clientId: 'google-client-id',
    redirectUri: 'https://kindrobots.org/api/auth/google/callback',
  })

  assert.equal(res.statusCode, 302)
  assert.equal(res.getHeader('cache-control'), 'no-store')

  const location = String(res.getHeader('location') || '')
  const parsed = new URL(location)
  const queryState = parsed.searchParams.get('state') || ''
  assert.ok(queryState.length >= 32, 'state nonce should be high entropy')
  assert.equal(parsed.searchParams.get('client_id'), 'google-client-id')

  const stateCookieHeader = findSetCookie(
    getSetCookies(res),
    GOOGLE_OAUTH_STATE_COOKIE,
  )
  assert.ok(stateCookieHeader, 'state cookie must be set')
  assert.match(stateCookieHeader, /HttpOnly/i)
  assert.match(stateCookieHeader, /SameSite=Lax/i)
  assert.match(stateCookieHeader, /Path=\/api\/auth\/google/i)

  const cookieState = extractCookieValue(
    getSetCookies(res),
    GOOGLE_OAUTH_STATE_COOKIE,
  )
  assert.equal(cookieState, queryState)
})

test('Google OAuth callback rejects missing or mismatched state cookie with 403 and clears state cookie', async () => {
  clearPendingGoogleHandoffsForTests()

  const { repo } = createFakeUserRepository()
  let tokenMinted = false

  const cases = [
    {
      label: 'missing cookie and query state',
      url: '/api/auth/google/callback?code=abc',
      cookie: undefined,
    },
    {
      label: 'missing cookie with query state',
      url: '/api/auth/google/callback?code=abc&state=forged-state-value',
      cookie: undefined,
    },
    {
      label: 'missing query state with cookie present',
      url: '/api/auth/google/callback?code=abc',
      cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=valid-state-value`,
    },
    {
      label: 'mismatched same-length state',
      url: '/api/auth/google/callback?code=abc&state=valid-state-valuf',
      cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=valid-state-value`,
    },
    {
      label: 'mismatched different-length state',
      url: '/api/auth/google/callback?code=abc&state=short',
      cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=valid-state-value`,
    },
  ]

  for (const testCase of cases) {
    const googleFetch = createGoogleFetchMock({
      sub: 'sub-1',
      email: 'victim@example.com',
      email_verified: true,
    })
    const { event, res } = createMockEvent({
      url: testCase.url,
      cookie: testCase.cookie,
    })

    await assert.rejects(
      () =>
        handleGoogleAuthCallback(event, {
          users: repo,
          createToken: async () => {
            tokenMinted = true
            return 'signed.jwt.value'
          },
          fetchFn: googleFetch.fetchFn,
          clientId: 'cid',
          clientSecret: 'csec',
          redirectUri: 'https://kindrobots.org/api/auth/google/callback',
        }),
      (error: unknown) => (error as { statusCode?: number }).statusCode === 403,
      testCase.label,
    )

    assert.equal(googleFetch.getCalls(), 0, `${testCase.label}: no token call`)
    assert.equal(tokenMinted, false, `${testCase.label}: no token minted`)

    const clearedCookie = findSetCookie(
      getSetCookies(res),
      GOOGLE_OAUTH_STATE_COOKIE,
    )
    assert.ok(clearedCookie, `${testCase.label}: state cookie cleared`)
    assert.match(clearedCookie, /Max-Age=0/i)
  }
})

test('Google OAuth callback refuses unverified Google email with 403 and never signs into existing account', async () => {
  clearPendingGoogleHandoffsForTests()

  const victim = makeUser({ id: 42, username: 'victim' })

  for (const emailVerifiedValue of [false, undefined, 'true', null]) {
    const { repo, created, updated } = createFakeUserRepository([victim])
    const googleFetch = createGoogleFetchMock({
      sub: 'attacker-google-sub',
      email: 'victim@example.com',
      email_verified: emailVerifiedValue,
      name: 'Attacker',
    })
    let tokenMinted = false

    const state = 'valid-csrf-state-1234567890abcdef'
    const { event, res } = createMockEvent({
      url: `/api/auth/google/callback?code=auth-code&state=${state}`,
      cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${state}`,
    })

    await assert.rejects(
      () =>
        handleGoogleAuthCallback(event, {
          users: repo,
          createToken: async () => {
            tokenMinted = true
            return 'leaked.jwt.token'
          },
          fetchFn: googleFetch.fetchFn,
          clientId: 'cid',
          clientSecret: 'csec',
          redirectUri: 'https://kindrobots.org/api/auth/google/callback',
        }),
      (error: unknown) => (error as { statusCode?: number }).statusCode === 403,
    )

    assert.equal(tokenMinted, false)
    assert.equal(created.length, 0)
    assert.equal(updated.length, 0)
    assert.equal(
      findSetCookie(getSetCookies(res), KIND_SESSION_COOKIE),
      undefined,
    )
    assert.equal(
      findSetCookie(getSetCookies(res), GOOGLE_OAUTH_HANDOFF_COOKIE),
      undefined,
    )
  }
})

test('Google OAuth callback refuses inactive users with 403 and mints no session', async () => {
  clearPendingGoogleHandoffsForTests()

  const disabledUser = makeUser({
    id: 77,
    username: 'disabled-user',
    email: 'disabled@example.com',
    googleId: 'sub-77',
    emailVerified: new Date('2026-01-01T00:00:00.000Z'),
    isActive: false,
  })

  const { repo, updated } = createFakeUserRepository([disabledUser])
  const googleFetch = createGoogleFetchMock({
    sub: 'sub-77',
    email: 'disabled@example.com',
    email_verified: true,
    name: 'Disabled User',
  })
  let tokenMinted = false

  const state = 'inactive-user-state-1234567890abcd'
  const { event, res } = createMockEvent({
    url: `/api/auth/google/callback?code=auth-code&state=${state}`,
    cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${state}`,
  })

  await assert.rejects(
    () =>
      handleGoogleAuthCallback(event, {
        users: repo,
        createToken: async () => {
          tokenMinted = true
          return 'should-not-mint.jwt.token'
        },
        fetchFn: googleFetch.fetchFn,
        clientId: 'cid',
        clientSecret: 'csec',
        redirectUri: 'https://kindrobots.org/api/auth/google/callback',
      }),
    (error: unknown) => (error as { statusCode?: number }).statusCode === 403,
  )

  assert.equal(tokenMinted, false)
  assert.equal(updated.length, 0)
  assert.equal(
    findSetCookie(getSetCookies(res), KIND_SESSION_COOKIE),
    undefined,
  )
  assert.equal(
    findSetCookie(getSetCookies(res), GOOGLE_OAUTH_HANDOFF_COOKIE),
    undefined,
  )
})

test('Google OAuth callback refuses Kind Guest (id 10) and mismatched googleId bindings with 403', async () => {
  clearPendingGoogleHandoffsForTests()

  const guestUser = makeUser({
    id: 10,
    username: 'Kind Guest',
    email: 'guest@example.com',
  })
  const boundUser = makeUser({
    id: 66,
    username: 'bound-user',
    email: 'bound@example.com',
    googleId: 'original-google-sub',
  })

  for (const scenario of [
    {
      label: 'Kind Guest account',
      users: [guestUser],
      profile: {
        sub: 'guest-sub',
        email: 'guest@example.com',
        email_verified: true,
      },
    },
    {
      label: 'different Google sub for already-linked account',
      users: [boundUser],
      profile: {
        sub: 'other-google-sub',
        email: 'bound@example.com',
        email_verified: true,
      },
    },
  ]) {
    const { repo, updated } = createFakeUserRepository(scenario.users)
    const googleFetch = createGoogleFetchMock(scenario.profile)
    let tokenMinted = false

    const state = 'bound-check-state-1234567890abcdef'
    const { event, res } = createMockEvent({
      url: `/api/auth/google/callback?code=auth-code&state=${state}`,
      cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${state}`,
    })

    await assert.rejects(
      () =>
        handleGoogleAuthCallback(event, {
          users: repo,
          createToken: async () => {
            tokenMinted = true
            return 'should-not-mint.jwt.token'
          },
          fetchFn: googleFetch.fetchFn,
          clientId: 'cid',
          clientSecret: 'csec',
          redirectUri: 'https://kindrobots.org/api/auth/google/callback',
        }),
      (error: unknown) => (error as { statusCode?: number }).statusCode === 403,
      scenario.label,
    )

    assert.equal(tokenMinted, false, scenario.label)
    assert.equal(updated.length, 0, scenario.label)
    assert.equal(
      findSetCookie(getSetCookies(res), KIND_SESSION_COOKIE),
      undefined,
      scenario.label,
    )
    assert.equal(
      findSetCookie(getSetCookies(res), GOOGLE_OAUTH_HANDOFF_COOKIE),
      undefined,
      scenario.label,
    )
  }
})

test('Google OAuth callback redirects to /auth/google without JWT in query string and exchanges single-use HttpOnly handoff once', async () => {
  clearPendingGoogleHandoffsForTests()

  const existingUser = makeUser({
    id: 55,
    username: 'alice',
    UserRoles: [{ role: 'USER' }, { role: 'FAMILY' }],
    password: '$2a$10$secret-password-hash',
    apiKey: 'secret-api-key',
    token: 'legacy-stored-token',
  })

  const { repo, rows } = createFakeUserRepository([existingUser])
  const googleFetch = createGoogleFetchMock({
    sub: 'google-sub-55',
    email: 'Alice@Example.com',
    email_verified: true,
    name: 'Alice',
    picture: 'https://example.com/alice.png',
  })

  const state = 'valid-oauth-state-nonce-1234567890'
  const signedJwt = 'header.payload.signature'
  const nowMs = 1_800_000_000_000

  const callbackCtx = createMockEvent({
    url: `/api/auth/google/callback?code=good-code&state=${state}`,
    cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${state}`,
  })

  await handleGoogleAuthCallback(callbackCtx.event, {
    users: repo,
    createToken: async () => signedJwt,
    fetchFn: googleFetch.fetchFn,
    clientId: 'cid',
    clientSecret: 'csec',
    redirectUri: 'https://kindrobots.org/api/auth/google/callback',
    now: () => nowMs,
  })

  assert.equal(callbackCtx.res.statusCode, 302)
  const location = String(callbackCtx.res.getHeader('location') || '')
  assert.equal(location, '/auth/google')
  assert.equal(location.includes(signedJwt), false)
  assert.equal(location.includes('token='), false)

  const callbackCookies = getSetCookies(callbackCtx.res)
  const sessionCookie = findSetCookie(callbackCookies, KIND_SESSION_COOKIE)
  assert.ok(sessionCookie)
  assert.match(sessionCookie, /HttpOnly/i)
  assert.equal(
    extractCookieValue(callbackCookies, KIND_SESSION_COOKIE),
    signedJwt,
  )

  const handoffCookieHeader = findSetCookie(
    callbackCookies,
    GOOGLE_OAUTH_HANDOFF_COOKIE,
  )
  assert.ok(handoffCookieHeader)
  assert.match(handoffCookieHeader, /HttpOnly/i)
  assert.match(handoffCookieHeader, /SameSite=Lax/i)
  assert.match(handoffCookieHeader, /Path=\/api\/auth\/google/i)

  const handoffCode = extractCookieValue(
    callbackCookies,
    GOOGLE_OAUTH_HANDOFF_COOKIE,
  )
  assert.ok(handoffCode && handoffCode !== signedJwt)

  const persisted = rows.get(55)
  assert.equal(persisted?.googleId, 'google-sub-55')
  assert.ok(persisted?.emailVerified instanceof Date)
  assert.equal(persisted?.avatarImage, 'https://example.com/alice.png')

  const exchangeCtx = createMockEvent({
    url: '/api/auth/google/session',
    method: 'POST',
    cookie: `${GOOGLE_OAUTH_HANDOFF_COOKIE}=${handoffCode}`,
  })

  const exchangeResult = await handleGoogleSessionExchange(exchangeCtx.event, {
    users: repo,
    now: () => nowMs + 5_000,
  })

  assert.equal(exchangeResult.success, true)
  assert.equal(exchangeResult.data.id, 55)
  assert.equal(exchangeResult.data.token, signedJwt)
  assert.deepEqual(exchangeResult.data.roles, ['USER', 'FAMILY'])
  assert.equal('password' in exchangeResult.data, false)
  assert.equal('apiKey' in exchangeResult.data, false)

  const clearedHandoff = findSetCookie(
    getSetCookies(exchangeCtx.res),
    GOOGLE_OAUTH_HANDOFF_COOKIE,
  )
  assert.ok(clearedHandoff && /Max-Age=0/i.test(clearedHandoff))

  const replayCtx = createMockEvent({
    url: '/api/auth/google/session',
    method: 'POST',
    cookie: `${GOOGLE_OAUTH_HANDOFF_COOKIE}=${handoffCode}`,
  })

  await assert.rejects(
    () =>
      handleGoogleSessionExchange(replayCtx.event, {
        users: repo,
        now: () => nowMs + 6_000,
      }),
    (error: unknown) => (error as { statusCode?: number }).statusCode === 401,
  )
})

test('Google session exchange refuses expired handoff and deactivated accounts', async () => {
  clearPendingGoogleHandoffsForTests()

  const activeUser = makeUser({
    id: 88,
    username: 'bob',
    googleId: 'sub-88',
    emailVerified: new Date('2026-01-01T00:00:00.000Z'),
  })

  const { repo, rows } = createFakeUserRepository([activeUser])
  const nowMs = 1_800_000_000_000
  const state = 'state-for-expiry-test-1234567890ab'

  const cb1 = createMockEvent({
    url: `/api/auth/google/callback?code=c1&state=${state}`,
    cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${state}`,
  })
  await handleGoogleAuthCallback(cb1.event, {
    users: repo,
    createToken: async () => 'jwt.one.sig',
    fetchFn: createGoogleFetchMock({
      sub: 'sub-88',
      email: 'bob@example.com',
      email_verified: true,
    }).fetchFn,
    clientId: 'cid',
    clientSecret: 'csec',
    redirectUri: 'https://kindrobots.org/api/auth/google/callback',
    now: () => nowMs,
  })
  const expiredCode = extractCookieValue(
    getSetCookies(cb1.res),
    GOOGLE_OAUTH_HANDOFF_COOKIE,
  )
  assert.ok(expiredCode)

  const expiredExchange = createMockEvent({
    url: '/api/auth/google/session',
    method: 'POST',
    cookie: `${GOOGLE_OAUTH_HANDOFF_COOKIE}=${expiredCode}`,
  })
  await assert.rejects(
    () =>
      handleGoogleSessionExchange(expiredExchange.event, {
        users: repo,
        now: () => nowMs + 3 * 60 * 1000,
      }),
    (error: unknown) => (error as { statusCode?: number }).statusCode === 401,
  )

  const cb2 = createMockEvent({
    url: `/api/auth/google/callback?code=c2&state=${state}`,
    cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=${state}`,
  })
  await handleGoogleAuthCallback(cb2.event, {
    users: repo,
    createToken: async () => 'jwt.two.sig',
    fetchFn: createGoogleFetchMock({
      sub: 'sub-88',
      email: 'bob@example.com',
      email_verified: true,
    }).fetchFn,
    clientId: 'cid',
    clientSecret: 'csec',
    redirectUri: 'https://kindrobots.org/api/auth/google/callback',
    now: () => nowMs,
  })
  const codeBeforeDeactivate = extractCookieValue(
    getSetCookies(cb2.res),
    GOOGLE_OAUTH_HANDOFF_COOKIE,
  )
  assert.ok(codeBeforeDeactivate)

  const row = rows.get(88)
  assert.ok(row)
  row.isActive = false

  const deactivatedExchange = createMockEvent({
    url: '/api/auth/google/session',
    method: 'POST',
    cookie: `${GOOGLE_OAUTH_HANDOFF_COOKIE}=${codeBeforeDeactivate}`,
  })
  await assert.rejects(
    () =>
      handleGoogleSessionExchange(deactivatedExchange.event, {
        users: repo,
        now: () => nowMs + 1_000,
      }),
    (error: unknown) => (error as { statusCode?: number }).statusCode === 403,
  )

  const clearedSession = findSetCookie(
    getSetCookies(deactivatedExchange.res),
    KIND_SESSION_COOKIE,
  )
  assert.ok(clearedSession && /Max-Age=0/i.test(clearedSession))
})
