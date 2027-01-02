import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripComments } from './lib/sourceText'

process.env.DATABASE_URL ??= 'mysql://user:pass@127.0.0.1:3306/kindrobots'

type DreamMutationModule = typeof import('../../server/api/dreams/mutation')
const dreamMutation: DreamMutationModule =
  await import('../../server/api/dreams/mutation')
const assertDreamMutationInput: DreamMutationModule['assertDreamMutationInput'] =
  dreamMutation.assertDreamMutationInput
const { dreamBatchCreateFields } = dreamMutation

assert.equal(
  dreamBatchCreateFields.has('userId'),
  false,
  'Dream batch create fields must exclude userId',
)
assert.equal(
  dreamBatchCreateFields.has('id'),
  false,
  'Dream batch create fields must exclude id',
)

assertDreamMutationInput(
  { title: 'Valid Dream', isPublic: true },
  {
    allowedFields: dreamBatchCreateFields,
    context: 'Dream batch item 0',
  },
)

for (const rejected of [
  { title: 'Spoofed', userId: 5 },
  { title: 'Spoofed', userId: 99 },
  { title: 'With ID', id: 12 },
  { title: 'Unknown', unexpectedField: true },
]) {
  assert.throws(
    () =>
      assertDreamMutationInput(rejected, {
        allowedFields: dreamBatchCreateFields,
        context: 'Dream batch item 0',
        authenticatedUserId: 5,
      }),
    (error: unknown) =>
      error instanceof Error &&
      (error as { statusCode?: number }).statusCode === 400,
    'Dream batch boundary must reject ownership, id, and unknown fields',
  )
}

const batchSource = stripComments(
  readFileSync('server/api/dreams/batch.post.ts', 'utf8'),
)
const boundarySource = stripComments(
  readFileSync('server/api/dreams/mutation.ts', 'utf8'),
)

assert.doesNotMatch(
  batchSource,
  /\bcallerIsAdmin\b/,
  'Dream batch ownership must not branch on admin status',
)
assert.doesNotMatch(
  batchSource,
  /\b(?:body|dreamData)\s*\.\s*userId\b/,
  'Dream batch must not read ownership from request data',
)
assert.ok(
  batchSource.includes('connect: { id: callerUserId }'),
  'Dream batch must connect every created Dream to the authenticated caller',
)
assert.ok(
  batchSource.includes('allowedFields: dreamBatchCreateFields'),
  'Dream batch must enforce the shared strict create field set',
)
assert.ok(
  boundarySource.includes(
    'export const dreamBatchCreateFields = new Set<string>(persistedMutationFields)',
  ),
  'Dream batch field set must exclude singular compatibility identity fields',
)
assert.ok(
  boundarySource.includes(
    'IDs, timestamps, identity, and system fields are server-owned.',
  ),
  'Dream batch must reject unsupported server-owned fields explicitly',
)

console.log('Dream batch ownership contract passed.')
