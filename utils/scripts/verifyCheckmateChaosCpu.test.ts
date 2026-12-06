import assert from 'node:assert/strict'
import { CATALOG_VERSION, STARTER_DECKS } from '../checkmateChaos/cards'
import {
  initialPosition,
  parseFen,
  toFen,
  createGame,
  playMove,
} from '../checkmateChaos/chess'
import {
  chooseChessCpuMove,
  chooseConstructedCpuTurn,
  chooseSharedCpuTurn,
  chooseVariantCpuTurn,
  type CpuDifficulty,
} from '../checkmateChaos/cpu'
import {
  createVariantState,
  resolveVariantTurn,
} from '../checkmateChaos/variantTurns'
import {
  createConstructedMatch,
  constructedView,
  applyConstructedTurn,
} from '../checkmateChaos/constructedMatch'
import {
  createSharedMatch,
  sharedView,
  applySharedTurn,
  SHARED_POOL_VERSION,
} from '../checkmateChaos/sharedMatch'

const levels: CpuDifficulty[] = ['easy', 'normal', 'hard']
const rescue = createVariantState(parseFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'))
for (const level of levels) {
  const observation = {
    board: rescue,
    cards: [{ instanceId: 'rescue', cardId: 'reinforcement' }],
    mode: 'constructed' as const,
  }
  const before = JSON.stringify(observation)
  const turn = chooseVariantCpuTurn(observation, level)
  assert.ok(turn?.card)
  assert.equal(turn.card.instanceId, 'rescue')
  assert.equal(resolveVariantTurn(rescue, turn).state.ply, 1)
  assert.deepEqual(chooseVariantCpuTurn(observation, level), turn)
  assert.equal(JSON.stringify(observation), before)

  const mate = createGame(parseFen('7k/8/5KQ1/8/8/8/8/8 w - - 0 1'))
  const move = chooseChessCpuMove(mate, level)
  assert.ok(move)
  assert.equal(playMove(mate, move).result?.kind, 'checkmate')
  assert.equal(chooseChessCpuMove(playMove(mate, move), level), null)

  const chess960 = createGame(initialPosition('960', 77))
  const castleCompatible = chooseChessCpuMove(chess960, level)
  assert.ok(castleCompatible)
  assert.equal(playMove(chess960, castleCompatible).position.t, -1)
}

const fen = toFen(initialPosition('classic'))
const constructed = createConstructedMatch({
  version: 1,
  catalogVersion: CATALOG_VERSION,
  initialFen: fen,
  seed: 31,
  scenario: null,
  decks: { 1: STARTER_DECKS[0].cards, [-1]: STARTER_DECKS[1].cards },
})
const visible = constructedView(constructed, 1)
const changedHidden = {
  ...constructed,
  zones: {
    1: {
      ...constructed.zones[1],
      deck: [...constructed.zones[1].deck].reverse(),
      rng: 1,
    },
    [-1]: {
      ...constructed.zones[-1],
      hand: [...constructed.zones[-1].hand].reverse(),
      rng: 2,
    },
  },
}
assert.deepEqual(constructedView(changedHidden, 1), visible)
const chosen = chooseConstructedCpuTurn(visible, 'normal')
assert.ok(chosen)
assert.deepEqual(
  chooseConstructedCpuTurn(constructedView(changedHidden, 1), 'normal'),
  chosen,
)
assert.equal(applyConstructedTurn(constructed, chosen).board.ply, 1)

let shared = createSharedMatch({
  version: 1,
  poolVersion: SHARED_POOL_VERSION,
  catalogVersion: CATALOG_VERSION,
  initialFen: fen,
  seed: 99,
  scenario: null,
})
const publicView = sharedView(shared)
const differentFuture = {
  ...shared,
  pile: { ...shared.pile, deck: [...shared.pile.deck].reverse(), rng: 123 },
}
assert.deepEqual(sharedView(differentFuture), publicView)
assert.deepEqual(
  chooseSharedCpuTurn(publicView, 'normal'),
  chooseSharedCpuTurn(sharedView(differentFuture), 'normal'),
)
for (let i = 0; i < 6 && !shared.result; i++) {
  const command = chooseSharedCpuTurn(sharedView(shared), 'easy')
  assert.ok(command)
  assert.equal(command.expectedPly, shared.board.ply)
  shared = applySharedTurn(shared, command)
  assert.equal(shared.board.ply, i + 1)
}
const garden = createVariantState(initialPosition('classic'), 'pawn-after-move')
const placement = chooseVariantCpuTurn(
  { board: garden, cards: [], mode: 'shared' },
  'easy',
)
assert.ok(placement && placement.pawnSquare !== undefined)
assert.equal(resolveVariantTurn(garden, placement).state.ply, 1)
console.log(
  'Checkmate Chaos CPU legality, privacy, deterministic choices and reply fixtures passed',
)
