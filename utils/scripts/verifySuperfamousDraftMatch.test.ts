import assert from 'node:assert/strict'
import {
  sfAdvanceDraftRound,
  sfChooseDraftLastCall,
  sfChooseDraftTraining,
  sfDraftRoleLevel,
  sfDraftView,
  sfNewDraftMatch,
  sfResolveDraftRound,
  sfSealDraftBid,
  sfSettleDraftReward,
  type SfDraftMatch,
  type SfDraftStats,
} from '../superfamous/draftMatch'
import { sfLastCallCard } from '../superfamous/lastCall'

const stats: SfDraftStats = {
  strength: 1,
  agility: 0,
  guts: 2,
  mind: 0,
  occult: 0,
  rizz: 0,
}
const entry = (
  id: 'last-call' | 'training' | 'research',
  tokens = 1,
  armor = 0,
) => ({
  id,
  tokens,
  armor,
})
const match = sfNewDraftMatch(42, [stats, stats, stats, stats])
match.lastCall.deck = [
  'last-call-pool-table',
  'last-call-tab',
  ...match.lastCall.deck.filter(
    (id) => id !== 'last-call-pool-table' && id !== 'last-call-tab',
  ),
]
match.threats['last-call'].count = 2
assert.ok(sfSealDraftBid(match, 0, [entry('training', 4)]))
assert.ok(sfSealDraftBid(match, 0, [entry('training', 1, 4)]))
assert.ok(sfSealDraftBid(match, 0, [entry('training'), entry('training')]))
const bid = [entry('last-call', 2, 1), entry('training')]
assert.equal(sfSealDraftBid(match, 0, bid), null)
bid[0]!.tokens = 99
assert.equal(sfDraftView(match, 1).bids[0], null)
assert.deepEqual(sfDraftView(match, 0).bids[0], [
  entry('training'),
  entry('last-call', 2, 1),
])
assert.equal(sfDraftView(match, null).sealed[0], true)
assert.ok(!('rng' in sfDraftView(match, 0)))
assert.equal(sfResolveDraftRound(match), false)
assert.ok(sfSealDraftBid(match, 0, []))
assert.equal(sfSealDraftBid(match, 1, [entry('last-call')]), null)
assert.equal(sfSealDraftBid(match, 2, [entry('training')]), null)
assert.equal(sfSealDraftBid(match, 3, []), null)
const resumed = JSON.parse(JSON.stringify(match)) as SfDraftMatch
assert.ok(sfResolveDraftRound(match))
assert.ok(sfResolveDraftRound(resumed))
assert.deepEqual(match, resumed)
assert.equal(match.threats['last-call'].count, 0)
assert.equal(match.seats[0]!.renown, 1)
assert.equal(match.seats[1]!.renown, 0)
assert.equal(match.seats[0]!.armor, 5)
assert.equal(match.seats[1]!.armor, 5)
assert.ok(match.showings.every((showing) => showing.die === null))
assert.equal(match.training[0], 1)
assert.equal(match.training[2], 1)
assert.equal(match.seats[0]!.stats.guts, 2)
assert.equal(sfAdvanceDraftRound(match), false)
assert.equal(
  sfChooseDraftLastCall(match, 1, 'last-call-pool-table', true),
  false,
)
assert.ok(sfChooseDraftLastCall(match, 0, 'last-call-pool-table', false))
assert.ok(sfChooseDraftTraining(match, 0, 'guts'))
assert.ok(sfChooseDraftTraining(match, 2, 'mind'))
assert.equal(match.seats[0]!.stats.guts, 2)
assert.ok(sfAdvanceDraftRound(match))
assert.equal(match.seats[0]!.stats.guts, 3)
assert.equal(match.seats[0]!.form, 2)
assert.equal(match.seats[2]!.stats.mind, 1)
assert.deepEqual(match.bids, [null, null, null, null])
assert.equal(sfDraftRoleLevel(2), 1)
assert.equal(sfDraftRoleLevel(3), 2)
assert.equal(sfDraftRoleLevel(6), 3)

for (const count of [2, 3, 4]) {
  const game = sfNewDraftMatch(
    77,
    Array.from({ length: count }, () => stats),
  )
  game.threats.training = { count: 5, warned: false, destroyed: true }
  assert.ok(sfSealDraftBid(game, 0, [entry('training')]))
  game.seats[0]!.accessOverride = true
  assert.equal(sfSealDraftBid(game, 0, [entry('training')]), null)
  for (let i = 1; i < count; i += 1)
    assert.equal(sfSealDraftBid(game, i, [entry('research', 1, 1)]), null)
  assert.ok(sfResolveDraftRound(game))
  assert.equal(game.training[0], 1)
  assert.equal(game.seats[0]!.renown, 0)
  assert.equal(game.threats.training.count, 2)
  assert.equal(game.threats.training.destroyed, false)
  assert.ok(sfChooseDraftTraining(game, 0, 'strength'))
  for (const reward of [...game.rewards]) {
    assert.equal(
      sfSettleDraftReward(game, reward.id, (_grant, seat) => {
        seat.credits += 500
        return false
      }),
      false,
    )
    assert.ok(game.seats[reward.seat]!.credits < 500)
    assert.ok(sfSettleDraftReward(game, reward.id, () => true))
    assert.equal(
      sfSettleDraftReward(game, reward.id, () => true),
      false,
    )
  }
  assert.ok(sfAdvanceDraftRound(game))
}

const allRounds = (seed: number) => {
  const game = sfNewDraftMatch(seed, [stats, stats])
  while (game.phase !== 'done') {
    assert.equal(sfSealDraftBid(game, 0, [entry('last-call')]), null)
    assert.equal(sfSealDraftBid(game, 1, [entry('training')]), null)
    assert.ok(sfResolveDraftRound(game))
    for (const visit of [...game.lastCall.pending]) {
      const card = sfLastCallCard(visit.card)
      assert.ok(
        sfChooseDraftLastCall(game, visit.seat, card.id, !card.optional),
      )
    }
    for (const reward of [...game.rewards])
      assert.ok(sfSettleDraftReward(game, reward.id, () => true))
    if (game.training[1]) {
      const stat = game.seats[1]!.stats.guts < 6 ? 'guts' : 'strength'
      assert.ok(sfChooseDraftTraining(game, 1, stat))
    }
    assert.ok(sfAdvanceDraftRound(game))
  }
  assert.equal(game.round, 8)
  assert.equal(game.lastCall.deck.length + game.lastCall.discard.length, 48)
  return game
}
for (let seed = 1; seed <= 20; seed += 1)
  assert.deepEqual(allRounds(seed), allRounds(seed))
console.log('Superfamous sealed fixed-location round lifecycle: OK')
