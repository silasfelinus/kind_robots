import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { readFileSync } from 'node:fs'
import { decodeJwt, SignJWT } from 'jose'
import {
  issueFirstPartyDelegation,
  validateFirstPartyDelegation,
} from '../../server/utils/firstPartyDelegation'
import { parseFirstPartyClientsJson } from '../../utils/firstPartySsoContract'
import { stripComments } from '../../utils/scripts/lib/sourceText'

const TEST_JWT_SECRET = 'test-first-party-delegation-secret-32-bytes'
const runtimeGlobal = globalThis as typeof globalThis & {
  useRuntimeConfig?: () => { jwtSecret: string }
}
runtimeGlobal.useRuntimeConfig = () => ({ jwtSecret: TEST_JWT_SECRET })

const client = parseFirstPartyClientsJson(
  process.env.FIRST_PARTY_SSO_CLIENTS_JSON,
)[0]!
const token = await issueFirstPartyDelegation({ userId: 42, client })

const verified = await validateFirstPartyDelegation(token)
assert.deepEqual(verified, { userId: 42, clientId: client.id })

const payload = decodeJwt(token)
assert.equal(payload.sub, '42')
assert.equal(payload.aud, client.id)
assert.equal(payload.iss, 'kind-robots:first-party')
assert.equal(payload.kind, 'first-party-delegation')
assert.equal(payload.clientId, client.id)
assert.equal('id' in payload, false)

const parts = token.split('.')
const lastChar = parts[2]!.slice(-1)
const flipped = lastChar === 'A' ? 'B' : 'A'
const tampered = `${parts[0]}.${parts[1]}.${parts[2]!.slice(0, -1)}${flipped}`
assert.equal(await validateFirstPartyDelegation(tampered), null)

const wrongSecretKey = crypto.createSecretKey(
  Buffer.from('wrong-secret-key-for-delegation-test', 'utf8'),
)
const wrongSecretToken = await new SignJWT({
  kind: 'first-party-delegation',
  clientId: client.id,
})
  .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
  .setSubject('42')
  .setIssuer('kind-robots:first-party')
  .setAudience(client.id)
  .setIssuedAt()
  .setExpirationTime('1h')
  .sign(wrongSecretKey)
assert.equal(await validateFirstPartyDelegation(wrongSecretToken), null)

const validSecretKey = crypto.createSecretKey(
  Buffer.from(TEST_JWT_SECRET, 'utf8'),
)

const wrongKindToken = await new SignJWT({
  kind: 'session',
  clientId: client.id,
})
  .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
  .setSubject('42')
  .setIssuer('kind-robots:first-party')
  .setAudience(client.id)
  .setIssuedAt()
  .setExpirationTime('1h')
  .sign(validSecretKey)
assert.equal(await validateFirstPartyDelegation(wrongKindToken), null)

const wrongIssuerToken = await new SignJWT({
  kind: 'first-party-delegation',
  clientId: client.id,
})
  .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
  .setSubject('42')
  .setIssuer('untrusted-issuer')
  .setAudience(client.id)
  .setIssuedAt()
  .setExpirationTime('1h')
  .sign(validSecretKey)
assert.equal(await validateFirstPartyDelegation(wrongIssuerToken), null)

const wrongAudienceToken = await new SignJWT({
  kind: 'first-party-delegation',
  clientId: client.id,
})
  .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
  .setSubject('42')
  .setIssuer('kind-robots:first-party')
  .setAudience('other-client')
  .setIssuedAt()
  .setExpirationTime('1h')
  .sign(validSecretKey)
assert.equal(await validateFirstPartyDelegation(wrongAudienceToken), null)

const unknownClientToken = await new SignJWT({
  kind: 'first-party-delegation',
  clientId: 'evil-client',
})
  .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
  .setSubject('42')
  .setIssuer('kind-robots:first-party')
  .setAudience('evil-client')
  .setIssuedAt()
  .setExpirationTime('1h')
  .sign(validSecretKey)
assert.equal(await validateFirstPartyDelegation(unknownClientToken), null)

const invalidSubToken = await new SignJWT({
  kind: 'first-party-delegation',
  clientId: client.id,
})
  .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
  .setSubject('0')
  .setIssuer('kind-robots:first-party')
  .setAudience(client.id)
  .setIssuedAt()
  .setExpirationTime('1h')
  .sign(validSecretKey)
assert.equal(await validateFirstPartyDelegation(invalidSubToken), null)

const expiredToken = await new SignJWT({
  kind: 'first-party-delegation',
  clientId: client.id,
})
  .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
  .setSubject('42')
  .setIssuer('kind-robots:first-party')
  .setAudience(client.id)
  .setIssuedAt(Math.floor(Date.now() / 1000) - 120)
  .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
  .sign(validSecretKey)
assert.equal(await validateFirstPartyDelegation(expiredToken), null)

assert.equal(await validateFirstPartyDelegation(''), null)
assert.equal(await validateFirstPartyDelegation('not-a-jwt'), null)

const readCode = (path: string) => stripComments(readFileSync(path, 'utf8'))

const googleExchange = readCode(
  'server/api/auth/first-party/google/exchange.post.ts',
)
const codeExchange = readCode('server/api/auth/first-party/exchange.post.ts')
const passwordExchange = readCode(
  'server/api/auth/first-party/password.post.ts',
)
const authGuard = readCode('server/utils/authGuard.ts')

for (const source of [googleExchange, codeExchange, passwordExchange]) {
  assert.match(source, /issueFirstPartyDelegation/)
  assert.match(source, /delegationToken/)
}

assert.match(passwordExchange, /findFirstPartyClient/)
assert.match(passwordExchange, /validateUserCredentials/)
assert.match(passwordExchange, /assertAuthAttemptAllowed\(event, username\)/)
assert.match(passwordExchange, /recordAuthFailure\(event, username\)/)
assert.match(passwordExchange, /clearAuthFailures\(event, username\)/)

assert.match(authGuard, /'first-party-delegation'/)
assert.match(authGuard, /validateFirstPartyDelegationAuth\(bearerToken\)/)
assert.match(authGuard, /clientId:\s*delegation\.clientId/)
assert.match(authGuard, /isAdmin:\s*false/)
assert.match(
  authGuard,
  /auth\.kind === 'agent-credential' \|\| auth\.kind === 'first-party-delegation'/,
)

assert.doesNotMatch(googleExchange, /return\s+\{[^}]*access_token/s)

console.log('First-party BFF delegation contract OK')
