import assert from 'node:assert/strict'
import {
  applySoloCommand,
  createSoloDelve,
  restoreSoloDelve,
  soloCpuChoice,
  soloLegalActions,
  SOLO_DELVE_CONTENT_VERSION,
  SOLO_PREVIOUS_CONTENT_VERSION,
  type SoloCommand,
  type SoloDelveState,
} from '../deepheart/deckbuilding/soloDelve'
import {
  COMPETITIVE_DELVE_MONSTERS,
  DELVE_CONTENT_VERSION,
  DELVE_HEROES,
  DELVE_FAMILIES,
  DELVE_MONSTERS,
} from '../deepheart/deckbuilding/delveCatalog'
import { deckEngine, deckSize } from '../deepheart/deckbuilding/deckEngine'
import { DEEPHEART_ART_IDS } from '../deepheart/renderedArt'

const engine = deckEngine(DELVE_FAMILIES)
assert.equal(DELVE_HEROES.length, 12)
assert.equal(new Set(DELVE_HEROES.map((hero) => hero.id)).size, 12)
assert.equal(
  new Set(DELVE_HEROES.map((hero) => hero.starter.join(','))).size,
  12,
)
for (const hero of DELVE_HEROES) {
  assert.ok(DEEPHEART_ART_IDS[hero.artKey], hero.id)
  const initial = createSoloDelve(42, hero.id)
  assert.equal(deckSize(initial.deck), 10)
  assert.deepEqual(
    [...initial.deck.zones.hand, ...initial.deck.zones.draw]
      .map((card) => card.family)
      .sort(),
    [...hero.starter].sort(),
  )
  assert.deepEqual(restoreSoloDelve(initial), initial)
}
assert.equal(COMPETITIVE_DELVE_MONSTERS.length, 15)
assert.equal(DELVE_MONSTERS.length, 39)
assert.equal(new Set(DELVE_MONSTERS.map((entry) => entry.id)).size, 39)
for (const depth of [1, 2, 3]) {
  const entries = DELVE_MONSTERS.filter((entry) => entry.depth === depth)
  assert.equal(entries.filter((entry) => !entry.boss).length, 12)
  assert.equal(entries.filter((entry) => entry.boss).length, 1)
}
for (const entry of DELVE_MONSTERS.slice(15))
  assert.ok(DEEPHEART_ART_IDS[entry.artKey], entry.id)
const oldIds = new Set<string>(
  COMPETITIVE_DELVE_MONSTERS.map((entry) => entry.id),
)
const sampled = new Set<string>()
for (let seed = 1; seed <= 180; seed++) {
  const legacy = createSoloDelve(seed, 'brannoc', DELVE_CONTENT_VERSION)
  assert.equal(legacy.contentVersion, DELVE_CONTENT_VERSION)
  assert.deepEqual(restoreSoloDelve(legacy), legacy)
  assert.ok(legacy.doors.every((door) => oldIds.has(door.monster!)))
  const previous = createSoloDelve(
    seed,
    'brannoc',
    SOLO_PREVIOUS_CONTENT_VERSION,
  )
  assert.deepEqual(restoreSoloDelve(previous), previous)
  const expanded = createSoloDelve(seed, 'brannoc')
  assert.equal(expanded.contentVersion, SOLO_DELVE_CONTENT_VERSION)
  for (const door of expanded.doors) sampled.add(door.monster!)
}
assert.equal(sampled.size, 12, 'all first-layer enemies occur across seeds')

const start = createSoloDelve(12, DELVE_HEROES[0]!.id)
assert.deepEqual(start, createSoloDelve(12, DELVE_HEROES[0]!.id))
assert.notDeepEqual(start.deck, createSoloDelve(13, DELVE_HEROES[0]!.id).deck)
assert.throws(() => createSoloDelve(12, 'missing'))
assert.throws(() => applySoloCommand(start, { type: 'buy', id: 'heart' }))
assert.throws(() => restoreSoloDelve({ ...start, hp: -1 }))
const first = applySoloCommand(start, soloLegalActions(start)[0]!)
assert.equal(start.phase, 'route')
assert.equal(first.phase, 'combat')
assert.ok(first.enemy!.intent > 0)
assert.throws(() => applySoloCommand(first, { type: 'door', id: '1-0-0' }))
let doomed = first
while (doomed.phase === 'combat')
  doomed = applySoloCommand(doomed, { type: 'end-turn' })
