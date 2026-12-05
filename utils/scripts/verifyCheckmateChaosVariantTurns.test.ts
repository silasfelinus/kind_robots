import assert from 'node:assert/strict'
import { initialPosition, parseFen } from '../checkmateChaos/chess'
import {
  installEffect,
  retireEffect,
  expireEffects,
} from '../checkmateChaos/effectSlots'
import { variantCheck, variantLegalMoves } from '../checkmateChaos/variantMoves'
import {
  createVariantState,
  resolveVariantTurn,
} from '../checkmateChaos/variantTurns'

const root = createVariantState(initialPosition('classic'))
assert.equal(variantLegalMoves(root, root).length, 20)
const first = installEffect([], 1, 0, 'a', 'pawn-garden', null)
const second = installEffect(first.slots, 1, 0, 'b', 'rook-guard', null)
assert.throws(() =>
  installEffect(second.slots, 1, 0, 'c', 'knight-guard', null),
)
assert.throws(() =>
  installEffect(second.slots, -1, 0, 'a', 'knight-guard', null),
)
assert.throws(() =>
  installEffect([], 1, 0, 'a', 'pawn-garden', 'pawn-after-move'),
)
assert.throws(() => installEffect(first.slots, 1, 0, 'c', 'pawn-garden', null))
const replaced = installEffect(
  second.slots,
  1,
  0,
  'c',
  'knight-guard',
  null,
  'b',
)
assert.equal(replaced.retired[0]?.instanceId, 'b')
assert.equal(expireEffects(replaced.slots, 1).slots.length, 2)
assert.equal(expireEffects(replaced.slots, 2).slots.length, 1)
assert.throws(() => retireEffect(replaced.slots, 1, 'a'))
assert.throws(() => retireEffect(replaced.slots, -1, 'a', 'temporary'))
assert.equal(
  retireEffect(replaced.slots, -1, 'a', 'continuous').slots.length,
  1,
)

const garden = createVariantState(initialPosition('classic'), 'pawn-after-move')
const snapshot = JSON.stringify(garden)
const move = { from: 100, to: 68 }
assert.throws(() => resolveVariantTurn(garden, { move }))
const planted = resolveVariantTurn(garden, { move, pawnSquare: 100 }).state
assert.equal(planted.position.b[100], 'P')
assert.ok(!planted.doubleStepPawns.includes(100))
assert.equal(planted.ply, 1)
assert.equal(JSON.stringify(garden), snapshot)
const black = resolveVariantTurn(planted, {
  move: { from: 20, to: 52 },
  pawnSquare: 20,
}).state
assert.equal(black.position.b[20], 'p')
assert.equal(black.position.t, 1)
assert.ok(
  !variantLegalMoves(black, black).some((m) => m.from === 100 && m.to === 68),
)

const alternating = createVariantState(
  initialPosition('classic'),
  'alternate-destination',
)
const moved = resolveVariantTurn(alternating, { move }).state
const reply = resolveVariantTurn(moved, { move: { from: 20, to: 52 } }).state
assert.ok(
  variantLegalMoves(reply, reply).every(
    (m) => ((m.to >> 4) + (m.to & 7)) % 2 !== reply.lastDestination[1],
  ),
)

const checked = createVariantState(parseFen('k3r3/8/8/8/8/8/8/4K3 w - - 0 1'))
assert.ok(variantCheck(checked.position, 1, checked))
const restrained = {
  ...checked,
  slots: installEffect([], 1, 0, 'r', 'rook-truce', null).slots,
}
assert.ok(!variantCheck(restrained.position, 1, restrained))

const wings = createVariantState(parseFen('6k1/8/8/8/3Q4/8/8/4K3 w - - 0 1'))
const granted = {
  ...wings,
  slots: installEffect([], 1, 0, 'w', 'queen-s-wings', null).slots,
}
assert.ok(
  variantLegalMoves(granted, granted).some((m) => m.from === 67 && m.to === 34),
)
assert.ok(
  !variantLegalMoves(wings, wings).some((m) => m.from === 67 && m.to === 34),
)

const temporary = resolveVariantTurn(root, {
  card: { instanceId: 'guard', cardId: 'rook-guard' },
  move,
}).state
assert.equal(temporary.slots.length, 1)
const expired = resolveVariantTurn(temporary, { move: { from: 20, to: 52 } })
assert.equal(expired.state.slots.length, 0)
assert.equal(expired.retired[0]?.instanceId, 'guard')
console.log('Checkmate Chaos ongoing rule and turn fixtures passed')
