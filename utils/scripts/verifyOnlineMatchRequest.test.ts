import './verifyOnlineMatchSession.test'
import './verifyOnlineMatchClient.test'
import assert from 'node:assert/strict'
import {
  parseMatchRequest,
  parseMatchQuery,
} from '../../server/utils/onlineMatchRequest'

assert.deepEqual(
  parseMatchRequest({
    action: 'create',
    game: 'deepheart',
    opponents: ['cpu', 12],
  }),
  { action: 'create', game: 'deepheart', opponents: ['cpu', 12] },
)
for (const body of [
  null,
  [],
  { action: 'create', game: 'unknown', opponents: ['cpu'] },
  { action: 'create', game: 'deepheart', opponents: [], userId: 1 },
  { action: 'create', game: 'deepheart', opponents: ['cpu'], seed: 10 },
  { action: 'create', game: 'deepheart', opponents: [0] },
  { action: 'start', id: '../secret' },
  { action: 'start', id: 'match-1', userId: 5 },
  {
    action: 'command',
    id: 'match-1',
    expectedRevision: -1,
    requestId: 'one',
    command: {},
  },
  {
    action: 'command',
    id: 'match-1',
    expectedRevision: 0,
    requestId: 'one',
    command: [],
    seatId: 'seat-1',
  },
])
  assert.equal(parseMatchRequest(body), null)
assert.ok(
  parseMatchRequest({
    action: 'command',
    id: 'match-1',
    expectedRevision: 0,
    requestId: 'one',
    command: { type: 'hero', id: 'brannoc' },
  }),
)
assert.deepEqual(parseMatchQuery({ id: 'match-1', since: '12' }), {
  id: 'match-1',
  since: 12,
})
assert.equal(parseMatchQuery({ id: 'match-1', since: '-1' }), null)
assert.equal(parseMatchQuery({ id: ['match-1'], since: '0' }), null)
console.log('Shared online transport boundary verified.')
