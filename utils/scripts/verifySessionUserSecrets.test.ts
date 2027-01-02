import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  SESSION_USER_SECRET_FIELDS,
  toSessionUser,
  withoutUserSecrets,
} from '../../server/utils/sessionUser'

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

const registered = withoutUserSecrets(row) as Record<string, unknown>
for (const field of SESSION_USER_SECRET_FIELDS) {
  assert.equal(field in registered, false, `${field} must not be returned`)
}

const tokenRoute = readFileSync('server/api/auth/validate/token.ts', 'utf8')
assert.match(tokenRoute, /toSessionUser\(row\)/)
assert.doesNotMatch(tokenRoute, /\.\.\.user,/)

const authIndex = readFileSync('server/api/auth/index.ts', 'utf8')
assert.match(authIndex, /user: toSessionUser\(user\)/)

const registerRoute = readFileSync('server/api/users/register.post.ts', 'utf8')
assert.match(registerRoute, /withoutUserSecrets\(result\.user\)/)

const userPatchRoute = readFileSync('server/api/users/[id].patch.ts', 'utf8')
assert.match(
  userPatchRoute,
  /include:\s*\{\s*UserRoles:\s*\{\s*select:\s*\{\s*role:\s*true\s*\}\s*\}\s*\}/,
)
assert.match(userPatchRoute, /const data = toSessionUser\(row\)/)

const userById = readFileSync('server/api/users/[id].get.ts', 'utf8')
assert.doesNotMatch(userById, /apiKey/)

const userStore = readFileSync('stores/userStore.ts', 'utf8')
assert.doesNotMatch(userStore, /user\.value\?\.apiKey/)

console.log('session user secrets contract passed')
