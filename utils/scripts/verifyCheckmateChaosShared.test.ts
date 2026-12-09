import assert from 'node:assert/strict'
import { CATALOG_VERSION, cardById } from '../checkmateChaos/cards'
import { initialPosition, toFen } from '../checkmateChaos/chess'
import {
  SHARED_POOL,
  SHARED_POOL_VERSION,
  applySharedTurn,
  createSharedMatch,
  replayShared,
  sharedRepetitionKey,
  sharedTurns,
  sharedView,
  type SharedCommand,
  type SharedConfig,
  type SharedMatch,
} from '../checkmateChaos/sharedMatch'

const config: SharedConfig = {
  version: 1,
  catalogVersion: CATALOG_VERSION,
  poolVersion: SHARED_POOL_VERSION,
  initialFen: toFen(initialPosition('classic')),
  seed: 123,
  scenario: null,
}

function choose(match: SharedMatch, id?: string): SharedCommand {
  for (const turn of sharedTurns(match)) {
    if (id ? turn.card?.instanceId === id : !turn.card) return turn
  }
  throw new Error('Fixture has no matching turn: ' + id)
}

function inventory(match: SharedMatch): string[] {
  return [
    ...match.row.flatMap((card) => (card ? [card.instanceId] : [])),
    ...match.pile.deck.map((card) => card.instanceId),
    ...match.pile.discard.map((card) => card.instanceId),
    ...match.board.slots.map((slot) => slot.instanceId),
  ].sort()
}

assert.ok(SHARED_POOL.every((id) => cardById(id)))
const root = createSharedMatch(config)
const original = JSON.stringify(root)
assert.deepEqual(root, createSharedMatch(config))
assert.equal(root.row.filter(Boolean).length, 3)
assert.equal(root.pile.deck.length, SHARED_POOL.length - 3)
assert.equal(new Set(inventory(root)).size, SHARED_POOL.length)
const view = sharedView(root)
assert.deepEqual(view.row, root.row)
assert.deepEqual(view.publicMoves, [])
assert.ok(!('pile' in view) && !('history' in view) && !('rng' in view))
assert.ok(!JSON.stringify(view).includes(root.pile.deck[0]!.instanceId))
assert.throws(() =>
  createSharedMatch({ ...config, poolVersion: 'bad' as never }),
)

const skip = choose(root)
const skipped = applySharedTurn(root, skip)
assert.equal(skipped.board.position.t, -1)
assert.deepEqual(skipped.row, root.row)
assert.equal(sharedView(skipped).publicMoves?.length, 1)
assert.ok(
  !JSON.stringify(sharedView(skipped).publicMoves).includes('instanceId'),
)
assert.deepEqual(skipped.pile, root.pile)
assert.throws(() => applySharedTurn(skipped, skip))
const invalidDiscard = { ...skip, discardIds: [] }
assert.throws(() => applySharedTurn(root, invalidDiscard))
assert.equal(JSON.stringify(root), original)

// Explicit small zone fixture: duplicate definitions have different IDs.
const fixture: SharedMatch = {
  ...root,
  row: [
    { instanceId: 'a', cardId: 'pawn-parade' },
    { instanceId: 'b', cardId: 'pawn-parade' },
    { instanceId: 'c', cardId: 'rook-guard' },
  ],
  pile: {
    deck: [{ instanceId: 'd', cardId: 'reinforcement' }],
    discard: [],
    rng: 7,
  },
  history: [],
}
const turn = choose(fixture, 'b')
const played = applySharedTurn(fixture, turn)
assert.equal(played.row[0]?.instanceId, 'a')
assert.equal(played.row[1]?.instanceId, 'd')
assert.equal(played.row[2]?.instanceId, 'c')
assert.deepEqual(
  played.pile.discard.map((card) => card.instanceId),
  ['b'],
)
assert.deepEqual(inventory(played), inventory(fixture))
assert.throws(() => applySharedTurn(played, { ...turn, expectedPly: 1 }))
assert.throws(() =>
  applySharedTurn(fixture, {
    ...turn,
    card: { ...turn.card!, cardId: 'switcheroo' },
  }),
)
assert.throws(() =>
  applySharedTurn(fixture, {
    ...turn,
    move: { from: 128, to: 128 },
  }),
)

// Black plays the still-visible duplicate, reusing the discard pile.
const black = applySharedTurn(played, choose(played, 'a'))
assert.equal(black.board.position.t, 1)
assert.equal(black.row[1]?.instanceId, 'd')
assert.equal(black.row[2]?.instanceId, 'c')
assert.ok(black.row[0]?.instanceId === 'a' || black.row[0]?.instanceId === 'b')
assert.deepEqual(inventory(black), inventory(fixture))

// An ongoing card must remain out of recycling until its actual expiry.
const exhausted: SharedMatch = {
  ...root,
  row: [null, { instanceId: 'guard', cardId: 'rook-guard' }, null],
  pile: { deck: [], discard: [], rng: 1 },
  history: [],
}
const active = applySharedTurn(exhausted, choose(exhausted, 'guard'))
assert.deepEqual(active.row, [null, null, null])
assert.equal(active.board.slots[0]?.instanceId, 'guard')
assert.equal(active.pile.discard.length, 0)
const expired = applySharedTurn(active, choose(active))
assert.equal(expired.board.slots.length, 0)
assert.deepEqual(expired.row, active.row)
assert.equal(expired.pile.discard[0]?.instanceId, 'guard')
assert.deepEqual(inventory(expired), inventory(exhausted))

const repeated = applySharedTurn(
  {
    ...root,
    history: Array(4).fill(sharedRepetitionKey(skipped)),
  },
  skip,
)
assert.deepEqual(repeated.result, { kind: 'draw', reason: 'fivefold' })
assert.equal([...sharedTurns(repeated)].length, 0)
assert.throws(() => applySharedTurn(repeated, skip))
assert.notEqual(
  sharedRepetitionKey(root),
  sharedRepetitionKey({
    ...root,
    pile: { ...root.pile, rng: root.pile.rng + 1 },
  }),
)
assert.notEqual(
  sharedRepetitionKey(root),
  sharedRepetitionKey({
    ...root,
    row: [root.row[1], root.row[0], root.row[2]],
  }),
)

let state = root
const commands: SharedCommand[] = []
for (let ply = 0; ply < 12 && !state.result; ply++) {
  let selected = choose(state)
  // Exercise an actual card on alternating turns where one is available.
  if (ply % 2 === 0) {
    for (const turn of sharedTurns(state)) {
      if (turn.card) {
        selected = turn
        break
      }
    }
  }
  commands.push(selected)
  state = applySharedTurn(state, selected)
  assert.deepEqual(inventory(state), inventory(root))
}
assert.deepEqual(
  replayShared(config, JSON.parse(JSON.stringify(commands))),
  state,
)
assert.equal(JSON.stringify(root), original)
console.log(
  'Checkmate Chaos shared-row, recycling, privacy and replay fixtures passed',
)
