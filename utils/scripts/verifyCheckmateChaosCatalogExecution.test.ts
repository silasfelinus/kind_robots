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
const fixtures = {
  1: '7k/8/8/8/1P1N1B2/2R1Q3/8/K7 w - - 0 1',
  [-1]: 'k7/8/2r1q3/1p1n1b2/8/8/8/7K b - - 0 1',
}
const covered = new Set<string>()
for (const actor of [1, -1] as const) {
  const root = createVariantState(parseFen(fixtures[actor]))
  for (const card of CARDS) {
    let state: VariantState = root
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
      state = { ...root, slots: second.slots }
    }
    const instance = { instanceId: 'fixture:' + card.id, cardId: card.id }
    const before = JSON.stringify(state)
    let witness: VariantTurn | undefined
    for (const turn of legalVariantTurns(state, [instance])) {
      if (turn.card?.instanceId === instance.instanceId) {
        witness = turn
        break
      }
    }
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
