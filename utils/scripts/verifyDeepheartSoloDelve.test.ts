import assert from 'node:assert/strict'
import {
  applySoloCommand,
  createSoloDelve,
  restoreSoloDelve,
  soloCpuChoice,
  soloLegalActions,
  type SoloCommand,
  type SoloDelveState,
} from '../deepheart/deckbuilding/soloDelve'
import {
  DELVE_HEROES,
  DELVE_FAMILIES,
} from '../deepheart/deckbuilding/delveCatalog'
import { deckEngine } from '../deepheart/deckbuilding/deckEngine'

const engine = deckEngine(DELVE_FAMILIES)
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
function trace(seed: number, hero: string, aggressive: boolean) {
  let state = createSoloDelve(seed, hero)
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
    history.push(command)
    state = restoreSoloDelve(JSON.parse(JSON.stringify(next)) as SoloDelveState)
    engine.assertValid(state.deck)
    assert.ok(state.hp >= 0 && state.hp <= state.maxHp)
    assert.ok(state.energy >= 0 && state.energy <= 3)
    assert.ok(state.gold >= 0)
    assert.ok(new Set(state.visited).size === state.visited.length)
    assert.ok(history.length < 3000)
  }
  let replay = createSoloDelve(seed, hero)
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
for (let seed = 1; seed <= 30; seed++) {
  const hero = DELVE_HEROES[seed % DELVE_HEROES.length]!.id
  trace(seed, hero, true)
  trace(seed, hero, false)
}
assert.ok(victories > 0, 'at least one viable CPU route')
assert.ok(defeats > 0, 'reckless policy must fail')
for (const type of ['door', 'play', 'end-turn', 'take'])
  assert.ok(actions.has(type), type)
assert.ok(phases.has('camp') || phases.has('shop'))
console.log(
  'Deepheart Solo Delve: 60 deterministic complete run traces; victories:',
  victories,
  'defeats:',
  defeats,
)
