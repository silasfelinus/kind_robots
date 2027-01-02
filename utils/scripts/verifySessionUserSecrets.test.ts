import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  SESSION_USER_SECRET_FIELDS,
  toSessionUser,
  withoutUserSecrets,
} from '../../server/utils/sessionUser'
import { stripComments } from './lib/sourceText'

const row = {
  id: 42,
  username: 'sample',
  Role: 'USER',
  password: '$2a$10$hash',
  apiKey: 'personal-api-key',
  token: 'legacy-token',
  UserRoles: [{ role: 'FAMILY' }, { role: 'USER' }],
}

const sessionUser = toSessionUser(row) as Record<string, unknown>
for (const field of SESSION_USER_SECRET_FIELDS) {
  assert.equal(field in sessionUser, false, `${field} must not be returned`)
}
assert.equal('UserRoles' in sessionUser, false)
assert.deepEqual(sessionUser.roles, ['USER', 'FAMILY'])
assert.equal(sessionUser.username, 'sample')

const nullableRow = {
  id: 43,
  username: 'nullable-secrets',
  Role: 'USER',
  password: null,
  apiKey: undefined,
  token: '',
  UserRoles: [{ role: 'USER' }, { role: 'ADMIN' }, { role: 'ADMIN' }],
}
const nullableSession = toSessionUser(nullableRow) as Record<string, unknown>
for (const field of SESSION_USER_SECRET_FIELDS) {
  assert.equal(
    field in nullableSession,
    false,
    `${field} key must be omitted even when empty or null`,
  )
}
assert.deepEqual(nullableSession.roles, ['USER', 'ADMIN'])

const registered = withoutUserSecrets(row) as Record<string, unknown>
for (const field of SESSION_USER_SECRET_FIELDS) {
  assert.equal(field in registered, false, `${field} must not be returned`)
}

const readCode = (path: string) => stripComments(readFileSync(path, 'utf8'))

const tokenRoute = readCode('server/api/auth/validate/token.ts')
assert.match(tokenRoute, /toSessionUser\(row\)/)
assert.doesNotMatch(tokenRoute, /\.\.\.user,/)

const authIndex = readCode('server/api/auth/index.ts')
assert.match(authIndex, /user: toSessionUser\(user\)/)

const googleOAuth = readCode('server/utils/googleOAuth.ts')
assert.match(googleOAuth, /\.\.\.toSessionUser\(row\)/)

const registerRoute = readCode('server/api/users/register.post.ts')
assert.match(registerRoute, /withoutUserSecrets\(result\.user\)/)

const userPatchRoute = readCode('server/api/users/[id].patch.ts')
assert.match(
  userPatchRoute,
  /include:\s*\{\s*UserRoles:\s*\{\s*select:\s*\{\s*role:\s*true\s*\}\s*\}\s*\}/,
)
assert.match(userPatchRoute, /const data = toSessionUser\(row\)/)

const userById = readCode('server/api/users/[id].get.ts')
for (const field of SESSION_USER_SECRET_FIELDS) {
  assert.doesNotMatch(
    userById,
    new RegExp(`\\b${field}\\b`),
    `server/api/users/[id].get.ts must not select or return ${field}`,
  )
}

const userMe = readCode('server/api/users/me.get.ts')
for (const field of SESSION_USER_SECRET_FIELDS) {
  assert.doesNotMatch(
    userMe,
    new RegExp(`\\b${field}\\b`),
    `server/api/users/me.get.ts must not select or return ${field}`,
  )
}

const userStore = readCode('stores/userStore.ts')
assert.doesNotMatch(userStore, /user\.value\?\.apiKey/)

console.log('session user secrets contract passed')
