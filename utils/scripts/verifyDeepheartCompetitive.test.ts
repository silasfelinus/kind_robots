import {
  buildDeepheartDeckReview,
  DECK_REVIEW_LIMIT,
} from '../deepheart/deckReview'
import assert from 'node:assert/strict'
import {
  createMatch,
  applyHumanCommand,
  applyNextCpuCommand,
  matchPlayerView,
  replayMatch,
  type MatchConfig,
  type MatchSeat,
} from '../multiplayer/match'
import {
  DEEPHEART_COMPETITIVE_RULES as rules,
  DEEPHEART_EXPANDED_COMPETITIVE_RULES as expanded,
  DEEPHEART_CURRENT_COMPETITIVE_RULES as current,
  DEEPHEART_V6_COMPETITIVE_RULES,
  DEEPHEART_MARKET_COMPETITIVE_RULES as market,
  competitiveRulesFor,
} from '../deepheart/deckbuilding/competitiveDelve'
import {
  DELVE_FAMILIES,
  DELVE_HEROES,
  DELVE_MONSTERS,
  COMPETITIVE_DELVE_HEROES,
  COMPETITIVE_DELVE_MONSTERS,
  CREW_DELVERS,
  DELVE_ROOMS,
  EXPANDED_DELVE_ROOMS,
  EXPANDED_DELVE_MARKET,
  LEGACY_DELVE_FAMILIES,
  COMPETITIVE_FAMILIES,
} from '../deepheart/deckbuilding/delveCatalog'
import { deckEngine, deckSize } from '../deepheart/deckbuilding/deckEngine'

import { FORMATS, simulateV6, runV6Playtest } from './deepheartV6Simulation'

assert.equal(LEGACY_DELVE_FAMILIES.length, 24)
assert.equal(DELVE_FAMILIES.length, 27)
assert.equal(EXPANDED_DELVE_ROOMS.length, 14)
assert.equal(EXPANDED_DELVE_MARKET.length, 23)
assert.deepEqual(
  COMPETITIVE_DELVE_HEROES.map((hero) => hero.id),
  ['brannoc', 'oona', 'grell', 'corvin', 'thessaly', 'pip'],
)
assert.equal(
  COMPETITIVE_DELVE_MONSTERS.filter((entry) => !entry.boss).length,
  12,
)
assert.equal(COMPETITIVE_DELVE_MONSTERS.filter((entry) => entry.boss).length, 3)
assert.equal(DELVE_ROOMS.length, 8)
assert.equal(
  new Set(
    DELVE_FAMILIES.flatMap((entry) => entry.tiers.map((face) => face.artKey)),
  ).size,
  81,
)
const engine = deckEngine(COMPETITIVE_FAMILIES)

const compatibilityConfig: MatchConfig = {
  id: 'delve-compatibility',
  game: rules.game,
  rulesVersion: rules.rulesVersion,
  contentVersion: rules.contentVersion,
  seed: 42,
  seats: [
    { id: 'p0', kind: 'human', userId: 1 },
    { id: 'p1', kind: 'cpu' },
    { id: 'p2', kind: 'human', userId: 2 },
  ],
}
for (const key of ['game', 'rulesVersion', 'contentVersion'] as const) {
  const incompatible = { ...compatibilityConfig, [key]: 'unsupported' }
  assert.throws(() => createMatch(incompatible, rules), /Invalid match/)
  assert.throws(() => replayMatch(incompatible, rules, []), /Invalid match/)
  const record = createMatch(compatibilityConfig, rules)
  const changed = { ...record, config: incompatible }
  assert.equal(matchPlayerView(changed, rules, 1), null)
  assert.deepEqual(applyNextCpuCommand(changed, rules), {
    ok: false,
    error: 'wrong-game',
  })
  assert.deepEqual(
    applyHumanCommand(changed, rules, 1, {
      matchId: record.config.id,
      game: incompatible.game,
      expectedRevision: 0,
      requestId: 'incompatible',
      command: rules.legalActions(record.state, 'p0')[0],
    }),
    { ok: false, error: 'wrong-game' },
  )
}

