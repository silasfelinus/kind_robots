/**
 * Space Couch Grand Tour (expedition-4) whole-match checks: every seeded CPU
 * match ends, replays exactly and keeps resources legal; every card carries a
 * power; captains stay near a fair share of wins; redshirts strand and come
 * home; planets offer Claim/Aid and casinos Safe/Wager/Hustle; a new seat
 * comes with a free crew member, and expedition-3 matches keep their rules.
 * Run: npx tsx utils/scripts/verifySpaceCouchGrandTour.test.ts
 */
import assert from 'node:assert/strict'
import {
  GRAND_TOUR_3_ENGINE,
  GRAND_TOUR_3_SPACE_COUCH_RULES,
  GRAND_TOUR_ENGINE as engine,
  SPACE_COUCH_RULES,
  expeditionCardFace,
  expeditionRulesFor,
  isGrandTour,
} from '../gameOfCaptains/multiplayer/expeditionMatch'
import {
  STRANDED_PENALTY,
  TOUR_MAX_SEATS,
  UPKEEP_FREE_SEATS,
  type GrandTourEngine,
  type TourCommand,
  type TourState,
} from '../gameOfCaptains/multiplayer/expeditionGrandTour'
import { SPACE_COUCH_EXPEDITION_CATALOG as catalog } from '../gameOfCaptains/multiplayer/expeditionCatalog'
import {
  ALIEN_BEHAVIORS,
  CAPTAIN_POWERS,
  CREW_POWERS,
  MODULE_POWERS,
} from '../gameOfCaptains/multiplayer/expeditionPowers'
import {
  applyHumanCommand,
  applyNextCpuCommand,
  replayMatch,
} from '../multiplayer/match'
import {
  newLocalExpedition,
  restoreLocalExpedition,
  serializeLocalExpedition,
} from '../gameOfCaptains/multiplayer/localExpedition'

type Strategy = 'crew' | 'modules' | 'balanced'
const strategies: Strategy[] = ['crew', 'modules', 'balanced']

function play(
  seed: number,
  seats: number,
  draft: number,
  rules: GrandTourEngine = engine,
) {
  let state: TourState = rules.create({
    seed,
    seats: Array.from({ length: seats }, (_, i) => ({
      id: 'couch-' + (i + 1),
    })),
  })
  const commands: TourCommand[] = []
  const dealt = new Set<string>()
  for (let guard = 0; !rules.terminalResult(state); guard++) {
    assert.ok(guard < 400, 'match did not end')
    for (const deck of ['planets', 'casinos', 'encounters'] as const)
      for (const id of state.decks[deck].row) dealt.add(id)
    const actor = rules.activeSeats(state)[0]!
    const seat = Number(actor.slice(6)) - 1
    const legal = rules.legalActions(state, actor)
    // Draft from the two dealt captains by seed so every captain is measured.
    const command =
      legal[0]!.type === 'captain'
        ? legal[(draft * 31 + seat + 1) % legal.length]!
        : rules.cpuChoice(
            rules.playerView(state, actor),
            legal,
            strategies[(seat + draft) % 3]!,
          )
    commands.push(command)
    state = rules.apply(state, actor, command)
    for (const couch of state.couches) {
      assert.ok(couch.credits >= 0 && couch.prestige >= 0)
      assert.ok(couch.capacity <= TOUR_MAX_SEATS)
      assert.ok(couch.modules.length <= rules.attachmentSlots(couch))
      for (const member of couch.crew)
        assert.ok(member.fatigue >= 0 && member.fatigue <= 2)
    }
  }
  return { state, commands, dealt }
}

// Every captain, crew card, attachment and alien prints a real power.
for (const card of catalog.captains) assert.ok(CAPTAIN_POWERS[card.id])
for (const card of catalog.crew) assert.ok(CREW_POWERS[card.id])
for (const card of catalog.modules) assert.ok(MODULE_POWERS[card.id])
for (const card of catalog.aliens) assert.ok(ALIEN_BEHAVIORS[card.id])
const captainPowers = catalog.captains.map((c) => CAPTAIN_POWERS[c.id]!.power)
assert.equal(new Set(captainPowers).size, captainPowers.length)
for (const card of [
  ...catalog.captains,
  ...catalog.crew,
  ...catalog.modules,
  ...catalog.aliens,
  ...catalog.casinos,
  ...catalog.planets,
])
  assert.ok(expeditionCardFace(card.id)!.rules.length > 12, card.id)

