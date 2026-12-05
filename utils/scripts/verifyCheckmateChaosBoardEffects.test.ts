import assert from 'node:assert/strict'
import { initialPosition, parseFen, toFen } from '../checkmateChaos/chess'
import { cardById, type InstantEffect } from '../checkmateChaos/cards'
import {
  createVariantBoard,
  resolveBoardEffect,
} from '../checkmateChaos/boardEffects'

function effect(id: string): Exclude<InstantEffect, { kind: 'retire' }> {
  const card = cardById(id)
  assert.ok(card && card.timing === 'instant' && card.effect.kind !== 'retire')
  return card.effect
}

const original = createVariantBoard(initialPosition('classic'))
const snapshot = JSON.stringify(original)
const tradeBoard = createVariantBoard(
  parseFen('4k3/8/8/8/8/1N6/P7/4K3 w - - 0 1'),
)
const swap = resolveBoardEffect(tradeBoard, effect('horse-trade'), {
  squares: [81, 96],
})
assert.equal(swap.position.b[81], 'P')
assert.equal(swap.position.b[96], 'N')
assert.ok(!swap.doubleStepPawns.includes(96))
assert.equal(JSON.stringify(original), snapshot)
assert.throws(() =>
  resolveBoardEffect(original, effect('switcheroo'), { squares: [116, 112] }),
)
assert.throws(() =>
  resolveBoardEffect(original, effect('horse-trade'), { squares: [113, 113] }),
)
assert.throws(() =>
  resolveBoardEffect(original, effect('horse-trade'), { squares: [113, 96.5] }),
)
const rookBoard = createVariantBoard(
  parseFen('4k3/8/8/8/8/8/N7/R3K2R w KQ - 0 1'),
)
const rookSwap = resolveBoardEffect(rookBoard, effect('switcheroo'), {
  squares: [112, 96],
})
assert.ok(!rookSwap.position.rights.some((right) => right.rook === 112))
assert.ok(rookSwap.position.rights.some((right) => right.rook === 119))
assert.equal(rookSwap.position.t, 1)

const shifted = resolveBoardEffect(original, effect('pawn-parade'), {
  squares: [96, 80],
})
assert.equal(shifted.position.b[80], 'P')
assert.ok(!shifted.doubleStepPawns.includes(96))
const black = createVariantBoard(parseFen('4k3/p7/8/8/8/8/8/4K3 b - - 0 1'))
assert.equal(
  resolveBoardEffect(black, effect('pawn-parade'), {
    squares: [16, 32],
  }).position.b[32],
  'p',
)

const field = createVariantBoard(parseFen('7k/8/8/8/8/8/PNBRQ3/4K3 w - - 0 1'))
const cases = [
  ['change-of-plans', [98], 98, 'N'],
  ['advance-party', [80], 80, 'P'],
  ['pawn-skyhook', [96, 65], 65, 'P'],
  ['knight-rally-point', [97, 81], 81, 'N'],
  ['bishop-escort', [98, 82], 82, 'P'],
  ['pawn-farewell-knight', [96, 97], 96, 'N'],
  ['emergency-muster', [97, 80, 81], 81, 'P'],
  ['bishop-twins', [98, 82], 98, 'P'],
  ['knight-foundry', [97, 96], 97, 'R'],
  ['royal-workshop', [100, 84], 100, 'R'],
  ['knight-bodyguard', [97, 116, 117], 117, 'N'],
] as const
for (const [id, squares, square, expected] of cases) {
  const result = resolveBoardEffect(field, effect(id), { squares })
  assert.equal(result.position.b[square], expected, id)
  assert.equal(result.position.t, field.position.t)
  assert.throws(() => resolveBoardEffect(field, effect(id), { squares: [] }))
}
assert.throws(() =>
  resolveBoardEffect(field, effect('pawn-sidecar'), { squares: [96, 98] }),
)
assert.throws(() =>
  resolveBoardEffect(field, effect('knight-court-visit'), {
    squares: [97, 100, 84],
  }),
)
assert.throws(() =>
  resolveBoardEffect(field, effect('royal-disguise'), { squares: [100] }),
)
assert.equal(
  resolveBoardEffect(field, effect('royal-disguise'), {
    squares: [100],
    transformTo: 'b',
  }).position.b[100],
  'B',
)

const ep = createVariantBoard(parseFen('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1'))
const epFill = resolveBoardEffect(ep, effect('reinforcement'), {
  squares: [99],
})
assert.equal(epFill.position.ep, ep.position.ep)
const pinned = createVariantBoard(parseFen('k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1'))
assert.throws(() =>
  resolveBoardEffect(pinned, effect('rook-slant'), { squares: [100, 83] }),
)
assert.equal(toFen(pinned.position), 'k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1')
console.log('Checkmate Chaos instant board-effect fixtures passed')