let mixed = createMatch(compatibilityConfig, rules)
for (const userId of [1, 2]) {
  const view = matchPlayerView(mixed, rules, userId)!
  assert.equal(view.status, 'your-turn')
  const next = applyHumanCommand(mixed, rules, userId, {
    matchId: mixed.config.id,
    game: mixed.config.game,
    expectedRevision: mixed.revision,
    requestId: 'draft-' + userId,
    command: view.legalActions[0],
  })
  assert.ok(next.ok)
  mixed = JSON.parse(JSON.stringify(next.record)) as typeof mixed
  if (userId === 1) {
    const cpu = applyNextCpuCommand(mixed, rules)
    assert.ok(cpu?.ok)
    mixed = JSON.parse(JSON.stringify(cpu.record)) as typeof mixed
  }
}
const firstView = matchPlayerView(mixed, rules, 1)!
const secondView = matchPlayerView(mixed, rules, 2)!
assert.equal(firstView.status, 'your-turn')
assert.equal(secondView.status, 'waiting')
assert.deepEqual(secondView.legalActions, [])
assert.equal(firstView.board.own?.hand.length, 5)
assert.equal(secondView.board.own?.hand.length, 5)
const firstCards = new Set(
  firstView.board.own!.collection.map((card) => card.id),
)
assert.ok(
  secondView.board.own!.collection.every((card) => !firstCards.has(card.id)),
)
assert.deepEqual(
  firstView.board.players.map((player) => player.id),
  ['p0', 'p1', 'p2'],
)
assert.deepEqual(replayMatch(compatibilityConfig, rules, mixed.events), mixed)

// Results are public only after a match ends; hidden decks stay private.
{
  const config = {
    ...compatibilityConfig,
    contentVersion: current.contentVersion,
  }
  let state = current.create(config)
  assert.equal(current.playerView(state, 'p0').resultDetails, null)
  let moves = 0
  while (!current.terminalResult(state)) {
    const actor = current.activeSeats(state)[0]!
    const view = current.playerView(state, actor)
    const legal = current.legalActions(state, actor)
    state = current.apply(state, actor, current.cpuChoice(view, legal))
    assert.ok(++moves < 1500)
  }
  const view = current.playerView(state, 'p0')
  const details = view.resultDetails!
  assert.ok(details)
  assert.equal(details.round, state.round)
  assert.equal(
    details.reason,
    state.finalBossDefeated ? 'hollow-king' : 'round-cap',
  )
  for (const crew of details.crews) {
    const score = view.result!.scores.find((entry) => entry.id === crew.id)!
    assert.equal(
      crew.layers.reduce((sum, layer) => sum + layer.renown, crew.bossRenown),
      score.score,
    )
    assert.ok(crew.highlights.length <= 3)
  }
  assert.deepEqual(current.playerView(state, 'p1').resultDetails, details)
}

