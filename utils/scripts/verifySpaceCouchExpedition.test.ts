import assert from 'node:assert/strict'
import {
  expeditionRules,
  ROUNDS,
  MAX_SEATS,
  MAX_MODULES,
  type DestinationKind,
  type ExpeditionCatalog,
  type ExpeditionCommand,
  type Skill,
} from '../gameOfCaptains/multiplayer/expeditionRules'

const skills: Skill[] = ['science', 'diplomacy', 'engineering', 'nerve']
const skill = (i: number) => skills[i % skills.length]!
const cards = <T>(n: number, make: (i: number) => T) =>
  Array.from({ length: n }, (_, i) => make(i))
const destinations = (kind: DestinationKind, n: number) =>
  cards(n, (i) => ({
    id: kind + '-' + i,
    kind,
    skill: skill(i),
    difficulty: 3 + (i % 4),
    credits: 2 + (i % 3),
    prestige: 1 + (i % 3),
    hazardous: i % 2 === 0,
  }))
const catalog: ExpeditionCatalog = {
  captains: cards(6, (i) => ({
    id: 'captain-' + i,
    skill: skill(i),
    credits: 5 + (i % 3),
  })),
  crew: cards(12, (i) => ({
    id: 'crew-' + i,
    skill: skill(i),
    cost: 3,
    strength: 2,
  })),
  redshirts: cards(8, (i) => ({
    id: 'redshirt-' + i,
    skill: skill(i),
    cost: 1,
    strength: 1,
  })),
  planets: destinations('planet', 12),
  casinos: destinations('casino', 8),
  encounters: destinations('other', 12),
  aliens: cards(8, (i) => ({
    id: 'alien-' + i,
    clue: 'clue-' + i,
    trigger: ['planet', 'casino', 'other'][i % 3] as DestinationKind,
    prestige: 2,
  })),
  modules: cards(10, (i) => ({
    id: 'module-' + i,
    skill: skill(i),
    cost: 3,
    bonus: 1,
  })),
}
const rules = expeditionRules(catalog)
const seats = (n: number) => cards(n, (i) => ({ id: 'seat-' + i }))
const initial = rules.create({ seed: 72, seats: seats(4) })
assert.deepEqual(initial, rules.create({ seed: 72, seats: seats(4) }))
assert.notDeepEqual(initial, rules.create({ seed: 73, seats: seats(4) }))
assert.throws(() => rules.create({ seed: 72, seats: seats(1) }))
assert.throws(() => expeditionRules({ ...catalog, aliens: [] }))
assert.throws(() =>
  rules.apply(initial, 'seat-1', {
    type: 'captain',
    card: initial.captains[0]!,
  }),
)
const view = rules.playerView(initial, 'seat-0')
assert.equal(
  view.alienClue,
  catalog.aliens.find((card) => card.id === initial.couches[0]!.alien)!.clue,
)
assert.ok(view.couches.every((couch) => couch.revealedAlien === null))
for (const forbidden of ['rng', 'draw', 'seed', 'alien'])
  assert.ok(!JSON.stringify(view).includes('"' + forbidden + '"'))
assert.equal(rules.commandKey({ type: 'pass', actor: 'seat-1' }), null)
assert.equal(rules.legalActions(initial, 'seat-1').length, 0)
let expanded = 0
let modules = 0
const outcomes = new Set<string>()
for (const count of [2, 3, 4]) {
  for (let seed = 1; seed <= 30; seed++) {
    const config = { seed, seats: seats(count) }
    let state = rules.create(config)
    const history: { actor: string; command: ExpeditionCommand }[] = []
    while (rules.terminalResult(state) === null) {
      const actor = rules.activeSeats(state)[0]!
      const legal = rules.legalActions(state, actor)
      const strategy =
        actor === 'seat-0'
          ? 'crew'
          : actor === 'seat-1'
            ? 'modules'
            : 'balanced'
      const command = rules.cpuChoice(
        rules.playerView(state, actor),
        legal,
        strategy,
      )
      assert.ok(
        legal.some(
          (entry) => rules.commandKey(entry) === rules.commandKey(command),
        ),
      )
      const before = structuredClone(state)
      const next = rules.apply(state, actor, command)
      assert.deepEqual(state, before)
      state = JSON.parse(JSON.stringify(next)) as typeof state
      history.push({ actor, command })
      if (command.type === 'expand') expanded++
      if (command.type === 'module') modules++
      const owned = state.couches.flatMap((couch) => [
        ...couch.crew.map((member) => member.id),
        ...couch.modules,
        ...(couch.captain ? [couch.captain] : []),
      ])
      assert.equal(new Set(owned).size, owned.length)
      for (const couch of state.couches) {
        assert.ok(couch.credits >= 0 && couch.prestige >= 0)
        assert.ok(
          couch.crew.length <= couch.capacity && couch.capacity <= MAX_SEATS,
        )
        assert.ok(couch.modules.length <= MAX_MODULES)
        assert.ok(
          couch.crew.every(
            (member) => member.fatigue >= 0 && member.fatigue <= 2,
          ),
        )
      }
      assert.ok(history.length <= count * (1 + ROUNDS * 2))
    }
    assert.equal(history.length, count * (1 + ROUNDS * 2))
    assert.equal(state.round, ROUNDS)
    assert.equal(rules.activeSeats(state).length, 0)
    const result = rules.terminalResult(state)!
    assert.ok(result.winners.length >= 1)
    outcomes.add(JSON.stringify(result.scores))
    let replay = rules.create(config)
    for (const { actor, command } of history)
      replay = rules.apply(replay, actor, command)
    assert.deepEqual(replay, state)
  }
}
assert.ok(expanded > 0)
assert.ok(modules > 0)
assert.ok(outcomes.size > 30)
console.log('Space Couch expedition: 90 seeded CPU matches completed.')
