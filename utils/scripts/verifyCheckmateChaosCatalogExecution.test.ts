import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { CARDS } from '../checkmateChaos/cards'
import { parseFen } from '../checkmateChaos/chess'
import { installEffect, type Color } from '../checkmateChaos/effectSlots'
import { legalVariantTurns } from '../checkmateChaos/legalTurns'
import {
  createVariantState,
  prepareCard,
  resolveVariantTurn,
  type VariantState,
  type VariantTurn,
} from '../checkmateChaos/variantTurns'
import { variantCheck } from '../checkmateChaos/variantMoves'

const started = performance.now()
const placements = [
  '7k/8/8/8/1P1N1B2/2R1Q3/8/K7',
  '7k/8/8/8/P2R4/1N3B2/4Q3/K7',
  '7k/8/8/8/2Q5/8/4Q3/K7',
]

function fixture(placement: string, actor: Color): VariantState {
  const mirrored = placement
    .split('/')
    .reverse()
    .join('/')
    .replace(/[a-z]/gi, (piece) =>
      piece === piece.toUpperCase() ? piece.toLowerCase() : piece.toUpperCase(),
    )
  return createVariantState(
    parseFen(
      (actor === 1 ? placement : mirrored) +
        (actor === 1 ? ' w - - 0 1' : ' b - - 0 1'),
    ),
  )
}
const covered = new Set<string>()
for (const actor of [1, -1] as const) {
  const roots = placements.map((placement) => fixture(placement, actor))
  for (const card of CARDS) {
    let state: VariantState = roots[0]!
    if (card.timing === 'instant' && card.effect.kind === 'retire') {
      const opponent = -actor as Color
      const first = installEffect(
        [],
        opponent,
        0,
        'opponent-temp',
        'rook-guard',
        null,
      )
      const second = installEffect(
        first.slots,
        opponent,
        0,
        'opponent-cont',
        'pawn-garden',
        null,
      )
      state = { ...state, slots: second.slots }
    }
    const instance = { instanceId: 'fixture:' + card.id, cardId: card.id }
    const candidates =
      card.timing === 'instant' && card.effect.kind === 'retire'
        ? [state]
        : roots
    let witness: VariantTurn | undefined
    for (const candidate of candidates) {
      for (const turn of legalVariantTurns(candidate, [instance])) {
        if (turn.card?.instanceId === instance.instanceId) {
          state = candidate
          witness = turn
          break
        }
      }
      if (witness) break
    }
    const before = JSON.stringify(state)
    assert.ok(
      witness?.card,
      actor + ':' + card.id + ' must have a complete legal turn',
    )
    const prepared = prepareCard(state, witness.card)
    const resolved = resolveVariantTurn(state, witness)
    assert.equal(resolved.state.ply, state.ply + 1)
    assert.equal(resolved.state.position.t, -actor)
    assert.equal(
      resolved.state.position.b.filter((piece) => piece === 'K').length,
      1,
    )
    assert.equal(
      resolved.state.position.b.filter((piece) => piece === 'k').length,
      1,
    )
    assert.ok(
      !variantCheck(resolved.state.position, actor, resolved.state),
      card.id,
    )
    assert.deepEqual(resolveVariantTurn(state, witness), resolved, card.id)
    if (card.timing === 'instant') {
      assert.ok(
        !prepared.state.slots.some(
          (slot) => slot.instanceId === instance.instanceId,
        ),
      )
      if (card.effect.kind === 'retire') {
        assert.equal(prepared.retired.length, 1)
        assert.equal(prepared.retired[0]?.owner, -actor)
        assert.throws(() =>
          prepareCard(state, { ...instance, retireId: 'missing' }),
        )
      } else {
        assert.notDeepEqual(prepared.state.position.b, state.position.b)
        assert.throws(() =>
          prepareCard(state, { ...instance, targets: { squares: [128] } }),
        )
        assert.throws(() =>
          prepareCard(state, { ...instance, targets: { squares: [] } }),
        )
      }
    } else {
      assert.ok(
        prepared.state.slots.some(
          (slot) => slot.instanceId === instance.instanceId,
        ),
      )
      assert.throws(() => prepareCard(prepared.state, witness!.card))
    }
    assert.throws(() =>
      resolveVariantTurn(state, { ...witness!, move: { from: 128, to: 128 } }),
    )
    assert.equal(JSON.stringify(state), before, card.id + ' must be immutable')
    covered.add(actor + ':' + card.id)
  }
}
assert.equal(covered.size, 320)
console.log(
  'Checkmate Chaos: 320 color/card execution witnesses passed in ' +
    Math.round(performance.now() - started) +
    'ms',
)
