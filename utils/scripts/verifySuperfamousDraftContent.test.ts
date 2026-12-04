import assert from 'node:assert/strict'
import {
  sfAdvanceDraftRound,
  sfChooseDraftEncounter,
  sfClaimDraftGear,
  sfDraftView,
  sfNewDraftMatch,
  sfRedeemDraftGear,
  sfResolveDraftRound,
  sfSealDraftBid,
  type SfDraftMatch,
  type SfDraftStats,
} from '../superfamous/draftMatch'
import { SF_GADGET_DECK, SF_PATROL_DECK, SF_UNKNOWN_DECK } from '../superfamous/draftContent'

const stats: SfDraftStats = {
  strength: 1, agility: 0, guts: 1, mind: 1, occult: 0, rizz: 0,
}
assert.equal(SF_UNKNOWN_DECK.length, 12)
assert.equal(SF_PATROL_DECK.length, 24)
assert.equal(SF_GADGET_DECK.length, 12)
assert.equal(new Set(SF_GADGET_DECK.map((card) => card.id)).size, 12)
assert.ok(SF_PATROL_DECK.every((card) => card.art && card.choices.length === 2))

const make = () => sfNewDraftMatch(92, [stats, stats])
function top(game: SfDraftMatch, family: 'unknown' | 'patrol' | 'gear', id: string) {
  const pile = game.content.piles[family]
  assert.ok(pile.draw.includes(id))
  pile.draw = [id, ...pile.draw.filter((card) => card !== id)]
}
function draft(game: SfDraftMatch, first: 'unknown' | 'research', second: 'patrol' | 'training') {
  assert.equal(sfSealDraftBid(game, 0, [{ id: first, tokens: 3, armor: 0 }]), null)
  assert.equal(sfSealDraftBid(game, 1, [{ id: second, tokens: 3, armor: 0 }]), null)
  assert.ok(sfResolveDraftRound(game))
}

const game = make()
top(game, 'unknown', 'unknown-city-of-tomorrow')
top(game, 'gear', 'gadget-backup-suit')
draft(game, 'unknown', 'patrol')
const unknown = game.rewards.find((reward) => reward.kind === 'unknown')!
const patrol = game.rewards.find((reward) => reward.kind === 'patrol')!
assert.equal(sfDraftView(game, 0).offers.length, 1)
assert.equal(sfDraftView(game, 1).offers[0]!.family, 'patrol')
assert.equal(sfDraftView(game, null).offers.length, 0)
assert.ok(!('content' in sfDraftView(game, 0)))
assert.equal(sfChooseDraftEncounter(game, 1, unknown.id, 0), false)
assert.equal(sfChooseDraftEncounter(game, 0, unknown.id, 5), false)
assert.ok(sfChooseDraftEncounter(game, 0, unknown.id, 0))
assert.equal(sfChooseDraftEncounter(game, 0, unknown.id, 1), false)
const gear = game.rewards.find((reward) => reward.kind === 'gear')!
assert.equal(sfClaimDraftGear(game, 1, gear.id), false)
assert.ok(sfClaimDraftGear(game, 0, gear.id))
assert.equal(sfClaimDraftGear(game, 0, gear.id), false)
assert.deepEqual(sfDraftView(game, 0).gear, ['gadget-backup-suit'])
assert.deepEqual(sfDraftView(game, 1).gear, [])
assert.equal(sfRedeemDraftGear(game, 0, 'gadget-backup-suit'), false)
assert.ok(sfChooseDraftEncounter(game, 1, patrol.id, 1))
assert.equal(game.seats[1]!.morality, -1)
assert.equal(game.seats[1]!.alignment, 'neutral')
assert.ok(sfAdvanceDraftRound(game))
assert.equal(game.seats[1]!.alignment, 'villain')
const armor = game.seats[0]!.armor
assert.ok(sfRedeemDraftGear(game, 0, 'gadget-backup-suit'))
assert.equal(game.seats[0]!.armor, armor + 2)
assert.equal(sfRedeemDraftGear(game, 0, 'gadget-backup-suit'), false)
assert.equal(game.content.piles.gear.discard.filter((id) => id === 'gadget-backup-suit').length, 1)

const debt = make()
top(debt, 'unknown', 'unknown-debt')
debt.seats[0]!.credits = 0
draft(debt, 'unknown', 'training')
const debtReward = debt.rewards[0]!
const before = JSON.stringify(debt)
assert.equal(sfChooseDraftEncounter(debt, 0, debtReward.id, 0), false)
assert.equal(JSON.stringify(debt), before)
assert.ok(sfChooseDraftEncounter(debt, 0, debtReward.id, 1))

const signal = make()
top(signal, 'unknown', 'unknown-signal')
draft(signal, 'unknown', 'training')
assert.ok(sfChooseDraftEncounter(signal, 0, signal.rewards[0]!.id, 0))
assert.equal(signal.rewards[0]!.kind, 'signature')
assert.equal(signal.rewards[0]!.fallback, 'armor')

const market = make()
top(market, 'unknown', 'unknown-memory-market')
draft(market, 'unknown', 'training')
assert.ok(sfChooseDraftEncounter(market, 0, market.rewards[0]!.id, 0))
assert.equal(market.seats[0]!.stats.mind, 1)
assert.equal(market.upgrades[0]!.mind, 1)
assert.equal(sfAdvanceDraftRound(market), false)

console.log('Superfamous executable content decks: OK')
