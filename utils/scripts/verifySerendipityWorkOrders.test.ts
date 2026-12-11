import assert from 'node:assert/strict'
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
