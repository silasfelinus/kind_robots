import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { AuthUser } from '../../server/utils/authUser'
import { forbidText, requireText } from './lib/sourceText'

process.env.DATABASE_URL ??= 'mysql://user:pass@127.0.0.1:3306/kindrobots'
const runtimeGlobal = globalThis as typeof globalThis & {
  useRuntimeConfig?: () => Record<string, unknown>
}
runtimeGlobal.useRuntimeConfig ??= () => ({})

const {
  assertServerCreateOwnership,
  assertServerOwnershipUnchanged,
  buildServerCreateData,
} = await import('../../server/utils/serverApi')

assertServerCreateOwnership({}, 5)
assertServerCreateOwnership({ userId: 5 }, 5)
for (const spoofed of [{ userId: 9 }, { userId: null }, { userId: '9' }]) {
  assert.throws(
    () => assertServerCreateOwnership(spoofed, 5),
    (error: unknown) =>
      error instanceof Error &&
      (error as { statusCode?: number }).statusCode === 400,
    'assertServerCreateOwnership must reject foreign or invalid userId',
  )
}

assertServerOwnershipUnchanged({}, 5)
assertServerOwnershipUnchanged({}, null)
assertServerOwnershipUnchanged({ userId: 5 }, 5)
for (const [body, existingUserId] of [
  [{ userId: 9 }, 5],
  [{ userId: 5 }, null],
  [{ userId: null }, 5],
] as const) {
  assert.throws(
    () => assertServerOwnershipUnchanged(body, existingUserId),
    (error: unknown) =>
      error instanceof Error &&
      (error as { statusCode?: number }).statusCode === 400,
    'assertServerOwnershipUnchanged must reject ownership reassignment',
  )
}

const adminUser = {
  id: 1,
  username: 'admin',
  designerName: null,
  isAdmin: true,
  roles: [],
} as unknown as AuthUser

assert.throws(
  () =>
    buildServerCreateData(
      { title: 'Relay', baseUrl: 'https://relay.example', userId: 99 },
      adminUser,
    ),
  (error: unknown) =>
    error instanceof Error &&
    (error as { statusCode?: number }).statusCode === 400,
  'buildServerCreateData must reject spoofed userId even for admins',
)

const regularUser = {
  id: 7,
  username: 'member',
  designerName: null,
  isAdmin: false,
  roles: [],
} as unknown as AuthUser

const created = buildServerCreateData(
  {
    title: 'My Node',
    baseUrl: 'https://node.example',
    isOfficial: true,
    isDefault: true,
  },
  regularUser,
)
assert.equal(created.userId, 7)
assert.equal(created.isOfficial, false)
assert.equal(created.isDefault, false)

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function read(path: string): string {
  return readFileSync(resolve(root, path), 'utf8')
}

const serverApi = read('server/utils/serverApi.ts')
const createRoute = read('server/api/server/index.post.ts')
const batchRoute = read('server/api/server/batch.post.ts')
const patchRoute = read('server/api/server/[id].patch.ts')
const cypressSpec = read('cypress/e2e/api/server-ownership.cy.ts')
const createBoundarySpec = read(
  'cypress/e2e/api/server-create-boundaries.cy.ts',
)

requireText(
  serverApi,
  'assertServerCreateOwnership(input, user.id)',
  'Server create ownership boundary',
)
requireText(
  serverApi,
  'userId: user.id',
  'Server authenticated owner assignment',
)
requireText(
  serverApi,
  'export function assertServerOwnershipUnchanged(',
  'Server update ownership boundary',
)
forbidText(
  serverApi,
  'user.isAdmin && cleanInt(input.userId)',
  'Server elevated create ownership selection',
)
forbidText(serverApi, 'data.userId =', 'Server ownership reassignment write')

requireText(
  createRoute,
  'buildServerCreateData(safeBody, user)',
  'Server singular create shared boundary',
)
requireText(
  batchRoute,
  'buildServerCreateData(safeBody, user)',
  'Server batch create shared boundary',
)
requireText(
  patchRoute,
  'assertServerOwnershipUnchanged(safeBody, server.userId)',
  'Server patch ownership rejection',
)

requireText(
  cypressSpec,
  'does not let elevated credentials assign Server ownership on create',
  'Server create deployed regression',
)
requireText(
  cypressSpec,
  'does not let elevated credentials assign Server ownership in batches',
  'Server batch deployed regression',
)
requireText(
  cypressSpec,
  'does not let elevated credentials reassign Server ownership',
  'Server patch deployed regression',
)
requireText(
  cypressSpec,
  'adminHeaders(adminToken)',
  'Server elevated credential coverage',
)

requireText(
  createRoute,
  'const serverCreateFields = new Set<string>([',
  'Server create allowlist',
)
requireText(
  createRoute,
  "assertOnlyFields(safeBody, serverCreateFields, 'Server')",
  'Server create field boundary wiring',
)
requireText(
  createBoundarySpec,
  'rejects unknown fields on Server creation',
  'Server create input boundary deployed regression',
)

console.log('Server mutation ownership contract passed.')
