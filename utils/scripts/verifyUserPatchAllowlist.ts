import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  USER_SELF_PATCH_BOOL_FIELDS,
  USER_SELF_PATCH_DATE_FIELDS,
  USER_SELF_PATCH_ENUM_FIELDS,
  USER_SELF_PATCH_ID_FIELDS,
  USER_SELF_PATCH_JSON_FIELDS,
  USER_SELF_PATCH_TEXT_FIELDS,
  buildSelfServiceUserPatch,
} from '../../server/utils/userSelfPatch'
import { forbidText, requireText } from './lib/sourceText'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function read(path: string): string {
  return readFileSync(resolve(root, path), 'utf8')
}

const forbiddenColumns = [
  'Role',
  'roles',
  'UserRoles',
  'karma',
  'mana',
  'manaCap',
  'questPoints',
  'clickRecord',
  'matchRecord',
  'lastReward',
  'signupBonusGiven',
  'lastManaRefill',
  'tokens',
  'earnedTokens',
  'isMember',
  'memberUntil',
  'stripeCustomerId',
  'stripeSubscriptionId',
  'brevoContactId',
  'referralCode',
  'isRestricted',
  'restrictedAt',
  'restrictedById',
  'restrictedReason',
  'isActive',
  'isGuest',
  'apiKey',
  'token',
  'password',
  'emailVerified',
  'googleId',
  'googleEmail',
  'id',
  'createdAt',
  'updatedAt',
  'newsletterConfirmedAt',
] as const

const allAllowlistedFields = new Set<string>([
  ...USER_SELF_PATCH_TEXT_FIELDS,
  ...USER_SELF_PATCH_BOOL_FIELDS,
  ...USER_SELF_PATCH_JSON_FIELDS,
  ...USER_SELF_PATCH_DATE_FIELDS,
  ...USER_SELF_PATCH_ID_FIELDS,
  ...Object.keys(USER_SELF_PATCH_ENUM_FIELDS),
  'smartBar',
])

for (const column of forbiddenColumns) {
  assert.equal(
    allAllowlistedFields.has(column),
    false,
    `Privileged column ${column} must not appear in any self-service PATCH allowlist`,
  )
}

const mixedPayload: Record<string, unknown> = {
  username: 'kind-member',
  bio: 'hello',
  isPublic: 'true',
  showMature: 0,
  messagePolicy: 'FRIENDS',
  newsletterFrequency: 'WEEKLY',
  smartBar: '3, 1, 3, -2, abc',
  artImageId: '12',
  birthday: '1990-05-01T00:00:00.000Z',
  vibes: ['cozy', 'bright'],
  Role: 'ADMIN',
  roles: ['ADMIN'],
  karma: 99999,
  mana: 99999,
  isMember: true,
  memberUntil: '2099-01-01T00:00:00.000Z',
  stripeCustomerId: 'cus_fake',
  isRestricted: false,
  isActive: false,
  apiKey: 'spoofed-key',
  token: 'spoofed-token',
  password: 'spoofed-password',
  emailVerified: '2026-01-01T00:00:00.000Z',
  googleId: 'spoofed-google-id',
  id: 1,
}

const sanitized = buildSelfServiceUserPatch(mixedPayload)
for (const column of forbiddenColumns) {
  assert.equal(
    column in sanitized,
    false,
    `Privileged column ${column} leaked into self-service PATCH updateData`,
  )
}

assert.equal(sanitized.username, 'kind-member')
assert.equal(sanitized.bio, 'hello')
assert.equal(sanitized.isPublic, true)
assert.equal(sanitized.showMature, false)
assert.equal(sanitized.messagePolicy, 'FRIENDS')
assert.equal(sanitized.newsletterFrequency, 'WEEKLY')
assert.equal(sanitized.smartBar, '3,1')
assert.equal(sanitized.artImageId, 12)
assert.ok(sanitized.birthday instanceof Date)
assert.equal(sanitized.vibes, '["cozy","bright"]')

assert.throws(
  () =>
    buildSelfServiceUserPatch({
      Role: 'ADMIN',
      karma: 500,
      isMember: true,
      apiKey: 'spoofed',
      password: 'spoofed',
    }),
  (error: unknown) =>
    error instanceof Error &&
    (error as { statusCode?: number }).statusCode === 400,
  'Privileged-only self-service PATCH must reject with 400',
)

assert.throws(
  () => buildSelfServiceUserPatch({ messagePolicy: 'INVALID_POLICY' }),
  (error: unknown) =>
    error instanceof Error &&
    (error as { statusCode?: number }).statusCode === 400,
  'Invalid enum value must be ignored and reject empty patch with 400',
)

assert.throws(
  () =>
    buildSelfServiceUserPatch({
      avatarImage: 'data:image/png;base64,AAAA',
    }),
  (error: unknown) =>
    error instanceof Error &&
    (error as { statusCode?: number }).statusCode === 400,
  'Inline data-URL avatar without artImageId must reject with 400',
)

const avatarWithId = buildSelfServiceUserPatch({
  avatarImage: 'data:image/png;base64,AAAA',
  artImageId: 5,
})
assert.equal('avatarImage' in avatarWithId, false)
assert.equal(avatarWithId.artImageId, 5)

const prototypeKeys = buildSelfServiceUserPatch({
  constructor: 'Object',
  toString: 'fn',
  bio: 'safe',
})
assert.equal(Object.hasOwn(prototypeKeys, 'constructor'), false)
assert.equal(Object.hasOwn(prototypeKeys, 'toString'), false)
assert.equal(prototypeKeys.bio, 'safe')

const patchRoute = read('server/api/users/[id].patch.ts')
const cypressSpec = read('cypress/e2e/api/users.cy.ts')

requireText(
  patchRoute,
  'buildSelfServiceUserPatch(body)',
  'User patch allowlist wiring',
)
forbidText(patchRoute, 'const DENY = new Set(', 'User patch blocklist removed')
requireText(
  patchRoute,
  'user?.id !== userId',
  'User patch ownership verification',
)
requireText(
  cypressSpec,
  'ignores privileged fields on self-service update',
  'User patch deployed regression',
)

console.log('User patch allowlist contract passed.')