// 240 seeded matches: finish, replay exactly, captains near a fair share.
const wins: Record<string, number> = {}
const games: Record<string, number> = {}
const strategyWins: Record<string, number> = {}
const strategyGames: Record<string, number> = {}
const capacities: number[] = []
// Couches the CPU grew past the upkeep-free three seats, and to the cap.
const bigCouch = { games: 0, wins: 0 }
const maxCouch = { games: 0, wins: 0 }
const dealtPerMatch: number[] = []
const everDealt = new Set<string>()
const totals = {
  couches: 0,
  aliens: 0,
  passes: 0,
  decisions: 0,
  aids: 0,
  casino: 0,
  rescues: 0,
}
for (let seed = 1; seed <= 240; seed++) {
  const seats = 2 + (seed % 3)
  const { state, commands, dealt } = play(seed * 7919, seats, seed)
  assert.deepEqual(play(seed * 7919, seats, seed).state, state)
  const result = engine.terminalResult(state)!
  assert.ok(result.winners.length > 0)
  dealtPerMatch.push(dealt.size)
  for (const id of dealt) everDealt.add(id)
  for (const [seat, couch] of state.couches.entries()) {
    const strategy = strategies[(seat + seed) % 3]!
    strategyGames[strategy] = (strategyGames[strategy] ?? 0) + 1
    if (result.winners.includes(couch.id))
      strategyWins[strategy] = (strategyWins[strategy] ?? 0) + seats
    capacities.push(couch.capacity)
    if (couch.capacity > UPKEEP_FREE_SEATS) {
      bigCouch.games++
      if (result.winners.includes(couch.id)) bigCouch.wins += seats
    }
    if (couch.capacity === TOUR_MAX_SEATS) {
      maxCouch.games++
      if (result.winners.includes(couch.id)) maxCouch.wins += seats
    }
    totals.couches++
    games[couch.captain!] = (games[couch.captain!] ?? 0) + 1
    // Win index: a fair captain scores 1.0 whatever the table size.
    if (result.winners.includes(couch.id))
      wins[couch.captain!] = (wins[couch.captain!] ?? 0) + seats
    if (couch.revealed) totals.aliens++
  }
  for (const command of commands) {
    totals.decisions++
    if (command.type === 'pass') totals.passes++
    if (command.type === 'rescue') totals.rescues++
    if (command.type === 'encounter' && command.stance === 'aid') totals.aids++
    if (command.type === 'encounter' && command.card.startsWith('casino-'))
      totals.casino++
  }
}
const index = Object.fromEntries(
  Object.keys(games).map((id) => [
    id,
    +((wins[id] ?? 0) / games[id]!).toFixed(2),
  ]),
)
assert.equal(Object.keys(index).length, catalog.captains.length)
for (const [id, value] of Object.entries(index))
  assert.ok(value > 0.7 && value < 1.5, id + ' win index ' + value)
