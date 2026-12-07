import assert from 'node:assert/strict'
import { expeditionOnlineView } from '../gameOfCaptains/multiplayer/expeditionOnlineView'
import { SPACE_COUCH_RULES } from '../gameOfCaptains/multiplayer/expeditionMatch'
import type { OnlineMatchView } from '../multiplayer/onlineClient'

const state = SPACE_COUCH_RULES.create({
  id: 'remote-fixture',
  game: SPACE_COUCH_RULES.game,
  seed: 42,
  rulesVersion: SPACE_COUCH_RULES.rulesVersion,
  contentVersion: SPACE_COUCH_RULES.contentVersion,
  seats: [
    { id: 'couch-1', kind: 'human', userId: 1 },
    { id: 'couch-2', kind: 'cpu' },
  ],
})
const seat = SPACE_COUCH_RULES.activeSeats(state)[0]!
const board = SPACE_COUCH_RULES.playerView(state, seat)
const remote: OnlineMatchView = {
  id: 'remote-fixture',
  game: 'game-of-captains',
  storageRevision: 1,
  revision: 0,
  status: 'playing',
  seatId: seat,
  owner: true,
  accepted: true,
  seats: [],
  missedActions: 0,
  recap: [],
  recapOmitted: 0,
  turn: 'your-turn',
  board,
  legalActions: [
    ...SPACE_COUCH_RULES.legalActions(state, seat),
    { type: 'fake-action' },
  ],
  result: null,
  resignedSeat: null,
}
const projected = expeditionOnlineView(remote)
assert.ok(projected)
assert.equal(projected.matchId, remote.id)
assert.equal(projected.board.viewer, seat)
assert.deepEqual(
  projected.legalActions,
  SPACE_COUCH_RULES.legalActions(state, seat),
)
assert.equal(expeditionOnlineView({ ...remote, game: 'deepheart' }), null)
assert.equal(expeditionOnlineView({ ...remote, status: 'lobby' }), null)
assert.equal(expeditionOnlineView({ ...remote, status: 'resigned' }), null)
assert.equal(expeditionOnlineView({ ...remote, board: null }), null)
assert.equal(expeditionOnlineView({ ...remote, seatId: 'outsider' }), null)
console.log('Space Couch online board projection verified.')
