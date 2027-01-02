import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { createEvent, type H3Event } from 'h3'
import {
  assertAuthAttemptAllowed,
  clearAuthFailures,
  recordAuthFailure,
} from '../../server/utils/authAttemptLimit'
import { stripComments } from '../../utils/scripts/lib/sourceText'

type MockResponse = {
  statusCode: number
  headers: Record<string, string | string[]>
  setHeader: (name: string, value: string | string[] | number) => void
  getHeader: (name: string) => string | string[] | undefined
  getHeaders: () => Record<string, string | string[]>
  removeHeader: (name: string) => void
}

function createIpEvent(ip: string): { event: H3Event; res: MockResponse } {
  const req = Object.assign(new EventEmitter(), {
    url: '/api/auth/login',
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    socket: { remoteAddress: ip },
  })
  const headers: Record<string, string | string[]> = {}
  const res: MockResponse = {
    statusCode: 200,
    headers,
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
      Reflect.deleteProperty(headers, name.toLowerCase())
    },
  }
  return { event: createEvent(req as never, res as never), res }
}

function assertThrottled(ip: string, username: string): void {
  const { event, res } = createIpEvent(ip)
  assert.throws(
    () => assertAuthAttemptAllowed(event, username),
    (error: unknown) =>
      error instanceof Error &&
      (error as { statusCode?: number }).statusCode === 429,
  )
  const retryAfter = Number(res.getHeader('retry-after'))
  assert.ok(
    Number.isInteger(retryAfter) && retryAfter >= 1,
    `Expected positive Retry-After header, got ${String(res.getHeader('retry-after'))}`,
  )
}

const pairIp = '203.0.113.10'
for (let attempt = 0; attempt < 4; attempt += 1) {
  const { event } = createIpEvent(pairIp)
  assertAuthAttemptAllowed(event, 'Alice')
  recordAuthFailure(event, 'Alice')
}

assertAuthAttemptAllowed(createIpEvent(pairIp).event, 'alice')
recordAuthFailure(createIpEvent(pairIp).event, '  ALICE  ')

assertThrottled(pairIp, 'alice')
assertThrottled(pairIp, '  Alice  ')

assertAuthAttemptAllowed(createIpEvent(pairIp).event, 'bob')
assertAuthAttemptAllowed(createIpEvent('203.0.113.11').event, 'alice')

clearAuthFailures(createIpEvent(pairIp).event, 'ALICE')
assertAuthAttemptAllowed(createIpEvent(pairIp).event, 'alice')

const ipFlood = '203.0.113.20'
for (let index = 0; index < 20; index += 1) {
  const username = `spray-user-${index}`
  const { event } = createIpEvent(ipFlood)
  assertAuthAttemptAllowed(event, username)
  recordAuthFailure(event, username)
}

assertThrottled(ipFlood, 'brand-new-user')
assertAuthAttemptAllowed(createIpEvent('203.0.113.21').event, 'brand-new-user')

const login = stripComments(
  readFileSync('server/api/auth/login.post.ts', 'utf8'),
)
assert.match(login, /assertAuthAttemptAllowed\(event, safeUsername\)/)
assert.match(login, /recordAuthFailure\(event, safeUsername\)/)
assert.match(login, /clearAuthFailures\(event, safeUsername\)/)
assert.match(login, /isError\(error\)/)
assert.match(login, /sendError\(event, error\)/)

console.log('Login throttle contract OK')