assert.ok(totals.aliens / totals.couches > 0.3, 'aliens too rare')
assert.ok(totals.passes / totals.decisions < 0.2, 'too many dead turns')
assert.ok(totals.aids > 0 && totals.casino > 0 && totals.rescues > 0)
// No strategy runs away with the game (measured 0.90-1.23).
for (const strategy of strategies) {
  const value = (strategyWins[strategy] ?? 0) / strategyGames[strategy]!
  assert.ok(value > 0.7 && value < 1.5, strategy + ' win index ' + value)
}
// Couch size stays a trade-off: no runaway to the seat cap.
assert.ok(
  capacities.filter((seats) => seats >= TOUR_MAX_SEATS).length <
    capacities.length * 0.1,
  'runaway couch capacity',
)
// expedition-4: a seat comes with its crew, so CPU couches reach the full
// five seats sometimes (measured 24 of 720 couches, 3.3%) without a five-seat
// couch running away with the game (measured win index 0.58), and four or
// more seats is no runaway either (measured 496 couches, win index 1.14).
const maxSeated = capacities.filter((seats) => seats === TOUR_MAX_SEATS).length
assert.ok(
  maxSeated >= capacities.length * 0.02 &&
    maxSeated <= capacities.length * 0.15,
  'five-seat couches: ' + maxSeated,
)
const maxCouchIndex = maxCouch.wins / maxCouch.games
assert.ok(maxCouchIndex < 1.5, 'five-seat couch win index ' + maxCouchIndex)
const bigCouchIndex = bigCouch.wins / bigCouch.games
assert.ok(bigCouchIndex < 1.5, 'big couch win index ' + bigCouchIndex)

// expedition-3 (seats came empty) keeps its own CPU play for old matches:
// CPU couches sometimes grow past three seats (measured 44 of 720 couches at
// four seats, 6.1%) and never to five, without a bigger couch running away
// (measured win index 0.75).
const legacySeats = { big: 0, bigWins: 0, max: 0, couches: 0 }
for (let seed = 1; seed <= 240; seed++) {
  const seats = 2 + (seed % 3)
  const { state } = play(seed * 7919, seats, seed, GRAND_TOUR_3_ENGINE)
  assert.deepEqual(
    play(seed * 7919, seats, seed, GRAND_TOUR_3_ENGINE).state,
    state,
  )
  const result = GRAND_TOUR_3_ENGINE.terminalResult(state)!
  for (const couch of state.couches) {
    legacySeats.couches++
    if (couch.capacity === TOUR_MAX_SEATS) legacySeats.max++
    if (couch.capacity <= UPKEEP_FREE_SEATS) continue
    legacySeats.big++
    if (result.winners.includes(couch.id)) legacySeats.bigWins += seats
  }
}
assert.ok(
  legacySeats.big >= legacySeats.couches * 0.02,
  'expedition-3 CPU never grows past three seats: ' + legacySeats.big,
)
assert.ok(
  legacySeats.big < legacySeats.couches * 0.2,
  'expedition-3 CPU over-expands: ' + legacySeats.big,
)
assert.ok(legacySeats.max < legacySeats.couches * 0.1)
assert.ok(legacySeats.bigWins / legacySeats.big < 1.5)
// Variety: every destination card is dealt somewhere, and a match shows a
// broad slice of the deck rather than the same few cards (measured avg 23).
const destinations = [
  ...catalog.planets,
  ...catalog.casinos,
  ...catalog.encounters,
]
assert.deepEqual(
  destinations.filter((card) => !everDealt.has(card.id)).map((c) => c.id),
  [],
)
const averageDealt =
  dealtPerMatch.reduce((sum, n) => sum + n, 0) / dealtPerMatch.length
assert.ok(averageDealt >= 15, 'repetitive destinations: ' + averageDealt)

// A failed hazard strands a redshirt; a rescue brings them home for prestige.
{
  const base = engine.create({ seed: 5, seats: [{ id: 'a' }, { id: 'b' }] })
  base.phase = 'encounter'
  base.round = 1
  const hazard = catalog.encounters.find(
    (c) => c.hazardous && c.difficulty >= 5,
  )!
  const shirt = catalog.redshirts.find((c) => c.skill !== hazard.skill)!
  base.decks.encounters.row = [hazard.id]
  base.couches[0] = {
    ...base.couches[0]!,
    captain: 'captain-rex',
    credits: 10,
    crew: [{ id: shirt.id, fatigue: 0 }],
  }
  base.couches[1] = {
    ...base.couches[1]!,
    captain: 'captain-vale',
    credits: 10,
  }
  let failed: TourState | null = null
  for (let rng = 1; rng < 200 && !failed; rng++) {
    const next = engine.apply({ ...structuredClone(base), rng }, 'a', {
      type: 'encounter',
      card: hazard.id,
      crew: [shirt.id],
      mode: 'normal',
      stance: null,
    })
    if (next.last?.success === false) failed = next
  }
  assert.ok(failed)
  assert.deepEqual(failed.couches[0]!.stranded, [shirt.id])
  assert.deepEqual(failed.couches[0]!.crew, [])
  const rescue = engine
    .legalActions(failed, 'a')
    .find((a) => a.type === 'rescue' && a.card === shirt.id)
  assert.ok(rescue)
  const home = engine.apply(failed, 'a', rescue)
  assert.deepEqual(
    home.couches[0]!.crew.map((m) => m.id),
    [shirt.id],
  )
  assert.equal(home.couches[0]!.prestige, failed.couches[0]!.prestige + 1)
  assert.ok(STRANDED_PENALTY > 0)
}

