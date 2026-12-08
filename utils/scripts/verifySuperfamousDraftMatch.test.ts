import assert from 'node:assert/strict'
import {
  sfNewCityGame,
  sfCityCommand,
  sfCityCpuCommand,
  sfCityView,
  sfCityResolve,
  sfCityAdvance,
} from '../superfamous/cityGame'
import { sfSlotOwner } from '../superfamous/signatureSlots'
import { SF_BID_POWERS, sfResolveBidPower } from '../superfamous/bidPowers'
import { SF_LIVE_POWERS } from '../superfamous/cityPowers'
import {
  SF_PSYCHIC_READERS,
  SF_PSYCHIC_CAPSTONES,
} from '../superfamous/psychicRead'
import { SF_NPC_DECK } from '../superfamous/deck'
import {
  sfAdvanceDraftRound,
  sfChooseDraftLastCall,
  sfChooseDraftTraining,
  sfDraftRoleLevel,
  SF_DRAFT_RULES,
  sfDraftView,
  sfNewDraftMatch,
  sfResolveDraftRound,
  sfSealDraftBid,
  sfSettleDraftReward,
  type SfDraftMatch,
  type SfDraftAllocation,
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

assert.equal(SF_BID_POWERS.length, 41)
for (const power of SF_BID_POWERS) {
  for (const face of ['hero', 'villain'] as const) {
    const game = sfNewDraftMatch(83, [stats, stats], {
      players: [
        power.identity,
        power.identity === 'alien-fire' ? 'magic-air' : 'alien-fire',
      ],
    })
    game.seats[0]!.form = power.tier
    game.bidFaces[0] = face
    const effect = power[face]
    const marked = { id: effect.lane, tokens: 1, armor: 0, signature: power.id }
    if (effect.kind === 'armor-boost') marked.armor = 1
    if (effect.kind === 'high-stakes') marked.tokens = 2
    if (effect.kind === 'threat') game.threats[effect.lane].count = 2
    const wrongLane = effect.lane === 'training' ? 'research' : 'training'
    assert.ok(sfSealDraftBid(game, 0, [{ ...marked, id: wrongLane }]))
    assert.ok(sfSealDraftBid(game, 1, [marked]))
    if (effect.cost) {
      game.seats[0]!.credits = 0
      assert.ok(sfSealDraftBid(game, 0, [marked]))
      game.seats[0]!.credits = 2
    }
    assert.ok(sfSealDraftBid(game, 0, [marked, { ...marked, id: wrongLane }]))
    const otherBid: SfDraftAllocation = { id: wrongLane, tokens: 1, armor: 0 }
    if (effect.kind === 'sidekick' || effect.kind === 'nemesis')
      game.cast.roles[0]![effect.kind] = {
        npc: game.cast.deck[0]!,
        points: 0,
      }
    assert.equal(
      sfSealDraftBid(
        game,
        0,
        effect.kind === 'split' ? [marked, otherBid] : [marked],
      ),
      null,
    )
    assert.equal(sfDraftView(game, 1).bids[0], null)
    assert.equal(sfDraftView(game, null).bidPowers.length, 0)
    assert.equal(
      sfSealDraftBid(game, 1, [{ id: effect.lane, tokens: 1, armor: 0 }]),
      null,
    )
    const copy = JSON.parse(JSON.stringify(game)) as SfDraftMatch
    assert.ok(sfResolveDraftRound(game))
    assert.ok(sfResolveDraftRound(copy))
    assert.deepEqual(game, copy)
    const showing = game.showings.find(
      (item) => item.seat === 0 && item.id === effect.lane,
    )!
    assert.equal(showing.signature, power.id)
    assert.notEqual(showing.total, null)
    assert.equal(
      showing.total,
      showing.stat +
        showing.tokens +
        2 * showing.armor +
        showing.die! +
        (showing.bonus ?? 0),
    )
    if (effect.kind === 'stat') assert.equal(showing.stat, stats[effect.value])
    if (effect.kind === 'floor') assert.ok(showing.die! >= effect.value)
    if (effect.kind === 'bonus') assert.equal(showing.bonus, effect.value)
    if (['sidekick', 'nemesis', 'split', 'unarmored'].includes(effect.kind))
      assert.equal(showing.bonus, effect.value)
    if (effect.kind === 'rival') assert.equal(showing.stat, 1)
    if (effect.kind === 'lean' || effect.kind === 'high-stakes')
      assert.equal(showing.bonus, effect.value)
    if (effect.kind === 'armor-boost' || effect.kind === 'crowd')
      assert.equal(showing.bonus, 1)
    if (effect.kind === 'threat')
      assert.equal(showing.bonus, Math.min(2, effect.value))
    if (effect.kind === 'best')
      assert.equal(showing.stat, Math.max(0, 2 - effect.value))
    if (
      effect.kind === 'lean' ||
      effect.kind === 'high-stakes' ||
      effect.kind === 'armor-boost' ||
      effect.kind === 'threat'
    ) {
      const mismatch = sfNewDraftMatch(83, [stats, stats], {
        players: [power.identity, 'alien-fire'],
      })
      mismatch.seats[0]!.form = power.tier
      mismatch.bidFaces[0] = face
      const bad = {
        ...marked,
        tokens: effect.kind === 'lean' ? 2 : 1,
        armor: 0,
      }
      assert.equal(sfSealDraftBid(mismatch, 0, [bad]), null)
      assert.equal(
        sfSealDraftBid(mismatch, 1, [{ id: effect.lane, tokens: 1, armor: 0 }]),
        null,
      )
      assert.ok(sfResolveDraftRound(mismatch))
      assert.equal(mismatch.showings.find((item) => item.seat === 0)?.bonus, 0)
    }
    if (
      effect.kind === 'sidekick' ||
      effect.kind === 'nemesis' ||
      effect.kind === 'split' ||
      effect.kind === 'unarmored'
    ) {
      const missing = sfNewDraftMatch(83, [stats, stats], {
        players: [power.identity, 'alien-fire'],
      })
      missing.seats[0]!.form = power.tier
      missing.bidFaces[0] = face
      assert.equal(
        sfSealDraftBid(missing, 0, [
          { ...marked, armor: effect.kind === 'unarmored' ? 1 : 0 },
        ]),
        null,
      )
      assert.equal(
        sfSealDraftBid(missing, 1, [{ id: effect.lane, tokens: 1, armor: 0 }]),
        null,
      )
      assert.ok(sfResolveDraftRound(missing))
      assert.equal(missing.showings.find((item) => item.seat === 0)?.bonus, 0)
    }
    if (effect.kind === 'double-roll') {
      const rolls = sfNewDraftMatch(83, [stats, stats], {
        players: [power.identity, 'alien-fire'],
      })
      rolls.seats[0]!.form = power.tier
      rolls.bidFaces[0] = face
      let calls = 0
      const higher = sfResolveBidPower(rolls, 0, marked, 0, 1, () => {
        calls++
        return 3
      })
      assert.equal(higher.die, 3)
      assert.equal(calls, 1)
      rolls.seats[0]!.credits = 2
      const lower = sfResolveBidPower(rolls, 0, marked, 0, 3, () => 0)
      assert.equal(lower.die, 3)
    }
    const uncontested = sfNewDraftMatch(83, [stats, stats], {
      players: [power.identity, 'alien-fire'],
    })
    uncontested.seats[0]!.form = power.tier
    uncontested.bidFaces[0] = face
    assert.equal(sfSealDraftBid(uncontested, 0, [marked]), null)
    assert.equal(sfSealDraftBid(uncontested, 1, []), null)
    assert.ok(sfResolveDraftRound(uncontested))
    assert.equal(uncontested.showings[0]!.total, null)
    // Unspent tokens still pay their normal credits; no power charge.
    assert.ok(uncontested.seats[0]!.credits >= 2 + 3 - marked.tokens)
  }
}
console.log('Superfamous sealed bid power faces: OK')

const discovery = sfNewCityGame(918, ['magic-air', 'alien-fire'])
const dm = discovery.match
dm.seats[0]!.form = 2
dm.seats[1]!.form = 2
assert.ok(sfCityCommand(discovery, 0, { type: 'seal', allocations: [] }))
assert.ok(sfCityCommand(discovery, 1, { type: 'seal', allocations: [] }))
assert.ok(sfCityResolve(discovery))
dm.rewards.push({
  id: 'discovery-test-a',
  seat: 0,
  kind: 'signature',
  fallback: 'armor',
})
dm.rewards.push({
  id: 'discovery-test-b',
  seat: 1,
  kind: 'signature',
  fallback: 'credit',
})
const choices = sfCityView(discovery, 0).discoveries[0]!.choices
assert.ok(choices.length)
assert.equal(sfCityView(discovery, null).discoveries.length, 0)
assert.ok(
  choices.every(
    (choice) => choice.tier <= 2 && dm.cast.deck.includes(choice.identity),
  ),
)
// Borrow a tier-1 power usable during the bid phase so the live check below is
// meaningful; reward-phase outcome powers are correctly hidden while bidding.
const bidPhase = new Set([
  ...SF_BID_POWERS.map((power) => `${power.identity}:${power.tier}`),
  ...SF_LIVE_POWERS.filter((power) => power.phase === 'bid').map(
    (power) => `${power.identity}:${power.level}`,
  ),
])
const chosen = choices.find(
  (choice) =>
    choice.tier === 1 && bidPhase.has(`${choice.identity}:${choice.tier}`),
)!
assert.ok(chosen)
assert.equal(
  sfCityCommand(discovery, 1, {
    type: 'signature-borrow',
    rewardId: 'discovery-test-a',
    identity: chosen.identity,
    tier: chosen.tier,
  }),
  false,
)
assert.equal(
  sfCityCommand(discovery, 0, {
    type: 'signature-borrow',
    rewardId: 'discovery-test-a',
    identity: 'alien-fire',
    tier: 1,
  }),
  false,
)
assert.ok(
  sfCityCommand(discovery, 0, {
    type: 'signature-borrow',
    rewardId: 'discovery-test-a',
    identity: chosen.identity,
    tier: chosen.tier,
  }),
)
assert.equal(sfSlotOwner(dm, 0, 1), 'magic-air')
assert.equal(
  sfCityView(discovery, 0).signatures[0]![0]!.pending?.identity,
  chosen.identity,
)
assert.equal(sfCityView(discovery, 1).signatures[0]![0]!.pending, undefined)
assert.ok(
  !sfCityView(discovery, 1).discoveries[0]!.choices.some(
    (choice) =>
      choice.identity === chosen.identity && choice.tier === chosen.tier,
  ),
)
assert.ok(
  sfCityCommand(discovery, 1, {
    type: 'signature-fallback',
    rewardId: 'discovery-test-b',
  }),
)
assert.ok(sfCityAdvance(discovery))
assert.equal(sfSlotOwner(dm, 0, 1), chosen.identity)
assert.equal(sfCityView(discovery, 0).signatures[0]!.length, 3)
assert.equal(sfCityView(discovery, 1).signatures[0]![0]!.borrowed, true)
const live = sfCityView(discovery, 0)
assert.ok(
  live.bidPowers.some((power) => power.title === chosen.title) ||
    live.powerOptions.some((power) => power.title === chosen.title),
)
console.log('Superfamous signature discovery: OK')

const borrowedReader = sfNewCityGame(92, ['accident-air', 'accident-water'])
const bm = borrowedReader.match
bm.seats[0]!.form = 3
bm.seats[0]!.credits = 4
bm.signatureSlots.active[0]![2] = 'psychic-birthright'
assert.equal(
  sfCityView(borrowedReader, 0).psychic.option?.title,
  'Precognition',
)
assert.ok(
  sfCityCommand(borrowedReader, 0, {
    type: 'seal',
    allocations: [],
    readTarget: 1,
  }),
)
assert.ok(
  sfCityCommand(borrowedReader, 1, {
    type: 'seal',
    allocations: [{ id: 'training', tokens: 1, armor: 1 }],
  }),
)
assert.ok(sfCityResolve(borrowedReader))
assert.deepEqual(sfCityView(borrowedReader, 0).psychic.read?.snapshot, [
  { id: 'training', tokens: 1 },
])
assert.equal(sfCityView(borrowedReader, 1).psychic.read, null)
assert.ok(sfCityCommand(borrowedReader, 0, { type: 'read-adjust', move: null }))
assert.ok(sfCityResolve(borrowedReader))
console.log('Superfamous borrowed psychic reader: OK')

const implementedSlots = [
  ...SF_LIVE_POWERS.map((power) => power.identity + ':' + power.level),
  ...SF_BID_POWERS.map((power) => power.identity + ':' + power.tier),
  ...SF_PSYCHIC_READERS.map((power) => power.identity + ':' + power.tier),
  ...SF_PSYCHIC_CAPSTONES.map((power) => power.identity + ':' + power.tier),
]
assert.equal(implementedSlots.length, 144)
assert.equal(new Set(implementedSlots).size, 144)
for (const npc of SF_NPC_DECK)
  for (const tier of [1, 2, 3])
    assert.ok(implementedSlots.includes(npc.signature + ':' + tier))

for (const face of ['hero', 'villain'] as const) {
  const game = sfNewCityGame(719, [
    'psychic-discipline',
    'psychic-birthright',
    'alien-fire',
    'magic-air',
  ])
  const match = game.match
  for (const seat of [0, 1]) {
    match.seats[seat]!.form = 3
    match.seats[seat]!.credits = 5
    match.bidFaces[seat] = face
    game.powers[seat]!.face = face
  }
  const lane = face === 'hero' ? 'patrol' : 'training'
  const wrongLane = face === 'hero' ? 'training' : 'patrol'
  const seal = {
    type: 'seal',
    allocations: [{ id: lane, tokens: 2, armor: 0 }],
  } as const
  assert.equal(
    sfCityCommand(game, 0, {
      type: 'seal',
      allocations: [],
      readPower: 'checkmate',
      readTarget: 0,
    }),
    false,
  )
  assert.equal(
    sfCityCommand(game, 1, {
      type: 'seal',
      allocations: [],
      readPower: 'fateweaver',
      readLane: wrongLane,
    }),
    false,
  )
  assert.equal(
    sfCityCommand(game, 2, {
      type: 'seal',
      allocations: [],
      readPower: 'checkmate',
      readTarget: 0,
    }),
    false,
  )
  assert.equal(sfCityView(game, null).psychic.capstone, null)
  assert.ok(
    sfCityCommand(game, 0, {
      ...seal,
      allocations: [...seal.allocations],
      readPower: 'checkmate',
      readTarget: 2,
    }),
  )
  assert.ok(
    sfCityCommand(game, 1, {
      ...seal,
      allocations: [...seal.allocations],
      readPower: 'fateweaver',
      readLane: lane,
    }),
  )
  assert.ok(
    sfCityCommand(game, 2, {
      type: 'seal',
      allocations: [
        { id: lane, tokens: 1, armor: 1 },
        { id: wrongLane, tokens: 1, armor: 0 },
      ],
    }),
  )
  assert.ok(sfCityCommand(game, 3, { type: 'seal', allocations: [] }))
  assert.ok(sfCityResolve(game))
  const checkmate = sfCityView(game, 0).psychic.read!
  assert.equal(checkmate.capstone, 'checkmate')
  assert.equal(checkmate.snapshot.find((entry) => entry.id === lane)?.tokens, 1)
  assert.ok(!checkmate.snapshot.some((entry) => entry.id === wrongLane))
  assert.ok(
    checkmate.snapshot.every((entry) => Object.keys(entry).length === 2),
  )
  const fateweaver = sfCityView(game, 1).psychic.read!
  assert.deepEqual(fateweaver.rivals, [
    { seat: 0, tokens: 2 },
    { seat: 2, tokens: 1 },
    { seat: 3, tokens: 0 },
  ])
  assert.deepEqual(fateweaver.snapshot, [{ id: lane, tokens: 3 }])
  assert.equal(sfCityView(game, 2).psychic.read, null)
  assert.equal(sfCityView(game, null).psychic.read, null)
  const move = checkmate.moves.find((entry) => entry.tokens === 2)!
  assert.ok(move)
  assert.ok(sfCityCommand(game, 0, { type: 'read-adjust', move }))
  assert.deepEqual(sfCityView(game, 1).psychic.read?.rivals, fateweaver.rivals)
  assert.ok(sfCityCommand(game, 1, { type: 'read-adjust', move: null }))
  assert.ok(sfCityResolve(game))
  assert.equal(game.psychic.used[0], 0)
  assert.equal(game.psychic.used[1], 0)
  assert.deepEqual(game.psychic.capstoneUsed, [true, true, false, false])
  assert.deepEqual(sfCityView(game, 2).psychic.readBy, [0, 1])
}
console.log(
  'Superfamous complete signature registry and private capstone reads: OK',
)

// Independent comparison switches must be deterministic and must not
// change the default live table or the existing city journal behavior.
assert.deepEqual(sfNewDraftMatch(7, [stats, stats]).rules, SF_DRAFT_RULES)
assert.throws(() =>
  sfNewDraftMatch(7, [stats, stats], {}, { maxLocations: 1 as 2 }),
)
const rules = {
  clashDie: false,
  refundUncontestedArmor: false,
  unusedTokensToCredits: false,
  grudges: true,
  runnerUpCredit: true,
} as const
const variant = sfNewDraftMatch(7, [stats, stats], {}, rules)
assert.equal(sfSealDraftBid(variant, 0, [entry('training', 2)]), null)
assert.equal(sfSealDraftBid(variant, 1, [entry('training')]), null)
assert.ok(sfResolveDraftRound(variant))
assert.deepEqual(
  variant.showings.map((showing) => showing.die),
  [0, 0],
)
assert.equal(variant.seats[0]!.credits, 2)
assert.equal(variant.seats[1]!.credits, 3)
assert.equal(variant.grudges[1]![0], true)
assert.ok(sfChooseDraftTraining(variant, 0, 'strength'))
assert.ok(sfAdvanceDraftRound(variant))
assert.equal(sfSealDraftBid(variant, 0, [entry('training', 1)]), null)
assert.equal(sfSealDraftBid(variant, 1, [entry('training', 2)]), null)
assert.ok(sfResolveDraftRound(variant))
assert.equal(
  variant.showings.find((showing) => showing.seat === 1)?.grudgeBonus,
  1,
)
assert.equal(variant.grudges[1]![0], false)
assert.equal(variant.grudges[0]![1], true)

const armorVariant = sfNewDraftMatch(8, [stats, stats], {}, rules)
assert.equal(sfSealDraftBid(armorVariant, 0, [entry('training', 1, 1)]), null)
assert.equal(sfSealDraftBid(armorVariant, 1, []), null)
assert.ok(sfResolveDraftRound(armorVariant))
assert.equal(armorVariant.seats[0]!.armor, 2)
assert.equal(armorVariant.seats[0]!.credits, 2)
for (const tieRule of ['villain', 'seeded'] as const) {
  const tied = sfNewDraftMatch(
    9,
    [stats, stats],
    {},
    { clashDie: false, tieRule },
  )
  for (let seat = 0; seat < 2; seat++)
    assert.equal(sfSealDraftBid(tied, seat, [entry('training')]), null)
  const copy = JSON.parse(JSON.stringify(tied)) as SfDraftMatch
  assert.ok(sfResolveDraftRound(tied))
  assert.ok(sfResolveDraftRound(copy))
  assert.deepEqual(tied, copy)
  const training = tied.outcomes.find((outcome) => outcome.id === 'training')!
  assert.equal(training.winners.length, tieRule === 'seeded' ? 1 : 0)
}
const spread: SfDraftAllocation[] = [
  entry('training'),
  entry('research'),
  { id: 'patrol', tokens: 1, armor: 0 },
  { id: 'networking', tokens: 1, armor: 0 },
]
for (const maxLocations of [2, 3, 4] as const) {
  const game = sfNewDraftMatch(8, [stats, stats], {}, { maxLocations })
  game.round = 3
  assert.equal(Boolean(sfSealDraftBid(game, 0, spread)), maxLocations < 4)
  const city = sfNewCityGame(8, ['alien-fire', 'magic-air'], [], {
    maxLocations,
  })
  city.match.round = 3
  const cmd = sfCityCpuCommand(sfCityView(city, 0), 0)
  assert.ok(cmd?.type === 'seal')
  assert.equal(cmd.allocations.length, maxLocations)
  assert.ok(sfCityCommand(city, 0, cmd))
}
// Earned growth is bounded to successful ordinary rewards at milestones;
// Training still works every round and never receives a second growth point.
for (const round of [1, 2, 3, 4, 6, 8]) {
  const growth = sfNewDraftMatch(
    71,
    [stats, stats, stats],
    {},
    { earnedGrowth: true, trainingFame: true },
  )
  growth.round = round
  assert.equal(
    sfSealDraftBid(growth, 0, [
      entry('research'),
      { id: 'patrol', tokens: 1, armor: 0 },
    ]),
    null,
  )
  assert.equal(sfSealDraftBid(growth, 1, [entry('training')]), null)
  assert.equal(sfSealDraftBid(growth, 2, []), null)
  assert.ok(sfResolveDraftRound(growth))
  assert.equal(growth.training[0], [2, 4, 6].includes(round) ? 1 : 0)
  assert.equal(growth.training[1], 1)
  assert.equal(growth.training[2], 0)
  assert.equal(growth.seats[1]!.renown, 1)
  if (growth.training[0]) {
    assert.ok(sfChooseDraftTraining(growth, 0, 'guts'))
    assert.equal(sfChooseDraftTraining(growth, 0, 'guts'), false)
  }
}
const mature = sfNewDraftMatch(
  72,
  [{ ...stats, guts: 5 }, stats],
  {},
  { earnedGrowth: true },
)
mature.round = 2
assert.equal(mature.seats[0]!.form, 3)
assert.equal(sfSealDraftBid(mature, 0, [entry('research')]), null)
assert.equal(sfSealDraftBid(mature, 1, []), null)
assert.ok(sfResolveDraftRound(mature))
assert.equal(mature.training[0], 0)
console.log('Superfamous deterministic rule comparisons: OK')
