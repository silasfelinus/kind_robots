import assert from 'node:assert/strict'
import {
  SF_EXPERIMENT_VARIANTS,
  SF_BOT_STYLES,
  sfRunExperiment,
  sfExperimentSummary,
} from '../superfamous/simulation'
import {
  sfAdvanceDraftRound,
  sfChooseDraftEncounter,
  sfChooseDraftLastCall,
  sfChooseDraftTraining,
  sfClaimDraftGear,
  sfDraftView,
  sfNewDraftMatch,
  sfRedeemDraftGear,
  sfDraftGadgetOptions,
  sfUseDraftGadget,
  sfPassDraftGadgets,
  sfResolveDraftRound,
  sfSealDraftBid,
  type SfDraftMatch,
  type SfDraftStats,
} from '../superfamous/draftMatch'
import {
  SF_EXPANDED_PATROL_DECK,
  SF_EXPANDED_UNKNOWN_DECK,
  SF_GADGET_DECK,
  SF_PATROL_DECK,
  sfEncounterCard,
  sfNewContentState,
  SF_UNKNOWN_DECK,
} from '../superfamous/draftContent'
import type { SfActivityId } from '../superfamous/locations'

const stats: SfDraftStats = {
  strength: 1,
  agility: 0,
  guts: 1,
  mind: 1,
  occult: 0,
  rizz: 0,
}
assert.equal(SF_UNKNOWN_DECK.length, 12)
assert.equal(SF_PATROL_DECK.length, 24)
assert.equal(SF_GADGET_DECK.length, 12)
assert.equal(new Set(SF_GADGET_DECK.map((card) => card.id)).size, 12)
assert.ok(SF_PATROL_DECK.every((card) => card.art && card.choices.length === 2))

assert.equal(SF_EXPANDED_PATROL_DECK.length, 48)
assert.equal(SF_EXPANDED_UNKNOWN_DECK.length, 24)
const expanded = [...SF_EXPANDED_PATROL_DECK, ...SF_EXPANDED_UNKNOWN_DECK]
assert.equal(new Set(expanded.map((card) => card.id)).size, 72)
for (const [family, deck] of [
  ['patrol', SF_EXPANDED_PATROL_DECK],
  ['unknown', SF_EXPANDED_UNKNOWN_DECK],
] as const) {
  for (const card of deck) {
    const latest = sfEncounterCard(family, card.id, 7)!
    assert.equal(latest.id, card.id)
    assert.equal(latest.choices[0].effect.morality, 1, card.id)
    assert.equal(latest.choices[1].effect.morality, -1, card.id)
    for (const [index, choice] of latest.choices.entries()) {
      const { morality: _current, ...currentResources } = choice.effect
      const { morality: _old, ...oldResources } = card.choices[index]!.effect
      assert.deepEqual(currentResources, oldResources, card.id)
    }
    assert.equal(sfEncounterCard(family, card.id, 6), card)
  }
}
const legacy = sfNewContentState(2, () => 0.5, 1)
const current = sfNewContentState(2, () => 0.5, 2)
assert.equal(legacy.piles.patrol.draw.length, 24)
assert.equal(legacy.piles.unknown.draw.length, 12)
assert.equal(current.piles.patrol.draw.length, 48)
assert.equal(current.piles.unknown.draw.length, 24)
for (const [family, deck] of [
  ['patrol', SF_EXPANDED_PATROL_DECK],
  ['unknown', SF_EXPANDED_UNKNOWN_DECK],
] as const) {
  for (const card of deck) {
    assert.equal(sfEncounterCard(family, card.id), card)
    assert.ok(current.piles[family].draw.includes(card.id))
    assert.equal(card.choices.length, 2)
  }
}
for (const card of expanded.filter(
  (card) => ![...SF_PATROL_DECK, ...SF_UNKNOWN_DECK].includes(card),
)) {
  assert.ok(card.art, card.id)
  assert.equal(card.choices[0].effect.morality, 1)
  assert.equal(card.choices[1].effect.morality, -1)
}

