import assert from 'node:assert/strict'
import { SF_NPC_DECK } from '../superfamous/deck'
import {
  sfAdvanceDraftRound,
  sfChooseDraftLastCall,
  sfChooseDraftNpc,
  sfDraftView,
  sfNewDraftMatch,
  sfResolveDraftRound,
  sfSealDraftBid,
  type SfDraftStats,
} from '../superfamous/draftMatch'

const stats: SfDraftStats = {
  strength: 1,
  agility: 0,
  guts: 1,
  mind: 0,
  occult: 0,
  rizz: 6,
}
const [p0, p1, p2, p3, villain, romance] = SF_NPC_DECK.map(
  (npc) => npc.signature,
)
const game = sfNewDraftMatch(81, [stats, stats, stats, stats], {
  players: [p0!, p1!, p2!, p3!],
  reserved: [villain!],
  romanticPairs: [{ player: p0!, npc: romance! }],
})
assert.equal(game.cast.deck.length, 43)
assert.ok(!game.cast.deck.includes(villain!))
game.cast.deck = [romance!, ...game.cast.deck.filter((npc) => npc !== romance)]
for (let seat = 0; seat < 4; seat += 1) {
  assert.equal(
    sfSealDraftBid(
      game,
      seat,
      seat < 2 ? [{ id: 'networking', tokens: 3, armor: 0 }] : [],
    ),
    null,
  )
}
assert.ok(sfResolveDraftRound(game))
const first = sfDraftView(game, 0).recruitment[0]!
const second = sfDraftView(game, 1).recruitment[0]!
assert.equal(first.cards.length, 3)
assert.equal(second.cards.length, 3)
assert.ok(
  first.cards.every(
    ({ npc }) => !second.cards.some((card) => card.npc === npc),
  ),
)
assert.ok(first.cards[0]!.roles.includes('love'))
assert.ok(second.cards.every(({ roles }) => !roles.includes('love')))
assert.equal(sfDraftView(game, null).recruitment.length, 0)
assert.equal(sfChooseDraftNpc(game, 1, first.rewardId, romance!, 'love'), false)
assert.equal(
  sfChooseDraftNpc(game, 0, first.rewardId, villain!, 'nemesis'),
  false,
)
assert.ok(sfChooseDraftNpc(game, 0, first.rewardId, romance!, 'love'))
assert.equal(sfChooseDraftNpc(game, 0, first.rewardId, romance!, 'love'), false)
const npc = second.cards[0]!.npc
assert.ok(sfChooseDraftNpc(game, 1, second.rewardId, npc, 'sidekick'))
assert.equal(game.cast.deck.length, 41)
assert.ok(sfAdvanceDraftRound(game))
assert.ok(sfSealDraftBid(game, 1, [], { sidekick: 7 }))
assert.ok(sfSealDraftBid(game, 1, [], { nemesis: 1 }))
const investment = { sidekick: 3 }
assert.equal(sfSealDraftBid(game, 1, [], investment), null)
investment.sidekick = 6
assert.deepEqual(sfDraftView(game, 0).investments, {})
assert.equal(sfDraftView(game, 1).investments.sidekick, 3)
assert.equal(sfDraftView(game, 0).cast[1]!.roles[0]!.level, 1)
for (const seat of [0, 2, 3]) assert.equal(sfSealDraftBid(game, seat, []), null)
assert.ok(sfResolveDraftRound(game))
assert.equal(sfDraftView(game, 0).cast[1]!.roles[0]!.level, 1)
game.seats[1]!.morality = -1
assert.ok(sfAdvanceDraftRound(game))
assert.equal(sfDraftView(game, 0).cast[1]!.roles[0]!.level, 2)
assert.equal(sfDraftView(game, 0).cast[1]!.roles[0]!.label, 'Henchman')
assert.ok(sfSealDraftBid(game, 1, [], { sidekick: 4 }))
assert.equal(sfSealDraftBid(game, 1, [], { sidekick: 3 }), null)
for (const seat of [0, 2, 3]) assert.equal(sfSealDraftBid(game, seat, []), null)
assert.ok(sfResolveDraftRound(game))
assert.ok(sfAdvanceDraftRound(game))
assert.equal(sfDraftView(game, 0).cast[1]!.roles[0]!.level, 3)
assert.equal(game.cast.roles[1]!.sidekick!.npc, npc)

const bar = sfNewDraftMatch(31, [stats, stats])
bar.lastCall.deck = [
  'last-call-unmasked',
  ...bar.lastCall.deck.filter((id) => id !== 'last-call-unmasked'),
]
assert.equal(
  sfSealDraftBid(bar, 0, [{ id: 'last-call', tokens: 3, armor: 0 }]),
  null,
)
assert.equal(sfSealDraftBid(bar, 1, []), null)
assert.ok(sfResolveDraftRound(bar))
assert.ok(sfChooseDraftLastCall(bar, 0, 'last-call-unmasked', true))
const offer = sfDraftView(bar, 0).recruitment[0]!
assert.equal(offer.cards.length, 1)
assert.ok(sfChooseDraftNpc(bar, 0, offer.rewardId, null, null))
assert.equal(bar.cast.deck.length, 48)
assert.ok(sfAdvanceDraftRound(bar))

console.log('Superfamous reserved recruitment and Rizz investment: OK')
