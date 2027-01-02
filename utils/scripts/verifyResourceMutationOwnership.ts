import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  assertOwnershipIsUnchanged,
} from '../../server/api/resources/compatibility'
import { forbidPattern, forbidText, requireText } from './lib/sourceText'

assertOwnershipIsUnchanged({ name: 'Renamed' }, 7)
assertOwnershipIsUnchanged({ name: 'Renamed' }, null)
assertOwnershipIsUnchanged({ userId: 7 }, 7)

for (const [body, existingUserId] of [
  [{ userId: 9 }, 7],
  [{ userId: 7 }, null],
  [{ userId: null }, 7],
  [{ userId: 'abc' }, 7],
] as const) {
  assert.throws(
    () => assertOwnershipIsUnchanged(body, existingUserId),
    (error: unknown) =>
      error instanceof Error &&
      (error as { statusCode?: number }).statusCode === 400,
    'assertOwnershipIsUnchanged must reject ownership reassignment',
  )
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function read(path: string): string {
  return readFileSync(resolve(root, path), 'utf8')
}

const createHelper = read('server/api/resources/create.ts')
const createRoute = read('server/api/resources/index.post.ts')
const batchRoute = read('server/api/resources/batch.post.ts')
const patchRoute = read('server/api/resources/[id].patch.ts')
const cypressSpec = read('cypress/e2e/api/resources.cy.ts')

requireText(
  createHelper,
  'assertOwnershipMatchesAuthentication(entry, authenticatedUserId)',
  'Resource create ownership boundary',
)
requireText(
  createHelper,
  'User: { connect: { id: authenticatedUserId } }',
  'Resource create authenticated ownership',
)
forbidText(createHelper, 'canAssignUserId', 'Resource create payload ownership')
forbidText(createHelper, 'fallbackUserId', 'Resource create payload ownership')

requireText(
  createRoute,
  'authenticatedUserId: user.id',
  'Resource create caller identity',
)
forbidText(createRoute, 'kind', 'Resource create elevated identity assignment')

requireText(
  batchRoute,
  'authenticatedUserId: user.id',
  'Resource batch caller identity',
)
forbidText(batchRoute, 'canAssignUserId', 'Resource batch payload ownership')
forbidText(batchRoute, 'fallbackUserId', 'Resource batch payload ownership')

requireText(
  patchRoute,
  'assertOwnershipIsUnchanged(body, existingResource.userId)',
  'Resource patch ownership boundary',
)
requireText(patchRoute, 'userId: _userId', 'Resource patch ownership stripping')
forbidPattern(patchRoute, /\bUser\s*:/, 'Resource patch ownership relation')
forbidText(
  patchRoute,
  'Only admins can reassign Resource ownership',
  'Resource patch admin reassignment',
)

requireText(
  cypressSpec,
  'rejects Resource creation with spoofed ownership',
  'Resource create deployed regression',
)
requireText(
  cypressSpec,
  'rejects spoofed ownership in Resource batches',
  'Resource batch deployed regression',
)
requireText(
  cypressSpec,
  'rejects Resource ownership reassignment on update',
  'Resource patch deployed regression',
)

requireText(
  createHelper,
  'export const resourceCreateFields = new Set<string>([',
  'Resource create allowlist',
)
requireText(
  createRoute,
  'resourceCreateFields',
  'Resource create field boundary wiring',
)
requireText(
  cypressSpec,
  'rejects unknown fields on Resource creation',
  'Resource create input boundary deployed regression',
)

console.log('Resource mutation ownership contract passed.')