const actions = new Set<string>()
const winners = new Set<string>()
for (const count of [2, 3, 4]) {
  for (let seed = 1; seed <= 12; seed++) {
    const seats: MatchSeat[] = Array.from({ length: count }, (_, i) =>
      i === 0
        ? { id: 'p0', kind: 'human', userId: 1 }
        : { id: 'p' + i, kind: 'cpu' },
    )
    const config: MatchConfig = {
      id: 'delve-' + count + '-' + seed,
      game: rules.game,
      rulesVersion: rules.rulesVersion,
      contentVersion: rules.contentVersion,
      seed,
      seats,
    }
    let record = createMatch(config, rules)
    assert.deepEqual(record, createMatch(config, rules))
    assert.equal(matchPlayerView(record, rules, 999), null)
    while (rules.terminalResult(record.state) === null) {
      const actor = rules.activeSeats(record.state)[0]!
      const legal = rules.legalActions(record.state, actor)
      const view = rules.playerView(record.state, actor)
      let next
      if (actor === 'p0') {
        const command = rules.cpuChoice(view, legal)
        next = applyHumanCommand(record, rules, 1, {
          matchId: config.id,
          game: config.game,
          expectedRevision: record.revision,
          requestId: 'human-' + record.revision,
          command,
        })
      } else next = applyNextCpuCommand(record, rules)
      assert.ok(next?.ok)
      const event = next.record.events.at(-1)!
      actions.add(event.command.type)
      assert.ok(
        legal.some(
          (entry) =>
            rules.commandKey(entry) === rules.commandKey(event.command),
        ),
      )
      record = JSON.parse(JSON.stringify(next.record)) as typeof record
      for (const player of record.state.players)
        if (player.deck) engine.assertValid(player.deck)
      assert.ok(
        Object.values(record.state.stock).every(
          (stock) => stock >= 0 && stock <= 2,
        ),
      )
      assert.ok(
        record.state.players.every(
          (player) => player.wounds >= 0 && player.wounds <= 9,
        ),
      )
      assert.ok(record.revision < 1500)
      const projection = matchPlayerView(record, rules, 1)!
      const serialized = JSON.stringify(projection)
      for (const forbidden of [
        'rng',
        'marketQueue',
        'monsterQueue',
        'roomQueue',
        'zones',
        'seed',
      ])
        assert.ok(!serialized.includes('"' + forbidden + '"'))
      assert.ok(projection.board.players.every((player) => !('hand' in player)))
    }
    assert.deepEqual(replayMatch(config, rules, record.events), record)
    assert.equal(record.state.depth, 3)
    assert.ok(
      record.state.players.every(
        (player) => player.deck!.turn === record.state.players[0]!.deck!.turn,
      ),
    )
    rules.terminalResult(record.state)!.winners.forEach((id) => winners.add(id))
  }
}
for (const type of ['hero', 'play', 'fight', 'room', 'buy', 'evolve', 'end'])
  assert.ok(actions.has(type), type)
assert.ok(winners.size > 1)
console.log(
  'Deepheart: 36 complete seeded competitive matches with replay and card conservation.',
)

const expandedConfig = {
  ...compatibilityConfig,
  contentVersion: expanded.contentVersion,
}
const expandedStart = createMatch(expandedConfig, expanded)
assert.equal(expandedStart.state.heroes.length, 12)
assert.deepEqual(
  [...expandedStart.state.heroes].sort(),
  DELVE_HEROES.map((hero) => hero.id).sort(),
)
assert.equal(expandedStart.state.monsterQueue.length, 10)
assert.equal(
  new Set([
    ...expandedStart.state.monsters.map((enemy) => enemy.id),
    ...expandedStart.state.monsterQueue,
  ]).size,
  13,
)
assert.ok(
  expandedStart.state.monsterQueue.every((id) =>
    DELVE_MONSTERS.some((enemy) => enemy.id === id && enemy.depth === 1),
  ),
)
assert.throws(() => createMatch(expandedConfig, rules), /Invalid match/)
assert.throws(() => createMatch(compatibilityConfig, expanded), /Invalid match/)
assert.equal(
  createMatch(compatibilityConfig, rules).state.expandedContent,
  undefined,
)
for (const count of [2, 3, 4]) {
  for (let seed = 1; seed <= 4; seed++) {
    const config: MatchConfig = {
      ...expandedConfig,
      id: 'expanded-' + count + '-' + seed,
      seed,
      seats: Array.from({ length: count }, (_, i): MatchSeat =>
        i === 0
          ? { id: 'p0', kind: 'human', userId: 1 }
          : { id: 'p' + i, kind: 'cpu' },
      ),
    }
    let record = createMatch(config, expanded)
    const draft = expanded
      .legalActions(record.state, 'p0')
      .find((command) => command.type === 'hero' && command.id === 'idris')!
    const first = applyHumanCommand(record, expanded, 1, {
      matchId: config.id,
      game: config.game,
      expectedRevision: 0,
      requestId: 'expanded-draft',
      command: draft,
    })
    assert.ok(first.ok)
    record = first.record
    while (!expanded.terminalResult(record.state)) {
      const actor = expanded.activeSeats(record.state)[0]!
      const legal = expanded.legalActions(record.state, actor)
      const next =
        actor === 'p0'
          ? applyHumanCommand(record, expanded, 1, {
              matchId: config.id,
              game: config.game,
              expectedRevision: record.revision,
              requestId: 'expanded-' + record.revision,
              command: expanded.cpuChoice(
                expanded.playerView(record.state, actor),
                legal,
              ),
            })
          : applyNextCpuCommand(record, expanded)
      assert.ok(next?.ok)
      record = next.record
      assert.ok(record.revision < 1500)
      for (const player of record.state.players)
        if (player.deck) engine.assertValid(player.deck)
    }
    assert.deepEqual(replayMatch(config, expanded, record.events), record)
  }
}
console.log(
  'Deepheart: 12 expanded competitive simulations and legacy compatibility verified.',
)

