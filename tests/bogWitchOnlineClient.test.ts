import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createMatch } from '../utils/bogWitch/engine'
import {
  bogOnlineBoard,
  bogOnlineChoice,
  bogOnlineMoves,
} from '../utils/bogWitch/onlineClient'
import { viewFor } from '../utils/bogWitch/view'
import {
  selectOnlineCommand,
  type OnlineMatchView,
} from '../utils/multiplayer/onlineClient'

function room(): OnlineMatchView {
  const state = createMatch({ seed: 12, names: ['Host', 'Guest'] }).state
  state.peek = { seat: 1, card: 'wisp' }
  return {
    id: 'test-room',
    game: 'bog-witch',
    revision: 3,
    storageRevision: 4,
    status: 'playing',
    turn: 'your-turn',
    seatId: 'seat-1',
    owner: false,
    accepted: true,
    seats: [
      { id: 'seat-0', kind: 'human', accepted: true },
      { id: 'seat-1', kind: 'human', accepted: true },
    ],
    missedActions: 0,
    recap: [],
    recapOmitted: 0,
    resignedSeat: null,
    board: viewFor(state, 1),
    result: null,
    legalActions: [
      { type: 'draw' },
      { type: 'claim', card: 'frog', release: 'rat' },
      { type: 'claim', card: 'frog', release: 'toad' },
      { type: 'hex', card: 'curse', target: 0 },
    ],
  }
}

test('online board preserves the seated player and private server projection', () => {
  const view = room()
  const board = bogOnlineBoard(view)!
  assert.equal(board.seat, 1)
  assert.equal(board.peek?.card, 'wisp')
  for (const key of ['bog', 'grimoire', 'seed', 'random'])
    assert.equal(Object.hasOwn(board, key), false)
  assert.equal(bogOnlineBoard({ ...view, seatId: 'seat-0' }), null)
  assert.equal(bogOnlineBoard({ ...view, game: 'deepheart' }), null)
})

test('online command selection retains exact familiar release and turn revision', () => {
  const view = room()
  assert.equal(bogOnlineMoves(view).length, 4)
  const choice = bogOnlineChoice(view, {
    type: 'claim',
    card: 'frog',
    release: 'toad',
  })
  assert.equal(choice, 2)
  assert.deepEqual(
    selectOnlineCommand(view, 3, choice, 'request-1')?.command,
    view.legalActions[2],
  )
  assert.equal(selectOnlineCommand(view, 2, choice, 'request-1'), null)
  assert.equal(bogOnlineChoice(view, { type: 'claim', card: 'frog' }), -1)
  assert.equal(
    bogOnlineChoice(view, { type: 'hex', card: 'curse', target: 1 }),
    -1,
  )
  assert.equal(
    bogOnlineChoice({ ...view, turn: 'waiting' }, { type: 'draw' }),
    -1,
  )
  assert.equal(bogOnlineMoves({ ...view, status: 'finished' }).length, 0)
})