const make = () => sfNewDraftMatch(92, [stats, stats])
function top(
  game: SfDraftMatch,
  family: 'unknown' | 'patrol' | 'gear',
  id: string,
) {
  const pile = game.content.piles[family]
  assert.ok(pile.draw.includes(id))
  pile.draw = [id, ...pile.draw.filter((card) => card !== id)]
}
function draft(
  game: SfDraftMatch,
  first: 'unknown' | 'research',
  second: 'patrol' | 'training',
) {
  assert.equal(
    sfSealDraftBid(game, 0, [{ id: first, tokens: 3, armor: 0 }]),
    null,
  )
  assert.equal(
    sfSealDraftBid(game, 1, [{ id: second, tokens: 3, armor: 0 }]),
    null,
  )
  assert.ok(sfResolveDraftRound(game))
}

for (const option of [0, 1] as const) {
  const latest = sfNewDraftMatch(92, [stats, stats], {}, {}, 7)
  top(latest, 'unknown', 'unknown-reflection')
  draft(latest, 'unknown', 'training')
  assert.equal(sfDraftView(latest, 0).edition, 7)
  const reward = latest.rewards.find((entry) => entry.kind === 'unknown')!
  assert.ok(sfChooseDraftEncounter(latest, 0, reward.id, option))
  assert.equal(latest.seats[0]!.morality, option === 0 ? 1 : -1)
  assert.equal(sfChooseDraftEncounter(latest, 0, reward.id, option), false)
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
assert.equal(
  game.content.piles.gear.discard.filter((id) => id === 'gadget-backup-suit')
    .length,
  1,
)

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

const preview = make()
top(preview, 'unknown', 'unknown-orbit')
preview.lastCall.deck = [
  'last-call-door',
  ...preview.lastCall.deck.filter((id) => id !== 'last-call-door'),
]
assert.equal(
  sfSealDraftBid(preview, 0, [{ id: 'last-call', tokens: 3, armor: 0 }]),
  null,
)
assert.equal(
  sfSealDraftBid(preview, 1, [{ id: 'training', tokens: 3, armor: 0 }]),
  null,
)
assert.ok(sfResolveDraftRound(preview))
assert.ok(sfChooseDraftLastCall(preview, 0, 'last-call-door', true))
assert.equal(sfDraftView(preview, 0).previews.unknown, 'unknown-orbit')
assert.deepEqual(sfDraftView(preview, 1).previews, {})
assert.ok(sfChooseDraftTraining(preview, 1, 'guts'))
assert.ok(sfAdvanceDraftRound(preview))
assert.equal(sfDraftView(preview, 0).previews.unknown, 'unknown-orbit')
draft(preview, 'unknown', 'patrol')
assert.deepEqual(sfDraftView(preview, 0).previews, {})
assert.equal(sfDraftView(preview, 0).offers[0]!.card, 'unknown-orbit')

const table = sfNewDraftMatch(101, [stats, stats, stats, stats])
for (let seat = 0; seat < 4; seat += 1)
  assert.equal(
    sfSealDraftBid(
      table,
      seat,
      seat < 2 ? [{ id: 'patrol', tokens: 3, armor: 0 }] : [],
    ),
    null,
  )
assert.ok(sfResolveDraftRound(table))
assert.equal(table.rewards.length, 2)
assert.equal(
  new Set(Object.values(table.content.offers).map((offer) => offer.card)).size,
  2,
)
for (const reward of [...table.rewards])
  assert.ok(sfChooseDraftEncounter(table, reward.seat, reward.id, 0))
assert.equal(
  table.content.piles.patrol.draw.length +
    table.content.piles.patrol.discard.length,
  24,
)
assert.ok(sfAdvanceDraftRound(table))

console.log('Superfamous executable content decks: OK')

// Every printed gadget can be used or redeemed, never both from one copy.
// Seeded fixture outcomes isolate the trigger from unrelated dice rolls.
for (const card of SF_GADGET_DECK) {
  const game = make()
  const discard = game.content.piles.gear.discard
  game.content.piles.gear.draw = game.content.piles.gear.draw.filter(
    (id) => id !== card.id,
  )
  game.content.inventory[0]!.push(card.id)
  assert.equal(sfUseDraftGadget(game, 1, card.id), false)
  assert.deepEqual(sfDraftGadgetOptions(game, null), [])
  assert.deepEqual(sfDraftGadgetOptions(game, 1), [])
  if (card.effect.trigger === 'patrol-preview') {
    const topCard = game.content.piles.patrol.draw[0]
    assert.ok(sfUseDraftGadget(game, 0, card.id))
    assert.equal(sfDraftView(game, 0).previews.patrol, topCard)
    assert.deepEqual(sfDraftView(game, 1).previews, {})
    assert.equal(game.content.piles.patrol.draw[0], topCard)
  } else {
    assert.equal(sfUseDraftGadget(game, 0, card.id), false)
    game.phase = 'reward'
    assert.equal(sfUseDraftGadget(game, 0, card.id), false)
    const trigger = card.effect.trigger
    const lane: SfActivityId =
      trigger === 'villain-clear'
        ? 'villain'
        : trigger === 'networking-win'
          ? 'networking'
          : trigger === 'research-win'
            ? 'research'
            : 'patrol'
    const lost = ['contest-loss', 'armor-loss', 'patrol-loss'].includes(trigger)
    game.showings = [
      {
        id: lane,
        seat: 0,
        tokens: 1,
        armor: 2,
        stat: 1,
        die: 1,
        total: 7,
        ...(trigger === 'signature-win'
          ? { signature: 'modular-suit' as const }
          : {}),
      },
    ]
    game.outcomes = [
      {
        id: lane,
        capacity: 1,
        visited: true,
        contested: true,
        winners: [lost ? 1 : 0],
        tied: [],
        grants: lost
          ? []
          : [
              {
                seat: 0,
                ordinary: true,
                renown: 0,
                cleared: 1,
                armor: 0,
                draw: null,
              },
            ],
        threat: { count: 0, warned: false, destroyed: false },
      },
    ]
    const passed = JSON.parse(JSON.stringify(game)) as SfDraftMatch
    assert.ok(sfPassDraftGadgets(passed, 0))
    assert.equal(sfUseDraftGadget(passed, 0, card.id), false)
    assert.deepEqual(passed.content.inventory[0], [card.id])
    assert.ok(sfAdvanceDraftRound(passed))
    assert.equal(passed.content.gearPassed[0], false)
    const prior = game.seats[0]![card.effect.resource]
    assert.equal(sfDraftGadgetOptions(game, 0)[0]?.id, card.id)
    assert.ok(sfUseDraftGadget(game, 0, card.id), card.id)
    assert.equal(
      game.seats[0]![card.effect.resource],
      prior + card.effect.amount,
    )
    game.phase = 'bid'
  }
  assert.equal(sfUseDraftGadget(game, 0, card.id), false)
  assert.equal(sfRedeemDraftGear(game, 0, card.id), false)
  assert.equal(discard.filter((id) => id === card.id).length, 1)
  assert.equal(game.content.piles.gear.draw.length + discard.length, 12)
}
console.log('Superfamous gadget activation and exclusive redemption: OK')

for (const variant of SF_EXPERIMENT_VARIANTS) {
  const sample = sfRunExperiment(2, 4, variant.rules, 101)
  assert.deepEqual(sample, sfRunExperiment(2, 4, variant.rules, 101))
  assert.equal(
    Object.values(sample.wins).reduce((sum, n) => sum + n, 0),
    2,
  )
  assert.equal(
    Object.values(sample.appearances).reduce((sum, n) => sum + n, 0),
    8,
  )
  assert.equal(
    Object.values(sample.alignment).reduce((sum, n) => sum + n, 0),
    2,
  )
  assert.ok(sample.contestedClaims <= sample.claims)
  const summary = sfExperimentSummary(sample)
  assert.equal(summary.sampleMeetsTarget, false)
  assert.ok(summary.passMarks)
  assert.equal(summary.style.length, 5)
  assert.ok(summary.empty >= 0 && summary.empty <= 1)
  assert.ok(sample.emptyRounds <= 64)
  assert.ok(
    SF_BOT_STYLES.every(
      (style) =>
        sample.formThree[style] <= sample.formTwo[style] &&
        sample.formTwo[style] <= sample.appearances[style],
    ),
  )
}
for (const seats of [2, 3] as const)
  assert.equal(sfRunExperiment(2, seats).games, 2)
for (const policy of ['easy', 'normal', 'hard'] as const) {
  for (const seats of [2, 3, 4] as const) {
    const sample = sfRunExperiment(
      2,
      seats,
      { earnedGrowth: true, trainingFame: true },
      101,
      8,
      policy,
    )
    assert.equal(sample.policy, policy)
    assert.deepEqual(
      sample,
      sfRunExperiment(
        2,
        seats,
        { earnedGrowth: true, trainingFame: true },
        101,
        8,
        policy,
      ),
    )
    assert.ok(sample.trainingChoices > 0)
    assert.ok(
      Object.values(sample.cardChoices)
        .flat()
        .every((count) => count > 0 || count === 0),
    )
  }
}
for (const revision of [
  'original',
  'tuned',
  'competitive',
  'balanced',
] as const) {
  const sample = sfRunExperiment(3, 4, {}, 10201, 8, 'normal', revision)
  assert.equal(sample.revision, revision)
  assert.deepEqual(
    sample,
    sfRunExperiment(3, 4, {}, 10201, 8, 'normal', revision),
  )
}
console.log('Superfamous five-style simulation and rule variant smoke: OK')

assert.equal(sfRunExperiment(2, 4, {}, 101, 2).edition, 2)
for (const variant of SF_EXPERIMENT_VARIANTS) {
  const sample = sfRunExperiment(2, 4, variant.rules, 101, 3)
  assert.equal(sample.edition, 3)
  assert.equal(sample.games, 2)
  assert.equal(sfRunExperiment(2, 4, variant.rules, 101, 4).edition, 4)
  assert.equal(sfRunExperiment(2, 4, variant.rules, 101, 5).edition, 5)
  assert.equal(sfRunExperiment(2, 4, variant.rules, 101, 6).edition, 6)
  assert.equal(sfRunExperiment(2, 4, variant.rules, 101, 7).edition, 7)
  assert.equal(sfRunExperiment(2, 4, variant.rules, 101, 8).edition, 8)
}

// Actual mixed-difficulty matches, not a comparison of separate homogeneous tables.
for (const seats of [2, 3, 4] as const) {
  const sample = sfRunExperiment(
    15,
    seats,
    { finaleAccounting: 'recent' },
    10001,
    8,
    'mixed',
  )
  assert.deepEqual(
    sample,
    sfRunExperiment(
      15,
      seats,
      { finaleAccounting: 'recent' },
      10001,
      8,
      'mixed',
    ),
  )
  assert.deepEqual(Object.values(sample.difficultyAppearances), [
    5 * seats,
    5 * seats,
    5 * seats,
  ])
  assert.equal(
    Object.values(sample.difficultyWins).reduce((sum, n) => sum + n, 0),
    15,
  )
  assert.ok(
    sfExperimentSummary(sample).difficulty.every(
      (entry) => entry.participationWinRate !== null,
    ),
  )
}
console.log('Superfamous deterministic mixed-difficulty exposure and wins: OK')