// A brand-new match starts on the v6 four-class catalog; v5 still resolves.
assert.equal(competitiveRulesFor(), DEEPHEART_V6_COMPETITIVE_RULES)
assert.equal(competitiveRulesFor(current), current)
assert.equal(competitiveRulesFor(compatibilityConfig), rules)
assert.equal(competitiveRulesFor(expandedConfig), expanded)
assert.throws(
  () => competitiveRulesFor({ ...expandedConfig, contentVersion: 'future' }),
  /Incompatible/,
)
assert.throws(
  () => competitiveRulesFor({ ...expandedConfig, rulesVersion: 'future' }),
  /Incompatible/,
)
assert.throws(
  () => competitiveRulesFor({ ...expandedConfig, game: 'other' }),
  /Incompatible/,
)
assert.deepEqual(
  replayMatch(mixed.config, competitiveRulesFor(mixed.config), mixed.events),
  mixed,
)

for (const family of DELVE_FAMILIES) {
  const review = buildDeepheartDeckReview({
    family: family.id,
    note: '  Revisit the third tier.  ',
  })!
  assert.ok(review.title.includes(family.tiers[0].name))
  assert.ok(review.description.includes('Project: deepheart'))
  assert.ok(review.description.includes(family.tiers[2].name))
  assert.ok(review.description.endsWith('Revisit the third tier.'))
}
assert.ok(buildDeepheartDeckReview({ family: null, note: 'Balance pass' }))
assert.equal(buildDeepheartDeckReview({ family: 'unknown', note: 'x' }), null)
assert.equal(buildDeepheartDeckReview({ family: 'strike', note: ' ' }), null)
assert.equal(
  buildDeepheartDeckReview({
    family: 'strike',
    note: 'x'.repeat(DECK_REVIEW_LIMIT + 1),
  }),
  null,
)

const currentConfig = {
  ...expandedConfig,
  contentVersion: current.contentVersion,
}
assert.equal(competitiveRulesFor(currentConfig), current)
const currentStart = createMatch(currentConfig, current)
assert.equal(Object.keys(currentStart.state.stock).length, 23)
assert.equal(
  currentStart.state.rooms.length + currentStart.state.roomQueue.length,
  14,
)
assert.equal(Object.keys(expandedStart.state.stock).length, 20)
assert.equal(
  expandedStart.state.rooms.length + expandedStart.state.roomQueue.length,
  8,
)
const marketSamples = new Set<string>()
const roomSamples = new Set<string>()
const currentWinners = new Set<string>()
for (let seed = 1; seed <= 18; seed++) {
  const count = 2 + (seed % 3)
  const config: MatchConfig = {
    ...currentConfig,
    id: 'current-' + seed,
    seed,
    seats: Array.from({ length: count }, (_, i): MatchSeat =>
      i === 0
        ? { id: 'p0', kind: 'human', userId: 1 }
        : { id: 'p' + i, kind: 'cpu' },
    ),
  }
  let record = createMatch(config, current)
  while (!current.terminalResult(record.state)) {
    const actor = current.activeSeats(record.state)[0]!
    const legal = current.legalActions(record.state, actor)
    record.state.market.forEach((id) => marketSamples.add(id))
    record.state.rooms.forEach((id) => roomSamples.add(id))
    const next =
      actor === 'p0'
        ? applyHumanCommand(record, current, 1, {
            matchId: config.id,
            game: config.game,
            expectedRevision: record.revision,
            requestId: 'current-' + record.revision,
            command: current.cpuChoice(
              current.playerView(record.state, actor),
              legal,
            ),
          })
        : applyNextCpuCommand(record, current)
    assert.ok(next?.ok)
    record = next.record
    assert.ok(record.revision < 1500)
    for (const player of record.state.players)
      if (player.deck) engine.assertValid(player.deck)
  }
  assert.deepEqual(replayMatch(config, current, record.events), record)
  current
    .terminalResult(record.state)!
    .winners.forEach((id) => currentWinners.add(id))
}
for (const family of ['spirit-call', 'chitin-armor', 'fire-pact'])
  assert.ok(marketSamples.has(family), family)
