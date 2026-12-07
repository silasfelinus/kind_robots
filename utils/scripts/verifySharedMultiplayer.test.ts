import './verifyExpeditionArtCandidates.test'
import './verifyExpeditionExpansion.test'
import assert from 'node:assert/strict'
import {
  applyHumanCommand,
  applyNextCpuCommand,
  createMatch,
  matchPlayerView,
  replayMatch,
  type MatchConfig,
  type MatchRules,
  type MatchTransition,
} from '../multiplayer/match'

import {
  newLocalExpedition,
  restoreLocalExpedition,
  serializeLocalExpedition,
} from '../gameOfCaptains/multiplayer/localExpedition'
import { SPACE_COUCH_RULES } from '../gameOfCaptains/multiplayer/expeditionMatch'
import { expeditionAchievements } from '../gameOfCaptains/multiplayer/expeditionAchievements'
import {
  EXPEDITION_REVIEW_DECK,
  EXPEDITION_REVIEW_LIMIT,
  buildExpeditionReview,
} from '../gameOfCaptains/multiplayer/expeditionReview'

interface State {
  order: string[]
  turn: number
  hands: Record<string, number>
  scores: Record<string, number>
  secretSeed: number
}

type Command = { pick: number }
type View = { hand: number; scores: Record<string, number> }

const rules: MatchRules<State, Command, View, string> = {
  game: 'fake',
  rulesVersion: '1',
  contentVersion: '1',
  create(config) {
    const order = config.seats.map((seat) => seat.id)
    return {
      order,
      turn: 0,
      hands: Object.fromEntries(
        order.map((id, i) => [id, ((config.seed + i * 7) % 19) + 1]),
      ),
      scores: Object.fromEntries(order.map((id) => [id, 0])),
      secretSeed: config.seed,
    }
  },
  activeSeats(state) {
    return [state.order[state.turn % state.order.length]!]
  },
  legalActions(state, seat) {
    return [{ pick: state.hands[seat]! }]
  },
  commandKey(command) {
    if (typeof command !== 'object' || command === null) return null
    const value = command as Record<string, unknown>
    return Object.keys(value).length === 1 && Number.isInteger(value.pick)
      ? String(value.pick)
      : null
  },
  apply(state, seat, command) {
    state.scores[seat] = (state.scores[seat] ?? 0) + command.pick
    state.turn++
    return state
  },
  playerView(state, seat) {
    return { hand: state.hands[seat]!, scores: { ...state.scores } }
  },
  terminalResult(state) {
    return state.turn >= state.order.length * 2 ? 'complete' : null
  },
  cpuChoice(view, legal) {
    assert.deepEqual(Object.keys(view).sort(), ['hand', 'scores'])
    assert.deepEqual(legal, [{ pick: view.hand }])
    return legal[0]!
  },
}

const config: MatchConfig = {
  id: 'match-1',
  game: 'fake',
  seed: 42,
  rulesVersion: '1',
  contentVersion: '1',
  seats: [
    { id: 'a', kind: 'human', userId: 1 },
    { id: 'b', kind: 'cpu' },
    { id: 'c', kind: 'human', userId: 2 },
    { id: 'd', kind: 'cpu' },
  ],
}

function accepted(result: MatchTransition<State, Command> | null) {
  assert.ok(result?.ok)
  return result.record
}

const start = createMatch(config, rules)
assert.deepEqual(start, createMatch(config, rules))
assert.notDeepEqual(
  start.state,
  createMatch({ ...config, seed: 43 }, rules).state,
)
assert.throws(() =>
  createMatch({ ...config, seats: [config.seats[0]!] }, rules),
)
assert.throws(() =>
  createMatch(
    { ...config, seats: [config.seats[0]!, config.seats[0]!] },
    rules,
  ),
)
assert.throws(() => createMatch({ ...config, rulesVersion: '2' }, rules))

const a = matchPlayerView(start, rules, 1)!
const c = matchPlayerView(start, rules, 2)!
assert.equal(a.status, 'your-turn')
assert.equal(c.status, 'waiting')
assert.deepEqual(c.legalActions, [])
assert.notEqual(a.board.hand, c.board.hand)
assert.equal(matchPlayerView(start, rules, 99), null)
for (const view of [a, c]) {
  for (const forbidden of ['seed', 'secretSeed', 'events', 'userId', 'hands'])
    assert.ok(!JSON.stringify(view).includes(forbidden))
}
a.board.scores.a = 999
assert.equal(start.state.scores.a, 0)

const request = {
  matchId: config.id,
  game: config.game,
  expectedRevision: 0,
  requestId: 'first',
  command: { pick: start.state.hands.a },
}
assert.deepEqual(applyHumanCommand(start, rules, 99, request), {
  ok: false,
  error: 'not-a-player',
})
assert.deepEqual(applyHumanCommand(start, rules, 2, request), {
  ok: false,
  error: 'out-of-turn',
})
assert.deepEqual(
  applyHumanCommand(start, rules, 1, { ...request, matchId: 'other' }),
  { ok: false, error: 'wrong-match' },
)
assert.deepEqual(
  applyHumanCommand(start, rules, 1, { ...request, game: 'other' }),
  { ok: false, error: 'wrong-game' },
)
assert.deepEqual(
  applyHumanCommand(start, rules, 1, { ...request, command: { pick: -1 } }),
  { ok: false, error: 'illegal-action' },
)
assert.deepEqual(
  applyHumanCommand(start, rules, 1, {
    ...request,
    command: { pick: 1, seat: 'b' },
  }),
  { ok: false, error: 'invalid-command' },
)