// Planets offer Claim and Aid; casinos offer Safe and a crew hustle.
{
  let state = engine.create({ seed: 77, seats: [{ id: 'a' }, { id: 'b' }] })
  state = engine.apply(state, 'a', engine.legalActions(state, 'a')[0]!)
  state = engine.apply(state, 'b', engine.legalActions(state, 'b')[0]!)
  const actor = engine.activeSeats(state)[0]!
  const legal = engine.legalActions(state, actor)
  const planet = state.decks.planets.row[0]!
  const casino = state.decks.casinos.row[0]!
  const has = (test: (a: TourCommand) => boolean) => legal.some(test)
  for (const stance of ['claim', 'aid'])
    assert.ok(
      has(
        (a) =>
          a.type === 'encounter' && a.card === planet && a.stance === stance,
      ),
    )
  for (const mode of ['safe', 'normal'])
    assert.ok(
      has(
        (a) => a.type === 'encounter' && a.card === casino && a.mode === mode,
      ),
    )
}

// expedition-4: adding a seat seats the first redshirt in the row for free;
// expedition-3 adds an empty seat from the same position.
{
  let state = engine.create({ seed: 31, seats: [{ id: 'a' }, { id: 'b' }] })
  state = engine.apply(state, 'a', engine.legalActions(state, 'a')[0]!)
  state = engine.apply(state, 'b', engine.legalActions(state, 'b')[0]!)
  state.couches[0]!.captain = 'captain-vale'
  state.couches[0]!.capacity = 2
  state.couches[0]!.credits = 20
  state.phase = 'outfit'
  state.order = [0, 1]
  state.turn = 0
  const shirt = state.decks.redshirts.row[0]!
  const next = state.decks.redshirts.draw[0]!
  const view = engine.playerView(state, 'a')
  assert.equal(view.couches[0]!.expansionCrew, shirt)
  const grown = engine.apply(state, 'a', { type: 'expand' })
  assert.equal(grown.couches[0]!.capacity, 3)
  assert.deepEqual(grown.couches[0]!.crew, [{ id: shirt, fatigue: 0 }])
  assert.equal(
    grown.couches[0]!.credits,
    20 - engine.expansionCost(state.couches[0]!),
  )
  assert.equal(grown.last?.card, shirt)
  assert.ok(!grown.decks.redshirts.row.includes(shirt))
  assert.ok(grown.decks.redshirts.row.includes(next))
  const legacy = GRAND_TOUR_3_ENGINE.apply(state, 'a', { type: 'expand' })
  assert.equal(legacy.couches[0]!.capacity, 3)
  assert.deepEqual(legacy.couches[0]!.crew, [])
  assert.equal(
    GRAND_TOUR_3_ENGINE.playerView(state, 'a').couches[0]!.expansionCrew,
    null,
  )
  // A full four-seat couch reaches five with a fifth crew member aboard.
  const four = structuredClone(state)
  four.couches[0]!.capacity = 4
  four.couches[0]!.crew = state.decks.crew.row
    .slice(0, 3)
    .concat(state.decks.redshirts.draw.slice(1, 2))
    .map((id) => ({ id, fatigue: 0 }))
  for (const member of four.couches[0]!.crew) {
    four.decks.crew.row = four.decks.crew.row.filter((id) => id !== member.id)
    four.decks.redshirts.draw = four.decks.redshirts.draw.filter(
      (id) => id !== member.id,
    )
  }
  const five = engine.apply(four, 'a', { type: 'expand' })
  assert.equal(five.couches[0]!.capacity, TOUR_MAX_SEATS)
  assert.equal(five.couches[0]!.crew.length, TOUR_MAX_SEATS)
  assert.ok(
    !engine.legalActions(five, 'a').some((action) => action.type === 'expand'),
  )
}

