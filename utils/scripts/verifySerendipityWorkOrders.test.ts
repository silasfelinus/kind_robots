import assert from 'node:assert/strict'
import {
  parseCommandMapping,
  mappedPhrase,
  localCommandText,
} from '../../utils/serendipityCommands.js'
import {
  createAgentBatch,
  validateAgentReceipt,
} from '../../utils/serendipitySubmission.js'
import {
  parseWorkOrders,
  workOrderHash,
  workOrderKey,
} from '../../server/utils/serendipityWorkOrders.js'

const requestId = 'bbbbbbbb-aaaa-4444-8888-aaaaaaaaaaaa'
const orders = [
  {
    title: ' Fix layout ',
    description: 'Keep all cards visible.',
    projectId: 4,
  },
]
const batch = parseWorkOrders({ requestId, confirmed: true, orders })
assert.deepEqual(batch.orders, [
  {
    title: 'Fix layout',
    description: 'Keep all cards visible.',
    priority: 'NORMAL',
    projectId: 4,
  },
])
assert.equal(
  workOrderHash(batch.orders),
  workOrderHash(
    parseWorkOrders({ requestId, confirmed: true, orders: batch.orders })
      .orders,
  ),
)
assert.notEqual(
  workOrderHash(batch.orders),
  workOrderHash([...batch.orders, ...batch.orders]),
)
assert.notEqual(workOrderKey(1, requestId, 0), workOrderKey(2, requestId, 0))
assert.notEqual(workOrderKey(1, requestId, 0), workOrderKey(1, requestId, 1))
for (const invalid of [
  { requestId, orders },
  { requestId, confirmed: true, orders: [] },
  { requestId, confirmed: true, orders: Array(6).fill(orders[0]) },
  { requestId, confirmed: true, orders: [{ ...orders[0], userId: 2 }] },
  { requestId, confirmed: true, orders: [{ ...orders[0], projectId: '4' }] },
  { requestId, confirmed: true, orders: [{ ...orders[0], description: '' }] },
  {
    requestId,
    confirmed: true,
    orders: [{ ...orders[0], priority: 'URGENT' }],
  },
  { requestId, confirmed: true, orders, status: 'DONE' },
])
  assert.throws(() => parseWorkOrders(invalid))
console.log(
  'Serendipity work order normalization and request identity checks passed.',
)

const draft = {
  title: ' Fix layout ',
  description: ' Keep all cards visible. ',
  priority: 'NORMAL' as const,
}
const submission = createAgentBatch(requestId, [draft])
draft.title = 'Changed draft'
assert.equal(submission.orders[0]?.title, 'Fix layout')
assert.equal(submission.orders[0]?.description, 'Keep all cards visible.')
assert.equal(submission.confirmed, true)
const receipt = {
  userId: 7,
  requestId,
  todos: [{ id: 91, status: 'OPEN' }],
  deduplicated: false,
}
assert.deepEqual(validateAgentReceipt(receipt, 7, submission), receipt)
assert.equal(validateAgentReceipt(receipt, 8, submission), null)
assert.equal(
  validateAgentReceipt({ ...receipt, requestId: 'wrong' }, 7, submission),
  null,
)
assert.equal(
  validateAgentReceipt({ ...receipt, todos: [] }, 7, submission),
  null,
)
assert.equal(
  validateAgentReceipt(
    { ...receipt, todos: [{ id: 91, status: 'QUEUED' }] },
    7,
    submission,
  ),
  null,
)
assert.throws(() => createAgentBatch(requestId, []))
assert.throws(() =>
  createAgentBatch(requestId, [{ ...draft, description: '' }]),
)
console.log('Browser batch and receipt checks passed.')

assert.deepEqual(
  parseCommandMapping({
    phrase: '  Check   Slime City ',
    action: 'delegate',
    instruction: ' Fix layout ',
  }),
  { phrase: 'check slime city', action: 'delegate', instruction: 'Fix layout' },
)
assert.equal(
  mappedPhrase('Serendipity: run Check Slime City!'),
  'check slime city',
)
assert.equal(mappedPhrase('Serendipity: delegate Fix layout'), null)
assert.equal(
  localCommandText['butterflies-on'],
  'Serendipity: turn butterflies on',
)
for (const input of [
  { phrase: 'hello', action: 'shell', instruction: 'whoami' },
  { phrase: 'hello', action: 'delegate', instruction: '' },
  { phrase: 'hello', action: 'agent-queue', instruction: 'secret' },
  { phrase: 'hello', action: 'agent-queue', userId: 42 },
  { phrase: 'a/b', action: 'agent-queue' },
])
  assert.throws(() => parseCommandMapping(input))
console.log('Serendipity account command mapping checks passed.')
