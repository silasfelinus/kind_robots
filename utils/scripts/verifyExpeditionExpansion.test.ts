import assert from 'node:assert/strict'
import {
  LEGACY_EXPEDITION_CATALOG,
  SPACE_COUCH_EXPEDITION_CATALOG,
} from '../gameOfCaptains/multiplayer/expeditionCatalog'
import {
  EXPANDED_EXPEDITION_ENGINE,
  LEGACY_SPACE_COUCH_RULES,
  expeditionRulesFor,
} from '../gameOfCaptains/multiplayer/expeditionMatch'
import {
  newLocalExpedition,
  restoreLocalExpedition,
  serializeLocalExpedition,
} from '../gameOfCaptains/multiplayer/localExpedition'
import { applyHumanCommand, applyNextCpuCommand } from '../multiplayer/match'
import type { ExpeditionState } from '../gameOfCaptains/multiplayer/expeditionRules'

for (const deck of Object.keys(
  LEGACY_EXPEDITION_CATALOG,
) as (keyof typeof LEGACY_EXPEDITION_CATALOG)[]) {
  const old = LEGACY_EXPEDITION_CATALOG[deck]
  const next = SPACE_COUCH_EXPEDITION_CATALOG[deck]
  assert.ok(next.length > old.length, deck)
  assert.deepEqual(next.slice(0, old.length), old)
}
assert.throws(() =>
  expeditionRulesFor({ rulesVersion: 'unknown', contentVersion: 'unknown' }),
)
const old = newLocalExpedition(
  'legacy',
  123,
  'cpu',
  3,
  LEGACY_SPACE_COUCH_RULES,
)
const moved = applyHumanCommand(old, LEGACY_SPACE_COUCH_RULES, 1, {
  matchId: old.config.id,
  game: old.config.game,
  expectedRevision: 0,
  requestId: 'legacy-first',
  command: LEGACY_SPACE_COUCH_RULES.legalActions(old.state, 'couch-1')[0]!,
})
assert.ok(moved.ok)
assert.deepEqual(
  restoreLocalExpedition(serializeLocalExpedition(moved.record)),
  moved.record,
)
assert.equal(expeditionRulesFor(moved.record.config), LEGACY_SPACE_COUCH_RULES)
assert.ok(
  applyNextCpuCommand(moved.record, expeditionRulesFor(moved.record.config))
    ?.ok,
)

const openings = new Set<string>()
const outcomes = new Map<string, number>()
const strategies = ['crew', 'modules', 'balanced'] as const
const counts = { games: 0, expansions: 0, discoveries: 0 }
for (const count of [2, 3, 4]) {
  for (let seed = 1; seed <= 48; seed++) {
    const config = newLocalExpedition(
      'simulation',
      seed * 7919,
      'hotseat',
      count,
    ).config
    const rules = EXPANDED_EXPEDITION_ENGINE
    let state: ExpeditionState = rules.create(config)
    openings.add(JSON.stringify(state.decks))
    let turns = 0
    while (!rules.terminalResult(state)) {
      const actor = rules.activeSeats(state)[0]!
      const index = state.couches.findIndex((entry) => entry.id === actor)
      const legal = rules.legalActions(state, actor)
      const strategy = strategies[(seed + index) % strategies.length]!
      // Rotate strategies by seed to avoid coupling a policy to seat order.
      const action = rules.cpuChoice(
        rules.playerView(state, actor),
        legal,
        strategy,
      )
      if (action.type === 'expand') counts.expansions++
      state = rules.apply(state, actor, action)
      assert.ok(++turns <= count * 13)
      for (const couch of state.couches) {
        assert.ok(couch.credits >= 0 && couch.capacity <= 5)
        assert.ok(
          couch.crew.length <= couch.capacity && couch.modules.length <= 2,
        )
      }
    }
    assert.equal(turns, count * 13)
    for (const couch of state.couches) counts.discoveries += couch.discoveries
    for (const winner of rules.terminalResult(state)!.winners) {
      const index = state.couches.findIndex((couch) => couch.id === winner)
      const strategy = strategies[(seed + index) % strategies.length]!
      outcomes.set(strategy, (outcomes.get(strategy) ?? 0) + 1)
    }
    counts.games++
  }
}
assert.ok(openings.size >= 48)
assert.ok(counts.discoveries > 0)
console.log(
  'Space Couch expanded deck simulation:',
  counts,
  Object.fromEntries(outcomes),
)