// Saved expedition-3 matches restore, continue and replay on expedition-3.
{
  const old = { rulesVersion: 'expedition-3', contentVersion: 'grand-tour-1' }
  let record = newLocalExpedition('old', 41, 'cpu', 3, old)
  assert.equal(record.config.rulesVersion, 'expedition-3')
  assert.equal(
    expeditionRulesFor(record.config),
    GRAND_TOUR_3_SPACE_COUCH_RULES,
  )
  assert.ok(isGrandTour(record.config))
  const rules = GRAND_TOUR_3_SPACE_COUCH_RULES
  for (let i = 0; i < 200 && !rules.terminalResult(record.state); i++) {
    const cpu = applyNextCpuCommand(record, rules)
    if (cpu?.ok) {
      record = cpu.record
      continue
    }
    const actor = rules.activeSeats(record.state)[0]!
    const legal = rules.legalActions(record.state, actor)
    const expand = legal.find((action) => action.type === 'expand')
    const human = applyHumanCommand(record, rules, 1, {
      matchId: record.config.id,
      game: record.config.game,
      expectedRevision: record.revision,
      requestId: 'o-' + record.revision,
      command: expand ?? legal[legal.length - 1]!,
    })
    assert.ok(human.ok)
    record = human.record
  }
  assert.ok(rules.terminalResult(record.state))
  const restored = restoreLocalExpedition(serializeLocalExpedition(record))
  assert.equal(restored.config.rulesVersion, 'expedition-3')
  assert.deepEqual(restored.state, record.state)
  assert.deepEqual(
    replayMatch(record.config, rules, record.events).state,
    record.state,
  )
}

// New local matches use Grand Tour and run through the shared match host.
{
  let record = newLocalExpedition('t', 99, 'cpu', 3)
  assert.equal(record.config.rulesVersion, 'expedition-4')
  assert.equal(expeditionRulesFor(record.config), SPACE_COUCH_RULES)
  for (
    let i = 0;
    i < 200 && !SPACE_COUCH_RULES.terminalResult(record.state);
    i++
  ) {
    const cpu = applyNextCpuCommand(record, SPACE_COUCH_RULES)
    if (cpu?.ok) {
      record = cpu.record
      continue
    }
    const actor = SPACE_COUCH_RULES.activeSeats(record.state)[0]!
    const legal = SPACE_COUCH_RULES.legalActions(record.state, actor)
    const human = applyHumanCommand(record, SPACE_COUCH_RULES, 1, {
      matchId: record.config.id,
      game: record.config.game,
      expectedRevision: record.revision,
      requestId: 'h-' + record.revision,
      command: legal[legal.length - 1]!,
    })
    assert.ok(human.ok)
    record = human.record
  }
  assert.ok(SPACE_COUCH_RULES.terminalResult(record.state))
  assert.deepEqual(
    replayMatch(record.config, SPACE_COUCH_RULES, record.events).state,
    record.state,
  )
}

console.log('Space Couch Grand Tour verified:', {
  index,
  strategies: Object.fromEntries(
    strategies.map((strategy) => [
      strategy,
      +((strategyWins[strategy] ?? 0) / strategyGames[strategy]!).toFixed(2),
    ]),
  ),
  averageDealt: +averageDealt.toFixed(1),
  maxSeats: Math.max(...capacities),
  seats: Object.fromEntries(
    [2, 3, 4, 5].map((size) => [
      size,
      capacities.filter((seats) => seats === size).length,
    ]),
  ),
  bigCouchIndex: +bigCouchIndex.toFixed(2),
  fiveSeatIndex: +maxCouchIndex.toFixed(2),
  expedition3: legacySeats,
  ...totals,
})
