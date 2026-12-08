import assert from 'node:assert/strict'
import {
  applyHumanCommand,
  applyNextCpuCommand,
  createMatch,
  matchPlayerView,
  replayMatch,
  type MatchConfig,
  type MatchSeat,
} from '../multiplayer/match'
// Frozen regression for the retired expedition-2 prototype engine, which must
// keep replaying old matches exactly. Grand Tour has its own verifier.
import {
  EXPANDED_SPACE_COUCH_RULES as rules,
  expeditionCardFace,
} from '../gameOfCaptains/multiplayer/expeditionMatch'
import {
  SPACE_COUCH_EXPEDITION_CATALOG as catalog,
  EXPEDITION_CARD_FACES,
} from '../gameOfCaptains/multiplayer/expeditionCatalog'
import {
  ROUNDS,
  MAX_SEATS,
  MAX_MODULES,
} from '../gameOfCaptains/multiplayer/expeditionRules'

assert.equal(rules.game, 'game-of-captains')
assert.equal(rules.contentVersion, 'expedition-2')
for (const face of EXPEDITION_CARD_FACES) {
  assert.deepEqual(expeditionCardFace(face.id), {
    ...face,
    rules: expeditionCardFace(face.id)!.rules,
  })
  const copy = expeditionCardFace(face.id)!
  copy.name = 'modified'
  assert.notEqual(expeditionCardFace(face.id)!.name, 'modified')
}
assert.equal(expeditionCardFace('missing'), null)

const seen = new Set<string>()
const openings = new Set<string>()
const winners = new Set<string>()
const totals = {
  matches: 0,
  actions: 0,
  safe: 0,
  wagers: 0,
  modules: 0,
  recruits: 0,
  aliens: 0,
}
for (const count of [2, 3, 4]) {
  for (let seed = 1; seed <= 24; seed++) {
    const seats: MatchSeat[] = Array.from({ length: count }, (_, i) =>
      i === 0 || (seed % 2 === 0 && i === count - 1)
        ? { id: 'seat-' + i, kind: 'human', userId: i + 1 }
        : { id: 'seat-' + i, kind: 'cpu' },
    )
    const config: MatchConfig = {
      id: 'expedition-' + count + '-' + seed,
      game: rules.game,
      rulesVersion: rules.rulesVersion,
      contentVersion: rules.contentVersion,
      seed,
      seats,
    }
    let record = createMatch(config, rules)
    assert.deepEqual(record, createMatch(config, rules))
    openings.add(JSON.stringify(record.state.decks.planets.row))
    for (const seat of seats) {
      if (seat.kind !== 'human') continue
      const view = matchPlayerView(record, rules, seat.userId)!
      assert.ok(
        view.board.couches.every((couch) => couch.revealedAlien === null),
      )
      for (const key of ['rng', 'draw', 'seed', 'events', 'alien'])
        assert.ok(!JSON.stringify(view).includes('"' + key + '"'))
    }
    assert.equal(matchPlayerView(record, rules, 999), null)
    while (rules.terminalResult(record.state) === null) {
      const actor = rules.activeSeats(record.state)[0]!
      const seat = seats.find((entry) => entry.id === actor)!
      const before = record
      const legal = rules.legalActions(record.state, actor)
      assert.ok(legal.length)
      const view = rules.playerView(record.state, actor)
      // Human scripts exercise alternating choices and CPU uses the real host.
      let next
      if (seat.kind === 'cpu') {
        next = applyNextCpuCommand(record, rules)
      } else {
        const preferred = legal.filter((action) =>
          action.type === 'encounter'
            ? action.mode ===
              (seed % 3 === 0 ? 'wager' : seed % 3 === 1 ? 'safe' : 'normal')
            : action.type === (seed % 2 === 0 ? 'recruit' : 'module'),
        )
        const command = preferred.length
          ? preferred[(seed + record.revision) % preferred.length]!
          : rules.cpuChoice(view, legal)
        const request = {
          matchId: config.id,
          game: config.game,
          expectedRevision: record.revision,
          requestId: 'human-' + record.revision,
          command,
        }
        assert.equal(applyHumanCommand(record, rules, 999, request).ok, false)
        next = applyHumanCommand(record, rules, seat.userId, request)
        assert.ok(next.ok)
        const retry = applyHumanCommand(
          next.record,
          rules,
          seat.userId,
          request,
        )
        assert.ok(retry.ok && retry.duplicate)
        assert.equal(retry.record.revision, next.record.revision)
      }
      assert.ok(next?.ok)
      assert.equal(next.record.revision, before.revision + 1)
      const event = next.record.events.at(-1)!
      assert.ok(
        legal.some(
          (action) =>
            rules.commandKey(action) === rules.commandKey(event.command),
        ),
      )
      if ('card' in event.command) {
        assert.ok(expeditionCardFace(event.command.card), event.command.card)
        seen.add(event.command.card)
      }
      if (event.command.type === 'encounter') {
        if (event.command.mode === 'safe') totals.safe++
        if (event.command.mode === 'wager') totals.wagers++
      }
      if (event.command.type === 'module') totals.modules++
      if (event.command.type === 'recruit') totals.recruits++
      if (next.record.state.last?.revealed) {
        const id = next.record.state.last.revealed
        assert.ok(catalog.aliens.some((alien) => alien.id === id))
        totals.aliens++
      }
      for (const couch of next.record.state.couches) {
        assert.ok(couch.credits >= 0 && couch.prestige >= 0)
        assert.ok(
          couch.crew.length <= couch.capacity && couch.capacity <= MAX_SEATS,
        )
        assert.ok(couch.modules.length <= MAX_MODULES)
      }
      record = JSON.parse(JSON.stringify(next.record)) as typeof record
      assert.ok(record.revision <= count * (1 + ROUNDS * 2))
      totals.actions++
    }
    assert.equal(record.revision, count * (1 + ROUNDS * 2))
    assert.deepEqual(replayMatch(config, rules, record.events), record)
    const result = rules.terminalResult(record.state)!
    assert.ok(result.winners.length)
    result.winners.forEach((winner) => winners.add(winner))
    assert.equal(matchPlayerView(record, rules, 1)!.status, 'finished')
    assert.equal(applyNextCpuCommand(record, rules), null)
    totals.matches++
  }
}
assert.equal(totals.matches, 72)
assert.ok(openings.size > 12)
assert.ok(seen.size > 40)
assert.ok(winners.size > 1)
assert.ok(
  totals.safe > 0 &&
    totals.wagers > 0 &&
    totals.modules > 0 &&
    totals.recruits > 0 &&
    totals.aliens > 0,
)
console.log(
  'Space Couch authored mixed-seat matches:',
  totals,
  'unique cards played:',
  seen.size,
)