for (const entry of EXPANDED_DELVE_ROOMS.slice(8))
  assert.ok(roomSamples.has(entry.id), entry.id)
assert.ok(currentWinners.size > 1)
console.log(
  'Deepheart: 18 current catalog competitive simulations with market/room variety and legacy replay preserved.',
)

assert.equal(current.contentVersion, 'delve-competitive-5')
assert.equal(
  competitiveRulesFor({
    ...currentConfig,
    contentVersion: market.contentVersion,
  }),
  market,
)
assert.equal(CREW_DELVERS.length, 12)
for (const delver of CREW_DELVERS) {
  assert.equal(delver.starter.length, 5, delver.id)
  assert.equal(delver.starter.at(-1), delver.signature)
}
const crewStarters = new Set(CREW_DELVERS.map((d) => d.starter.join()))
assert.ok(crewStarters.size >= 10)
for (const seats of [2, 3, 4]) {
  const config: MatchConfig = {
    ...currentConfig,
    id: 'crew-' + seats,
    seed: 40 + seats,
    seats: Array.from({ length: seats }, (_, i): MatchSeat =>
      i === 0
        ? { id: 'p0', kind: 'human', userId: 1 }
        : { id: 'p' + i, kind: 'cpu' },
    ),
  }
  let record = createMatch(config, current)
  assert.equal(record.state.heroes.length, 12)
  const pickers: string[] = []
  while (record.state.draft) {
    const actor = current.activeSeats(record.state)[0]!
    pickers.push(actor)
    const legal = current.legalActions(record.state, actor)
    assert.ok(legal.every((entry) => entry.type === 'hero'))
    const next =
      actor === 'p0'
        ? applyHumanCommand(record, current, 1, {
            matchId: config.id,
            game: config.game,
            expectedRevision: record.revision,
            requestId: 'crew-' + record.revision,
            command: legal[0]!,
          })
        : applyNextCpuCommand(record, current)
    assert.ok(next?.ok)
    record = next.record
  }
  const ids = config.seats.map((seat) => seat.id)
  assert.deepEqual(pickers, [...ids, ...[...ids].reverse()])
  const drafted = record.state.players.flatMap((player) => player.crew ?? [])
  assert.equal(drafted.length, seats * 2)
  assert.equal(new Set(drafted).size, drafted.length)
  for (const player of record.state.players) {
    assert.equal(player.crew!.length, 2)
    assert.equal(player.hero, player.crew![0])
    assert.equal(deckSize(player.deck!), 10)
    const cards = Object.values(player.deck!.zones)
      .flat()
      .map((card) => card.family)
      .sort()
    const expected = player
      .crew!.flatMap((id) => CREW_DELVERS.find((d) => d.id === id)!.starter)
      .sort()
    assert.deepEqual(cards, expected)
    engine.assertValid(player.deck!)
  }
  const view = current.playerView(record.state, 'p0')
  assert.equal(view.players[0]!.crew.length, 2)
  assert.equal(record.state.round, 1)
  assert.deepEqual(replayMatch(config, current, record.events), record)
}
const cpuCrews = new Set<string>()
for (let seed = 60; seed < 66; seed++) {
  const config: MatchConfig = {
    ...currentConfig,
    id: 'crew-cpu-' + seed,
    seed,
    seats: [
      { id: 'p0', kind: 'human', userId: 1 },
      { id: 'p1', kind: 'cpu' },
    ],
  }
  let record = createMatch(config, current)
  while (record.state.draft) {
    const actor = current.activeSeats(record.state)[0]!
    const next =
      actor === 'p0'
        ? applyHumanCommand(record, current, 1, {
            matchId: config.id,
            game: config.game,
            expectedRevision: record.revision,
            requestId: 'crew-cpu-' + record.revision,
            command: current.cpuChoice(
              current.playerView(record.state, actor),
              current.legalActions(record.state, actor),
            ),
          })
        : applyNextCpuCommand(record, current)
    assert.ok(next?.ok)
    record = next.record
  }
  for (const player of record.state.players) {
    const roles = player.crew!.map(
      (id) => CREW_DELVERS.find((d) => d.id === id)!.role,
    )
    cpuCrews.add(player.crew!.join('+'))
    assert.notEqual(roles[0], roles[1])
  }
}
assert.ok(cpuCrews.size > 2)
const marketStart = createMatch(
  { ...currentConfig, contentVersion: market.contentVersion },
  market,
)
assert.equal(marketStart.state.crewDraft, undefined)
assert.equal(Object.keys(marketStart.state.stock).length, 23)
console.log(
  'Deepheart: crew-of-two snake draft, 10-card crew decks and delve-competitive-3 legacy verified.',
)

