import assert from 'node:assert/strict'
import {
  deckEngine,
  deckSize,
  DECK_ZONES,
  locateCard,
  MAX_DECK_SIZE,
  type CardFamily,
  type CardFace,
  type Resource,
} from '../deepheart/deckbuilding/deckEngine'

function family(
  id: string,
  kind: CardFamily['kind'],
  cost: number,
  resource: Resource,
): CardFamily {
  const face = (tier: number): CardFace => ({
    name: id + '-' + tier,
    artKey: 'cards/' + id + '-' + tier,
    effects: [{ resource, amount: tier }],
  })
  return { id, kind, cost, tiers: [face(1), face(2), face(3)] }
}
const catalog = [
  family('strike', 'attack', 2, 'attack'),
  family('ward', 'defense', 2, 'guard'),
  family('coin', 'treasure', 1, 'gold'),
  family('focus', 'utility', 3, 'actions'),
  family('study', 'utility', 3, 'draw'),
  family('curse', 'curse', 0, 'guard'),
]
const engine = deckEngine(catalog)
const starter = [
  'strike',
  'strike',
  'strike',
  'ward',
  'ward',
  'coin',
  'coin',
  'coin',
  'focus',
  'study',
]
const first = engine.create('player-a', 42, starter)
assert.deepEqual(first, engine.create('player-a', 42, starter))
assert.notDeepEqual(first.zones, engine.create('player-a', 43, starter).zones)
assert.equal(first.zones.hand.length, 5)
assert.equal(deckSize(first), 10)
assert.equal(
  new Set(first.zones.hand.concat(first.zones.draw).map((card) => card.id))
    .size,
  10,
)
assert.throws(() => deckEngine([...catalog, catalog[0]!]))
assert.throws(() => engine.create('player-a', 42, ['missing']))
assert.throws(() => engine.buy(first, 'strike'))
assert.throws(() => engine.endTurn(first))
assert.throws(() => engine.play(first, 'not-owned'))
assert.throws(() =>
  engine.assertValid({
    ...first,
    zones: { ...first.zones, discard: [first.zones.hand[0]!] },
  }),
)
assert.throws(() => engine.evolve(first, first.zones.hand[0]!.id))
let state = engine.reward(first, 20, 8)
const handId = state.zones.hand[0]!.id
const drawId = state.zones.draw[0]!.id
state = engine.evolve(state, handId)
assert.equal(locateCard(state, handId)?.card.tier, 2)
assert.equal(locateCard(first, handId)?.card.tier, 1)
assert.equal(deckSize(state), 10)
state = engine.evolve(state, drawId)
assert.equal(locateCard(state, drawId)?.zone, 'draw')
state = engine.evolve(state, handId)
assert.equal(locateCard(state, handId)?.card.tier, 3)
assert.throws(() => engine.evolve(state, handId))
const playId = engine.playable(state)[0]!
state = engine.play(state, playId)
assert.equal(locateCard(state, playId)?.zone, 'played')
assert.throws(() => engine.play(state, playId))
if (locateCard(state, playId)?.card.tier !== 3) {
  const tier = locateCard(state, playId)!.card.tier
  state = engine.evolve(state, playId)
  assert.equal(locateCard(state, playId)?.card.tier, tier + 1)
}
state = engine.advance(state)
assert.throws(() => engine.fight(state, state.attack + 1, 0))
state = engine.fight(state, state.attack, state.guard)
assert.equal(state.attack, 0)
assert.equal(state.guard, 0)
state = engine.advance(state)
state = engine.buy(state, 'coin')
const bought = state.zones.discard[0]!.id
assert.equal(deckSize(state), 11)
assert.equal(locateCard(state, bought)?.card.tier, 1)
assert.throws(() => engine.buy(state, 'coin'))
state = engine.reward(state, 10)
state = engine.evolve(state, bought)
assert.equal(locateCard(state, bought)?.zone, 'discard')
assert.equal(locateCard(state, bought)?.card.tier, 2)
state = engine.remove(state, bought)
assert.equal(deckSize(state), 10)
assert.equal(locateCard(state, bought)?.zone, 'removed')
assert.throws(() => engine.evolve(state, bought))
assert.throws(() => engine.remove(state, bought))
state = engine.endTurn(state)
assert.equal(state.turn, 2)
assert.equal(state.gold, 0)
assert.equal(state.zones.hand.length, 5)
assert.equal(state.zones.played.length, 0)
assert.equal(state.actions, 1)
const cap = engine.create(
  'cap',
  9,
  Array.from({ length: MAX_DECK_SIZE }, () => 'coin'),
)
assert.throws(() => engine.gain(cap, 'ward'))
const one = engine.create('one', 0, ['curse'])
assert.deepEqual(engine.playable(one), [])
assert.throws(() => engine.remove(one, one.zones.hand[0]!.id))

function trace(seed: number) {
  let current = engine.create('sim', seed, starter)
  for (let turn = 0; turn < 15; turn++) {
    let played = 0
    while (engine.playable(current).length) {
      current = engine.play(current, engine.playable(current)[0]!)
      assert.ok(++played <= MAX_DECK_SIZE)
    }
    current = engine.advance(current)
    current = engine.fight(current, current.attack, current.guard)
    current = engine.advance(current)
    current = engine.reward(current, 2, 3)
    current = engine.buy(current, 'study')
    const target = current.zones.discard.find((card) => card.tier === 1)
    if (current.xp >= 3 && target) current = engine.evolve(current, target.id)
    current = engine.endTurn(current)
    current = JSON.parse(JSON.stringify(current)) as typeof current
    engine.assertValid(current)
    assert.equal(
      DECK_ZONES.flatMap((zone) => current.zones[zone]).length,
      current.nextId - 1,
    )
  }
  return current
}
for (let seed = 0; seed < 30; seed++) assert.deepEqual(trace(seed), trace(seed))
console.log(
  'Deepheart deck engine: deterministic draw, buys, all-zone evolution and 30 replay traces.',
)
