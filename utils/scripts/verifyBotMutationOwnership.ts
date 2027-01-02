import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { forbidPattern, forbidText, requireText } from './lib/sourceText'

process.env.DATABASE_URL ??= 'mysql://user:pass@127.0.0.1:3306/kindrobots'

const { assertOwnershipIsServerManaged } = await import(
  '../../server/utils/botWriteGuards'
)

for (const spoofed of [
  { name: 'Bot', userId: 99 },
  { name: 'Bot', userId: 1 },
  { name: 'Bot', userId: null },
  { name: 'Bot', userId: undefined },
]) {
  assert.throws(
    () => assertOwnershipIsServerManaged(spoofed),
    (error: unknown) =>
      error instanceof Error &&
      (error as { statusCode?: number }).statusCode === 400,
    'assertOwnershipIsServerManaged must reject any payload with userId',
  )
}
assertOwnershipIsServerManaged({ name: 'Bot' })

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function read(path: string): string {
  return readFileSync(resolve(root, path), 'utf8')
}

const createRoute = read('server/api/bots/index.post.ts')
const patchRoute = read('server/api/bots/[id].patch.ts')
const batchRoute = read('server/api/bots/batch.post.ts')
const relations = read('server/api/bots/relations.ts')
const clientHelper = read('stores/helpers/botHelper.ts')
const cypressSpec = read('cypress/e2e/api/bots.cy.ts')

requireText(
  createRoute,
  'assertOwnershipIsServerManaged(botData)',
  'Bot create ownership rejection',
)
requireText(
  createRoute,
  'connect: { id: user.id }',
  'Bot create authenticated ownership',
)
forbidText(createRoute, 'requestedUserId', 'Bot create payload ownership')
forbidText(createRoute, 'botData.userId', 'Bot create payload ownership')

requireText(
  patchRoute,
  'assertOwnershipIsServerManaged(body)',
  'Bot patch ownership rejection',
)
forbidText(patchRoute, 'requestedUserId', 'Bot patch ownership reassignment')
forbidPattern(patchRoute, /\bUser\s*:/, 'Bot patch ownership relation')

requireText(
  batchRoute,
  'assertOwnershipIsServerManaged(bots)',
  'Bot batch ownership rejection',
)
forbidText(batchRoute, 'requestedUserId', 'Bot batch ownership reassignment')
forbidText(batchRoute, 'userIds', 'Bot batch ownership lookup')
forbidPattern(batchRoute, /\bUser\s*:/, 'Bot batch ownership relation')

requireText(
  clientHelper,
  "Reflect.deleteProperty(sanitized, 'userId')",
  'Bot client ownership stripping',
)
requireText(
  clientHelper,
  'withoutBotOwnership(botData)',
  'Bot create client sanitizer',
)
requireText(
  clientHelper,
  'const payload = withoutBotOwnership({',
  'Bot patch client sanitizer',
)

requireText(
  cypressSpec,
  'rejects client-supplied ownership during Bot creation',
  'Bot create deployed regression',
)
requireText(
  cypressSpec,
  'rejects ownership reassignment during singular and batch updates',
  'Bot update deployed regression',
)

requireText(
  relations,
  'export async function assertBotRelationsAttachable',
  'Bot relation attach gate',
)
requireText(
  relations,
  'row.userId !== userId && row.isPublic !== true',
  'Bot relation permission predicate',
)
requireText(
  createRoute,
  'assertBotRelationsAttachable(',
  'Bot create relation gate wiring',
)
requireText(
  patchRoute,
  'assertBotRelationsAttachable(',
  'Bot patch relation gate wiring',
)
requireText(
  batchRoute,
  'assertBotRelationsAttachable(',
  'Bot batch relation gate wiring',
)
requireText(
  cypressSpec,
  'forbids attaching another user private Dream on Bot creation',
  'Bot relation permission deployed regression',
)

requireText(
  createRoute,
  'const botCreateFields = new Set<string>([',
  'Bot create allowlist',
)
requireText(
  createRoute,
  "assertOnlyFields(botData, botCreateFields, 'Bot')",
  'Bot create field boundary wiring',
)
requireText(
  cypressSpec,
  'rejects unknown fields on Bot creation',
  'Bot create input boundary deployed regression',
)

console.log('Bot mutation ownership contract passed.')