assert.equal(doomed.phase, 'defeat')
assert.deepEqual(soloLegalActions(doomed), [])

const actions = new Set<string>()
const phases = new Set<string>()
let victories = 0
let defeats = 0
function trace(
  seed: number,
  hero: string,
  aggressive: boolean,
  legacy = false,
) {
  const version = legacy ? DELVE_CONTENT_VERSION : SOLO_DELVE_CONTENT_VERSION
  let state = createSoloDelve(seed, hero, version)
  const history: SoloCommand[] = []
  while (state.phase !== 'victory' && state.phase !== 'defeat') {
    phases.add(state.phase)
    const legal = soloLegalActions(state)
    assert.ok(legal.length)
    const command = aggressive
      ? soloCpuChoice(state, legal)
      : (legal.find((action) => action.type === 'end-turn') ?? legal[0]!)
    actions.add(command.type)
    const before: SoloDelveState = structuredClone(state)
    const next = applySoloCommand(state, command)
    assert.deepEqual(state, before)
    if (command.type === 'play') {
      assert.equal(deckSize(next.deck), deckSize(before.deck))
      assert.equal(
        next.deck.zones.played.length,
        before.deck.zones.played.length + 1,
      )
      assert.equal(next.gold, before.gold)
    }
    if (command.type === 'buy' || command.type === 'take') {
      assert.equal(deckSize(next.deck), deckSize(before.deck) + 1)
      const price =
        command.type === 'buy'
          ? DELVE_FAMILIES.find((family) => family.id === command.id)!.cost + 2
          : 0
      assert.equal(next.gold, before.gold - price)
    }
    if (command.type === 'remove') {
      assert.equal(deckSize(next.deck), deckSize(before.deck) - 1)
      assert.equal(next.gold, before.gold - 4)
    }
    if (command.type === 'evolve') {
      assert.equal(deckSize(next.deck), deckSize(before.deck))
      const prior = [
        ...before.deck.zones.hand,
        ...before.deck.zones.draw,
        ...before.deck.zones.discard,
        ...before.deck.zones.played,
      ].find((card) => card.id === command.id)!
      assert.equal(next.deck.xp, before.deck.xp - (prior.tier === 1 ? 3 : 5))
    }
    history.push(command)
    state = restoreSoloDelve(JSON.parse(JSON.stringify(next)) as SoloDelveState)
    engine.assertValid(state.deck)
    assert.equal(state.contentVersion, version)
    if (legacy) {
      assert.ok(!state.enemy || oldIds.has(state.enemy.id))
      assert.ok(
        state.doors.every((door) => !door.monster || oldIds.has(door.monster)),
      )
    }
    assert.ok(state.hp >= 0 && state.hp <= state.maxHp)
    assert.ok(state.energy >= 0 && state.energy <= 3)
    assert.ok(state.gold >= 0)
    assert.ok(new Set(state.visited).size === state.visited.length)
    assert.ok(history.length < 3000)
  }
  let replay = createSoloDelve(seed, hero, version)
  for (const command of history) replay = applySoloCommand(replay, command)
  assert.deepEqual(replay, state)
  assert.equal(soloLegalActions(state).length, 0)
  if (state.phase === 'victory') {
    assert.equal(state.depth, 3)
    assert.equal(state.visited.length, 15)
    victories++
  } else defeats++
  return state
}
for (let seed = 1; seed <= 36; seed++) {
  const hero = DELVE_HEROES[seed % DELVE_HEROES.length]!.id
  trace(seed, hero, true)
  trace(seed, hero, false)
}
for (let seed = 1; seed <= 6; seed++) trace(seed, 'brannoc', true, true)
assert.ok(victories > 0, 'at least one viable CPU route')
assert.ok(defeats > 0, 'reckless policy must fail')
for (const type of ['door', 'play', 'end-turn', 'take'])
  assert.ok(actions.has(type), type)
assert.ok(phases.has('camp') || phases.has('shop'))
console.log(
  'Deepheart Solo Delve: 78 deterministic complete run traces; victories:',
  victories,
  'defeats:',
  defeats,
)