let record = accepted(applyHumanCommand(start, rules, 1, request))
assert.equal(start.revision, 0)
assert.equal(start.state.scores.a, 0)
assert.equal(record.revision, 1)
const duplicate = applyHumanCommand(record, rules, 1, request)
assert.ok(duplicate.ok && duplicate.duplicate)
assert.equal(duplicate.record.revision, 1)
assert.deepEqual(
  applyHumanCommand(record, rules, 1, {
    ...request,
    command: { pick: -1 },
  }),
  { ok: false, error: 'request-conflict' },
)
assert.deepEqual(
  applyHumanCommand(record, rules, 1, { ...request, requestId: 'new' }),
  { ok: false, error: 'stale-revision' },
)
record = accepted(applyNextCpuCommand(record, rules))
assert.equal(record.revision, 2)
assert.equal(matchPlayerView(record, rules, 2)!.status, 'your-turn')
assert.equal(applyNextCpuCommand(record, rules), null)

// Persist/reload between actions, with human players never online together.
while (rules.terminalResult(record.state) === null) {
  record = JSON.parse(JSON.stringify(record)) as typeof record
  const cpu = applyNextCpuCommand(record, rules)
  if (cpu) {
    record = accepted(cpu)
    continue
  }
  const id = rules.activeSeats(record.state)[0]!
  const user = id === 'a' ? 1 : 2
  const view = matchPlayerView(record, rules, user)!
  record = accepted(
    applyHumanCommand(record, rules, user, {
      matchId: config.id,
      game: config.game,
      expectedRevision: view.revision,
      requestId: `human-${view.revision}`,
      command: view.legalActions[0],
    }),
  )
}
assert.equal(record.revision, 8)
assert.deepEqual(replayMatch(config, rules, record.events), record)
assert.equal(matchPlayerView(record, rules, 1)!.status, 'finished')
assert.equal(applyNextCpuCommand(record, rules), null)
assert.throws(() => replayMatch(config, rules, record.events.slice(1)))
assert.deepEqual(
  applyHumanCommand(record, rules, 1, {
    ...request,
    expectedRevision: record.revision,
    requestId: 'late',
  }),
  { ok: false, error: 'finished' },
)

const two = createMatch({ ...config, seats: config.seats.slice(0, 2) }, rules)
assert.equal(two.config.seats.length, 2)
console.log(
  'Shared multiplayer: deterministic mixed-seat replay and privacy passed.',
)

for (const mode of ['cpu', 'hotseat'] as const) {
  for (const count of [2, 3, 4]) {
    let match = newLocalExpedition('local-test', 123, mode, count)
    const awards: string[] = []
    while (!SPACE_COUCH_RULES.terminalResult(match.state)) {
      assert.ok(match.revision < 52)
      const actor = SPACE_COUCH_RULES.activeSeats(match.state)[0]!
      const seat = match.config.seats.find((entry) => entry.id === actor)!
      const next =
        seat.kind === 'cpu'
          ? applyNextCpuCommand(match, SPACE_COUCH_RULES)
          : applyHumanCommand(match, SPACE_COUCH_RULES, seat.userId, {
              matchId: match.config.id,
              game: match.config.game,
              expectedRevision: match.revision,
              requestId: 'local-' + match.revision,
              command: SPACE_COUCH_RULES.legalActions(match.state, actor)[0]!,
            })
      assert.ok(next?.ok)
      awards.push(...expeditionAchievements(match, next.record))
      match = next.record
      assert.deepEqual(
        restoreLocalExpedition(serializeLocalExpedition(match)),
        match,
      )
    }
    assert.equal(match.revision, 13 * count)
    assert.deepEqual(expeditionAchievements(match, match), [])
    assert.equal(
      awards.filter((code) => code === 'game-of-captains-expedition-finish')
        .length,
      mode === 'cpu' ? 1 : 0,
    )
    if (mode === 'hotseat') assert.deepEqual(awards, [])
    else {
      const result = SPACE_COUCH_RULES.terminalResult(match.state)!
      assert.equal(
        awards.includes('game-of-captains-expedition-win'),
        result.winners.includes('couch-1'),
      )
    }
    assert.equal(
      match.config.seats.filter((seat) => seat.kind === 'human').length,
      mode === 'cpu' ? 1 : count,
    )
  }
}
assert.throws(() => restoreLocalExpedition('{}'))

assert.equal(
  new Set(EXPEDITION_REVIEW_DECK.map((card) => card.id)).size,
  EXPEDITION_REVIEW_DECK.length,
)
assert.equal(new Set(EXPEDITION_REVIEW_DECK.map((card) => card.deck)).size, 8)
for (const card of EXPEDITION_REVIEW_DECK) {
  for (const kind of ['card', 'art']) {
    const review = buildExpeditionReview({
      kind,
      cardId: card.id,
      note: 'Review this.',
    })
    assert.ok(review?.description.includes(card.id))
    assert.ok(review?.description.includes(card.rules))
  }
}
assert.ok(
  buildExpeditionReview({
    kind: 'general',
    cardId: null,
    note: 'General feedback.',
  }),
)
assert.equal(
  buildExpeditionReview({ kind: 'card', cardId: 'unknown', note: 'Review.' }),
  null,
)
assert.equal(
  buildExpeditionReview({
    kind: 'art',
    cardId: EXPEDITION_REVIEW_DECK[0]!.id,
    note: ' ',
  }),
  null,
)
assert.equal(
  buildExpeditionReview({
    kind: 'general',
    cardId: null,
    note: 'a'.repeat(EXPEDITION_REVIEW_LIMIT + 1),
  }),
  null,
)