for (const format of FORMATS) {
  const sample = simulateV6(format, ['cpu', 'gear'], 1138)
  assert.deepEqual(sample, simulateV6(format, ['cpu', 'gear'], 1138))
  assert.deepEqual(sample.starterSizes, Array(2).fill(format === 'C' ? 10 : 12))
  assert.deepEqual(
    sample.starterCrewSizes,
    Array(2).fill(format === 'C' ? 2 : format === 'D' ? 3 : 4),
  )
  assert.ok(sample.moves > 0 && sample.turns > 0 && sample.winners.length > 0)
  assert.equal(
    Object.values(sample.deadReasons).reduce((sum, n) => sum + n, 0),
    sample.deadFights,
  )
  assert.equal(sample.actionCounts.end, sample.turns)
}
// Small paired baseline in CI. The CLI runs a larger comparison independently.
const v6Smoke = runV6Playtest('A', 2)
assert.equal(v6Smoke.diagnostics.pairings.length, 21)
assert.equal(
  v6Smoke.diagnostics.pairings.reduce((sum, pair) => sum + pair.matches, 0),
  v6Smoke.matches,
)
for (const pair of v6Smoke.diagnostics.pairings)
  assert.equal(
    pair.wins.reduce((sum, n) => sum + n, 0),
    pair.matches,
  )
assert.equal(
  Object.values(v6Smoke.diagnostics.deadReasons).reduce((sum, n) => sum + n, 0),
  v6Smoke.diagnostics.deadFights,
)
const competitive = v6Smoke.diagnostics.competitive
assert.equal(competitive.matches, 20)
assert.equal(competitive.styles.length, 5)
assert.equal(
  competitive.styles.reduce((sum, row) => sum + row.wins, 0),
  competitive.matches,
)
assert.ok(competitive.styles.every((row) => row.matches === 8))
assert.ok(
  competitive.styles.every((row) => !['buyer', 'random'].includes(row.style)),
)
assert.equal(v6Smoke.matches, 42)
assert.equal(v6Smoke.styles.length, 7)
assert.equal(
  v6Smoke.diagnostics.pairings.reduce((sum, pair) => sum + pair.turns, 0),
  v6Smoke.diagnostics.turns,
)
assert.equal(
  v6Smoke.diagnostics.pairings.reduce((sum, pair) => sum + pair.deadFights, 0),
  v6Smoke.diagnostics.deadFights,
)
console.log('V6 balance smoke:', JSON.stringify(v6Smoke))
