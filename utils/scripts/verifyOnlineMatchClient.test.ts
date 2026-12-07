import './verifyExpeditionOnlineView.test'
import assert from 'node:assert/strict'
import {
  onlineMatchQuery,
  selectOnlineCommand,
  summarizeOnlineMatch,
  type OnlineMatchView,
} from '../multiplayer/onlineClient'

const view: OnlineMatchView = {
  id: 'fixture',
  game: 'game-of-captains',
  storageRevision: 4,
  revision: 2,
  status: 'playing',
  seatId: 'seat-1',
  owner: true,
  accepted: true,
  seats: [],
  missedActions: 0,
  recap: [],
  recapOmitted: 0,
  turn: 'your-turn',
  board: { privateToViewer: true },
  legalActions: [{ type: 'recruit', id: 'crew-1' }],
  result: null,
  resignedSeat: null,
}

assert.deepEqual(selectOnlineCommand(view, 2, 0, 'retry-1'), {
  action: 'command',
  id: 'fixture',
  expectedRevision: 2,
  requestId: 'retry-1',
  command: view.legalActions[0],
})
assert.equal(selectOnlineCommand(view, 1, 0, 'retry-1'), null)
assert.equal(selectOnlineCommand(view, 2, -1, 'retry-1'), null)
assert.equal(selectOnlineCommand(view, 2, 0.5, 'retry-1'), null)
assert.equal(selectOnlineCommand(view, 2, 1, 'retry-1'), null)
assert.equal(
  selectOnlineCommand({ ...view, turn: 'waiting' }, 2, 0, 'retry-1'),
  null,
)
assert.equal(
  selectOnlineCommand({ ...view, status: 'resigned' }, 2, 0, 'retry-1'),
  null,
)
assert.equal(onlineMatchQuery('a/b', 4), '?id=a%2Fb&since=4')
const summary = summarizeOnlineMatch(view)
for (const key of ['board', 'legalActions', 'result']) {
  assert.ok(!Object.hasOwn(summary, key), key)
}
assert.equal(summary.revision, 2)
console.log('Shared online client command and projection contract verified.')
