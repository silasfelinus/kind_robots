import assert from 'node:assert/strict'
import { initialPosition, parseFen } from '../checkmateChaos/chess'
import {
  createVariantState,
  resolveVariantTurn,
} from '../checkmateChaos/variantTurns'
import { legalVariantTurns, variantOutcome } from '../checkmateChaos/legalTurns'

const start = createVariantState(initialPosition('classic'))
assert.equal([...legalVariantTurns(start, [])].length, 20)
assert.equal(variantOutcome(start, []), null)
assert.deepEqual(variantOutcome({ ...start, ply: 200 }, []), {
  kind: 'draw',
  reason: 'ply-limit',
})
const snapshot = JSON.stringify(start)
const hand = [{ instanceId: 'pawn-1', cardId: 'pawn-parade' }]
const turns = [...legalVariantTurns(start, hand)]
assert.ok(turns.length > 20)
assert.ok(turns.some((turn) => turn.card?.instanceId === 'pawn-1'))
for (const turn of turns) {
  assert.equal(resolveVariantTurn(start, turn).state.ply, 1)
}
assert.equal(JSON.stringify(start), snapshot)
assert.deepEqual([...legalVariantTurns(start, hand)], turns)

const garden = createVariantState(initialPosition('classic'), 'pawn-after-move')
const first = legalVariantTurns(garden, []).next().value
assert.ok(first && first.pawnSquare !== undefined)
assert.equal(resolveVariantTurn(garden, first).state.ply, 1)

const mate = createVariantState(parseFen('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1'))
assert.deepEqual(variantOutcome(mate, []), { kind: 'checkmate', winner: 1 })
assert.deepEqual(variantOutcome({ ...mate, ply: 200 }, []), {
  kind: 'checkmate',
  winner: 1,
})
const stale = createVariantState(parseFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'))
assert.deepEqual(variantOutcome(stale, []), {
  kind: 'draw',
  reason: 'stalemate',
})
// The black king has no move, but a recruited pawn supplies a legal turn.
const rescue = [{ instanceId: 'rescue-1', cardId: 'reinforcement' }]
const recovered = legalVariantTurns(stale, rescue).next().value
assert.ok(recovered?.card)
assert.equal(variantOutcome(stale, rescue), null)
assert.equal(resolveVariantTurn(stale, recovered).state.ply, 1)
console.log('Checkmate Chaos legal complete-turn fixtures passed')
