import assert from 'node:assert/strict'
import { sfShowdownComics } from '../superfamous/showdownComics'
import {
  sfScrapbookPage,
  sfAddScrapbookPage,
  sfReadScrapbook,
  sfReadCollection,
  sfCollectPage,
  SF_SCRAPBOOK_ENDINGS,
  SF_SCRAPBOOK_KEY,
} from '../superfamous/scrapbook'
import { sfAchievementCodes } from '../superfamous/achievementAwards'
import { achievementsForGame } from '../achievements/gameAchievements'
import {
  SF_LEGACY_SAVE_KEY,
  sfNewLegacySave,
  sfParseLegacySave,
  sfAppendLegacySave,
  type SfLegacySave,
} from '../superfamous/legacySave'
import { gameSaveBySlug } from '../gameSaves/registry'
import {
  sfLegacyChoose,
  sfLegacyDiscoverPower,
  sfLegacyPowerCandidates,
  sfLegacyChapterStory,
  sfLegacyEvent,
  sfLegacyView,
  sfNewLegacyRun,
  type SfLegacyNodeId,
  type SfLegacyRun,
} from '../superfamous/legacyRun'
import {
  SF_CPU_DIFFICULTIES,
  SF_CPU_PERSONALITIES,
  sfCpuPersonality,
  sfOpponentCommand,
  sfLiveOpponentCommand,
} from '../superfamous/cityCpu'
import { SF_ROMANTIC_PAIRS } from '../superfamous/romanticPairs'
import {
  sfDraftOpenRoles,
  sfOfferDraftCast,
  sfSelectDraftCast,
} from '../superfamous/draftCast'
import {
  SF_RELATIONSHIPS,
  sfAdvanceRelationships,
  sfResolveRelationships,
  sfRelationshipText,
} from '../superfamous/cityRelationships'
import { SF_NPC_DECK } from '../superfamous/deck'
import { sfNewsHeadline } from '../superfamous/cityNews'
import {
  SF_CITY_AWARDS,
  sfDrawCityAwards,
  sfScoreCityAwards,
} from '../superfamous/cityAwards'
import {
  sfCityAdvance,
  sfCityCommand,
  sfCityCpuCommand,
  sfCityResolve,
  sfCityReadTimeout,
  sfCityView,
  sfNewCityGame,
  type SfCityGame,
} from '../superfamous/cityGame'

function verifyCast(game: SfCityGame) {
  const cast = game.match.cast
  const ids = [
    ...cast.players,
    ...cast.reserved,
    ...cast.deck,
    ...cast.roles.flatMap((roles) =>
      Object.values(roles).map((role) => role.npc),
    ),
    ...Object.values(cast.offers).flatMap((offer) => offer.cards),
  ]
  assert.equal(ids.length, 48)
  assert.equal(new Set(ids).size, 48)
}

function run(seed: number, seats: number) {
  const roster = seed % 2 === 0 ? SF_NPC_DECK : [...SF_NPC_DECK].reverse()
  let game = sfNewCityGame(
    seed,
    roster.slice(0, seats).map((npc) => npc.signature),
  )
  verifyCast(game)
  while (game.match.phase !== 'done') {
    assert.equal(sfCityResolve(game), false)
    assert.deepEqual(sfShowdownComics(sfCityView(game, null), String), [])
    assert.equal(sfCityView(game, null).news.length, game.match.round - 1)
    assert.deepEqual(sfCityView(game, null).dossier, [])
    for (let seat = 0; seat < seats; seat += 1) {
      const command = sfCityCpuCommand(sfCityView(game, seat), seat)
      assert.ok(command)
      assert.ok(sfCityCommand(game, seat, command))
      assert.equal(sfCityCommand(game, seat, command), false)
      if (seat + 1 < seats)
        assert.equal(sfCityView(game, seat + 1).bids[seat], null)
    }
    assert.ok(sfCityResolve(game))
    if (sfCityView(game, null).psychic.reading) {
      for (let seat = 0; seat < seats; seat += 1) {
        const response = sfCityCpuCommand(sfCityView(game, seat), seat)
        if (response) assert.ok(sfCityCommand(game, seat, response))
      }
      assert.ok(sfCityResolve(game))
    }
    assert.equal(sfCityResolve(game), false)
    const comics = sfShowdownComics(
      sfCityView(game, null),
      (seat) => 'Seat ' + seat,
    )
    assert.equal(
      comics.length,
      game.match.outcomes.filter((outcome) => outcome.contested).length,
    )
    for (const comic of comics) {
      const outcome = game.match.outcomes.find((lane) => lane.id === comic.id)!
      assert.ok(comic.setup.includes('clash at'))
      assert.equal(
        comic.clash.length,
        game.match.showings.filter(
          (showing) => showing.id === comic.id && showing.total !== null,
        ).length,
      )
      for (const seat of outcome.winners)
        assert.ok(comic.aftermath.includes('Seat ' + seat))
    }
    const edition = game.news.at(-1)!
    assert.equal(edition.round, game.match.round)
    assert.equal(edition.results.length, game.match.showings.length)
    for (const result of edition.results) {
      const outcome = game.match.outcomes.find(
        (item) => item.id === result.lane,
      )!
      assert.equal(
        result.result === 'won',
        outcome.winners.includes(result.seat),
      )
      assert.equal(
        result.cleared,
        outcome.grants.find((grant) => grant.seat === result.seat)?.cleared ??
          0,
      )
      assert.ok(sfNewsHeadline(result, 'Test hero').includes('Test hero'))
    }
    verifyCast(game)
    for (let seat = 0; seat < seats; seat += 1) {
      for (let iteration = 0; iteration < 40; iteration += 1) {
        const command = sfCityCpuCommand(sfCityView(game, seat), seat)
        if (!command) break
        assert.ok(sfCityCommand(game, seat, command), JSON.stringify(command))
      }
      assert.equal(sfCityCpuCommand(sfCityView(game, seat), seat), null)
      assert.ok(game.match.rewards.every((reward) => reward.seat !== seat))
    }
    assert.ok(sfCityAdvance(game))
    verifyCast(game)
    game = JSON.parse(JSON.stringify(game)) as SfCityGame
  }
  assert.ok(game.finale)
  assert.equal(game.match.round, 8)
  assert.equal(sfCityAdvance(game), false)
  assert.ok(
    game.match.seats.every((seat) => seat.armor >= 0 && seat.credits >= 0),
  )
  const view = sfCityView(game, null)
  assert.ok(!('rng' in view))
  assert.ok(!('crewPool' in view.villain))
  assert.equal(view.standings.length, seats)
  assert.equal(view.news.length, 8)
  assert.equal(view.dossier.length, seats)
  for (const [index, entry] of view.dossier.entries()) {
    assert.equal(entry.seat, view.standings[index]!.seat)
    assert.equal(entry.renown, game.match.seats[entry.seat]!.renown)
    assert.equal(entry.placement, index + (game.finale!.villainFirst ? 2 : 1))
    assert.equal(
      entry.won + entry.missed,
      game.news
        .flatMap((edition) => edition.results)
        .filter((result) => result.seat === entry.seat).length,
    )
    assert.equal(entry.powers.length, entry.form)
  }
  view.news[0]!.results.length = 0
  assert.notEqual(view.news[0]!.results.length, game.news[0]!.results.length)
  return game
}

for (const seats of [2, 3, 4])
  for (let seed = 1; seed <= 20; seed += 1)
    assert.deepEqual(run(seed, seats), run(seed, seats))

// All personalities at each difficulty play complete eight-round matches
// against legal seat-scoped views; differing sealed rival bids do not leak.
for (const difficulty of SF_CPU_DIFFICULTIES) {
  for (const [index, personality] of SF_CPU_PERSONALITIES.entries()) {
    for (const seats of [2, 3, 4]) {
      const roster = SF_NPC_DECK.slice(index * 4, index * 4 + seats).map(
        (npc) => npc.signature,
      )
      const game = sfNewCityGame(712 + index, roster, undefined, {}, 8)
      const twin = sfNewCityGame(712 + index, roster, undefined, {}, 8)
      assert.ok(
        sfCityCommand(game, 0, {
          type: 'seal',
          allocations: [{ id: 'patrol', tokens: 1, armor: 0 }],
        }),
      )
      assert.ok(
        sfCityCommand(twin, 0, {
          type: 'seal',
          allocations: [{ id: 'training', tokens: 1, armor: 0 }],
        }),
      )
      const command = (state: SfCityGame, seat: number) =>
        sfOpponentCommand(
          sfCityView(state, seat),
          seat,
          seat === 1
            ? personality.id
            : sfCpuPersonality(712 + index, seat, 0).id,
          difficulty,
        )
      assert.deepEqual(command(game, 1), command(twin, 1))
      while (game.match.phase !== 'done') {
        for (let seat = 0; seat < seats; seat++) {
          if (game.match.bids[seat]) continue
          const bid = command(game, seat)
          assert.ok(bid && sfCityCommand(game, seat, bid), JSON.stringify(bid))
        }
        assert.ok(sfCityResolve(game))
        if (sfCityView(game, null).psychic.reading) {
          for (let seat = 0; seat < seats; seat++) {
            const read = command(game, seat)
            if (read)
              assert.ok(sfCityCommand(game, seat, read), JSON.stringify(read))
          }
          assert.ok(sfCityResolve(game))
        }
        for (let seat = 0; seat < seats; seat++) {
          for (let i = 0; i < 40; i++) {
            const reward = command(game, seat)
            if (!reward) break
            assert.ok(sfCityCommand(game, seat, reward), JSON.stringify(reward))
          }
          assert.equal(command(game, seat), null)
        }
        assert.ok(sfCityAdvance(game))
      }
      assert.ok(game.finale)
    }
  }
}
// The original policy remains available for matched-seed evidence.
const progression = sfNewCityGame(
  741,
  ['alien-fire', 'magic-air'],
  undefined,
  {},
  8,
)
progression.match.phase = 'reward'
progression.match.training[0] = 1
const beforeUpgrade = sfCityView(progression, 0)
const oldGrowth = sfOpponentCommand(
  beforeUpgrade,
  0,
  'generalist',
  'normal',
  'original',
)
const newGrowth = sfOpponentCommand(
  beforeUpgrade,
  0,
  'generalist',
  'normal',
  'tuned',
)
assert.ok(oldGrowth?.type === 'training' && newGrowth?.type === 'training')
assert.ok(
  beforeUpgrade.seats[0]!.stats[newGrowth.stat] >
    beforeUpgrade.seats[0]!.stats[oldGrowth.stat],
)
assert.ok(sfCityCommand(progression, 0, newGrowth))

const gearGame = sfNewCityGame(
  742,
  ['alien-fire', 'magic-air'],
  undefined,
  {},
  8,
)
const visor = 'gadget-telemetry-visor'
gearGame.match.content.piles.gear.draw =
  gearGame.match.content.piles.gear.draw.filter((id) => id !== visor)
gearGame.match.content.inventory[0]!.push(visor)
gearGame.match.seats[0]!.armor = 1
const liquidation = sfLiveOpponentCommand(
  sfCityView(gearGame, 0),
  0,
  'generalist',
  'normal',
)
assert.deepEqual(liquidation, { type: 'redeem', card: visor })
assert.ok(sfCityCommand(gearGame, 0, liquidation!))
assert.ok(!gearGame.match.content.inventory[0]!.includes(visor))
assert.ok(gearGame.match.content.piles.gear.discard.includes(visor))
// Competitive and balanced revisions differ in bounded armor expenditure,
// not in the resources or information the engine provides.
const budgetGame = sfNewCityGame(
  743,
  ['alien-fire', 'magic-air'],
  undefined,
  {},
  8,
)
budgetGame.match.seats[0]!.armor = 8
const budgetView = sfCityView(budgetGame, 0)
const aggressive = sfOpponentCommand(
  budgetView,
  0,
  'engine-builder',
  'normal',
  'competitive',
)
const balanced = sfOpponentCommand(
  budgetView,
  0,
  'engine-builder',
  'normal',
  'balanced',
)
assert.ok(aggressive?.type === 'seal' && balanced?.type === 'seal')
assert.equal(
  aggressive.allocations.reduce((total, bid) => total + bid.armor, 0),
  4,
)
assert.equal(
  balanced.allocations.reduce((total, bid) => total + bid.armor, 0),
  3,
)
assert.equal(budgetGame.match.seats[0]!.armor, 8)
assert.ok(sfCityCommand(budgetGame, 0, balanced))
console.log('Superfamous integrated city games and fair CPU personalities: OK')

const psychics = sfNewCityGame(55, [
  'psychic-birthright',
  'psychic-discipline',
  'alien-fire',
])
for (const player of psychics.match.seats) {
  player.form = 3
  player.credits = 4
}
const patrol = { id: 'patrol' as const, tokens: 2, armor: 1 }
assert.equal(
  sfCityCommand(psychics, 2, { type: 'seal', allocations: [], readTarget: 0 }),
  false,
)
assert.equal(
  sfCityCommand(psychics, 0, {
    type: 'seal',
    allocations: [patrol],
    readTarget: 0,
  }),
  false,
)
assert.ok(
  sfCityCommand(psychics, 0, {
    type: 'seal',
    allocations: [patrol],
    readTarget: 1,
  }),
)
assert.equal(sfCityView(psychics, 0).psychic.read, null)
assert.ok(
  sfCityCommand(psychics, 1, {
    type: 'seal',
    allocations: [patrol],
    readTarget: 0,
  }),
)
assert.equal(sfCityResolve(psychics), false)
assert.ok(sfCityCommand(psychics, 2, { type: 'seal', allocations: [patrol] }))
assert.ok(sfCityResolve(psychics))
assert.equal(psychics.match.phase, 'bid')
assert.equal(sfCityView(psychics, 2).psychic.read, null)
assert.equal(sfCityView(psychics, null).psychic.read, null)
assert.deepEqual(sfCityView(psychics, 0).psychic.read?.snapshot, [
  { id: 'patrol', tokens: 2 },
])
assert.equal(sfCityView(psychics, 0).bids[1], null)
// Compare entire seat-scoped views, not just the explicit read payload.
// A different hidden token count and Armor allocation must be invisible
// to a nonreader; a reader may learn tokens but never the target's Armor.
const privateVariant = JSON.parse(JSON.stringify(psychics)) as SfCityGame
privateVariant.match.bids[1]![0]!.armor = 0
assert.deepEqual(sfCityView(privateVariant, 0), sfCityView(psychics, 0))
privateVariant.match.bids[1]![0]!.tokens = 1
privateVariant.psychic.snapshot![1]![0]!.tokens = 1
assert.deepEqual(sfCityView(privateVariant, 2), sfCityView(psychics, 2))
assert.deepEqual(sfCityView(privateVariant, null), sfCityView(psychics, null))
assert.equal(sfCityResolve(psychics), false)
assert.equal(sfCityReadTimeout(psychics, 2, 1), false)
assert.equal(sfCityReadTimeout(psychics, 1, 2), false)
assert.equal(sfCityReadTimeout(psychics, 1, -1), false)
const restoredRead = JSON.parse(JSON.stringify(psychics)) as SfCityGame
assert.deepEqual(sfCityView(restoredRead, 0), sfCityView(psychics, 0))
assert.equal(
  sfCityCommand(psychics, 0, {
    type: 'read-adjust',
    move: { from: 'patrol', to: 'training', tokens: 2 },
  }),
  false,
)
const otherReaderBefore = sfCityView(psychics, 1)
const spectatorBefore = sfCityView(psychics, null)
assert.ok(
  sfCityCommand(psychics, 0, {
    type: 'read-adjust',
    move: { from: 'patrol', to: 'training', tokens: 1 },
  }),
)
assert.deepEqual(sfCityView(psychics, 1), otherReaderBefore)
assert.deepEqual(sfCityView(psychics, null), spectatorBefore)
assert.deepEqual(sfCityView(psychics, 1).psychic.read?.snapshot, [
  { id: 'patrol', tokens: 2 },
])
assert.equal(sfCityView(psychics, 1).bids[0], null)
assert.equal(
  sfCityCommand(psychics, 0, { type: 'read-adjust', move: null }),
  false,
)
// A timeout is exactly a keep-original response for the pending reader.
const keep = JSON.parse(JSON.stringify(psychics)) as SfCityGame
assert.ok(sfCityCommand(keep, 1, { type: 'read-adjust', move: null }))
assert.equal(sfCityReadTimeout(psychics, 1, 0), false)
assert.ok(sfCityReadTimeout(psychics, 1, 1))
assert.equal(sfCityReadTimeout(psychics, 1, 1), false)
assert.equal(
  sfCityCommand(psychics, 1, { type: 'read-adjust', move: null }),
  false,
)
assert.deepEqual(psychics, keep)
assert.ok(sfCityResolve(keep))
assert.ok(sfCityResolve(psychics))
assert.deepEqual(psychics, keep)
assert.equal(sfCityReadTimeout(psychics, 1, 1), false)
assert.deepEqual(psychics.match.bids[1], [patrol])
assert.equal(psychics.match.phase, 'reward')
assert.deepEqual(psychics.match.bids[0], [
  { id: 'patrol', tokens: 1, armor: 1 },
  { id: 'training', tokens: 1, armor: 0 },
])
assert.deepEqual(sfCityView(psychics, 0).psychic.readBy, [1])
assert.deepEqual(sfCityView(psychics, 2).psychic.readBy, [])
console.log('Superfamous psychic snapshot and simultaneous adjustments: OK')

assert.equal(SF_RELATIONSHIPS.length, 48)
assert.deepEqual(
  SF_RELATIONSHIPS.map((profile) => profile.npc).sort(),
  SF_NPC_DECK.map((npc) => npc.signature).sort(),
)
for (const profile of SF_RELATIONSHIPS) {
  for (const role of ['sidekick', 'love', 'nemesis'] as const) {
    for (const points of [0, 3, 6]) {
      const players = SF_NPC_DECK.filter((npc) => npc.signature !== profile.npc)
        .slice(0, 2)
        .map((npc) => npc.signature)
      const game = sfNewCityGame(91, players)
      const match = game.match
      // A challenge is scheduled for the following round. Resolve the first
      // round through the city engine so the villain ledger advances too.
      if (role === 'nemesis') {
        for (const seat of [0, 1])
          assert.ok(
            sfCityCommand(game, seat, { type: 'seal', allocations: [] }),
          )
        assert.ok(sfCityResolve(game))
      }
      const level = points === 6 ? 3 : points === 3 ? 2 : 1
      match.cast.roles[0]![role] = { npc: profile.npc, points }
      // Relationship points are bought with Rizz; keep the seeded seat able
      // to cover them so later bids pass the investment check.
      const stats = match.seats[0]!.stats
      stats.rizz = Math.max(stats.rizz, points)
      assert.ok(sfRelationshipText(profile.npc, role, level))
      match.phase = 'reward'
      // Newly recruited cast does not activate until the next boundary.
      assert.equal(
        sfCityCommand(game, 0, { type: 'relationship', role }),
        false,
      )
      sfAdvanceRelationships(match, game.relationships)
      if (role !== 'nemesis') {
        const effect = profile[role]
        const lane = effect.lane === 'any' ? 'patrol' : effect.lane
        match.bids[0] = [{ id: lane, tokens: 1, armor: 1 }]
        const loss =
          effect.trigger === 'armor-loss' || effect.trigger === 'loss'
        const outcome = (id: typeof lane) => ({
          id,
          capacity: 1,
          visited: true,
          contested: effect.trigger !== 'uncontested',
          winners: loss ? [1] : [0],
          tied: [],
          grants: [
            {
              seat: 0,
              ordinary: true,
              cleared: 1,
              renown: 0,
              armor: 0,
              draw: null,
            },
          ],
          threat: { count: 0, warned: false, destroyed: false },
        })
        match.outcomes = [outcome(lane)]
        if (
          ['two-wins', 'two-ordinary', 'mixed-wins', 'three-wins'].includes(
            effect.trigger,
          )
        )
          match.outcomes.push(outcome('training'))
        if (effect.trigger === 'three-wins')
          match.outcomes.push(outcome('research'))
        if (effect.trigger === 'armor-win') {
          match.bids[0]![0]!.armor = 0
          assert.equal(
            sfCityCommand(game, 0, { type: 'relationship', role }),
            false,
          )
          match.bids[0]![0]!.armor = 1
        }
        if (
          ['two-ordinary', 'mixed-wins', 'three-wins'].includes(effect.trigger)
        ) {
          const complete = match.outcomes
          match.outcomes = complete.slice(0, 1)
          assert.equal(
            sfCityCommand(game, 0, { type: 'relationship', role }),
            false,
          )
          match.outcomes = complete
        }
        const before = match.seats[0]![effect.gain]
        assert.equal(sfCityView(game, null).relationships.options.length, 0)
        assert.equal(
          sfCityCommand(game, 1, { type: 'relationship', role }),
          false,
        )
        assert.ok(
          sfCityCommand(game, 0, { type: 'relationship', role }),
          profile.npc + ':' + role,
        )
        assert.equal(match.seats[0]![effect.gain], before + level)
      } else {
        assert.ok(sfCityCommand(game, 0, { type: 'relationship', role }))
        assert.equal(sfCityView(game, 1).relationships.challenges.length, 0)
        assert.ok(sfCityAdvance(game))
        assert.equal(match.round, 2)
        const lane = profile.nemesis.lane
        assert.equal(
          sfCityView(game, null).relationships.challenges[0]?.level,
          level,
        )
        assert.ok(sfCityCommand(game, 0, { type: 'seal', allocations: [] }))
        assert.ok(
          sfCityCommand(game, 1, {
            type: 'seal',
            allocations: [{ id: lane, tokens: 1, armor: 0 }],
          }),
        )
        assert.ok(sfCityResolve(game))
        assert.deepEqual(game.relationships.receipts, [
          { npc: profile.npc, seat: 1, renown: level },
        ])
        assert.equal(sfCityView(game, 0).relationships.receipts[0]?.seat, 1)
      }
      assert.equal(
        sfCityCommand(game, 0, { type: 'relationship', role }),
        false,
      )
    }
  }
}
console.log('Superfamous character-specific relationship tiers: OK')

assert.equal(SF_CITY_AWARDS.length, 12)
const draws = Array.from({ length: 100 }, (_, seed) => sfDrawCityAwards(seed))
assert.ok(draws.every((draw) => new Set(draw).size === 3))
assert.ok(new Set(draws.map((draw) => [...draw].sort().join(','))).size > 20)
assert.deepEqual(sfDrawCityAwards(8), sfDrawCityAwards(8))

const awardGame = sfNewCityGame(8, ['alien-fire', 'magic-air'], [], {}, 3)
awardGame.awards = ['front-page', 'antihero', 'notorious']
assert.equal(sfCityView(awardGame, 0).awards.length, 3)
assert.deepEqual(
  sfCityView(awardGame, null).awards,
  sfCityView(awardGame, 0).awards,
)
assert.ok(
  sfCityView(awardGame, null).awards.every((award) => award.result === null),
)
assert.deepEqual(sfScoreCityAwards(awardGame), [])
awardGame.match.phase = 'done'
assert.ok(sfScoreCityAwards(awardGame).every((award) => award.seat === null))
awardGame.news = [
  {
    round: 1,
    destroyed: [],
    results: [
      { seat: 0, lane: 'patrol', result: 'won', ordinary: true, cleared: 0 },
      { seat: 1, lane: 'training', result: 'won', ordinary: true, cleared: 0 },
    ],
  },
]
awardGame.match.seats[1]!.morality = -2
assert.deepEqual(
  sfScoreCityAwards(awardGame).map((award) => [award.seat, award.renown]),
  [
    [null, 0],
    [0, 3],
    [1, 2],
  ],
)
const consolation = sfNewCityGame(
  10,
  ['alien-fire', 'magic-air'],
  [],
  { clashDie: false },
  3,
)
for (const seat of [0, 1]) consolation.match.seats[seat]!.stats.agility = 1
assert.ok(
  sfCityCommand(consolation, 0, {
    type: 'seal',
    allocations: [{ id: 'patrol', tokens: 3, armor: 0 }],
  }),
)
assert.ok(
  sfCityCommand(consolation, 1, {
    type: 'seal',
    allocations: [{ id: 'patrol', tokens: 1, armor: 0 }],
  }),
)
assert.ok(sfCityResolve(consolation))
const receipt = consolation.news[0]!.results.find(
  (result) => result.seat === 1,
)!
assert.equal(receipt.runnerUp, true)
assert.ok(sfNewsHeadline(receipt, 'Test hero').includes('runner-up Credit'))
console.log('Superfamous public awards and runner-up receipts: OK')

// Each identity has two independently authored, reciprocal possibilities.
// Consent is never inferred from Rizz, alignment, or a sealed bid.
assert.equal(SF_ROMANTIC_PAIRS.length, 96)
assert.equal(
  new Set(SF_ROMANTIC_PAIRS.map(({ player, npc }) => player + ':' + npc)).size,
  96,
)
for (const { signature } of SF_NPC_DECK) {
  const pairs = SF_ROMANTIC_PAIRS.filter((pair) => pair.player === signature)
  assert.equal(pairs.length, 2)
  for (const pair of pairs) {
    assert.notEqual(pair.npc, signature)
    assert.ok(pair.title && pair.reason && pair.bonus)
    assert.ok(SF_NPC_DECK.some((entry) => entry.signature === pair.npc))
    assert.ok(
      SF_ROMANTIC_PAIRS.some(
        (reverse) =>
          reverse.player === pair.npc &&
          reverse.npc === signature &&
          reverse.bonus === pair.bonus,
      ),
    )
  }
}
const romance = Array.from({ length: 30 }, (_, seed) =>
  sfNewCityGame(seed, ['tech-fire', 'alien-social'], undefined, {}, 4),
).find((game) => game.match.cast.deck.includes('accident-fire'))!
assert.ok(romance)
const match = romance.match
assert.ok(sfDraftOpenRoles(match.cast, 0, 'accident-fire').includes('love'))
assert.ok(!sfDraftOpenRoles(match.cast, 1, 'accident-fire').includes('love'))
assert.ok(!sfDraftOpenRoles(match.cast, 0, 'alien-social').length)
assert.ok(
  !sfNewCityGame(
    romance.match.seed,
    ['tech-fire', 'alien-social'],
    undefined,
    {},
    3,
  ).match.cast.romanticPairs.length,
)
match.cast.deck = [
  'accident-fire',
  ...match.cast.deck.filter((id) => id !== 'accident-fire'),
]
assert.ok(sfOfferDraftCast(match.cast, 0, 'romance-fixture', 1))
assert.equal(
  sfSelectDraftCast(match.cast, 1, 'romance-fixture', 'accident-fire', 'love'),
  false,
)
assert.ok(
  sfSelectDraftCast(match.cast, 0, 'romance-fixture', 'accident-fire', 'love'),
)
assert.equal(
  sfSelectDraftCast(match.cast, 0, 'romance-fixture', 'accident-fire', 'love'),
  false,
)
match.phase = 'reward'
sfAdvanceRelationships(match, romance.relationships)
match.outcomes = [
  {
    id: 'last-call',
    capacity: 1,
    visited: true,
    contested: false,
    winners: [0],
    tied: [],
    grants: [
      { seat: 0, ordinary: true, cleared: 0, renown: 0, armor: 0, draw: null },
    ],
    threat: { count: 0, warned: false, destroyed: false },
  },
]
const beforePair = { ...match.seats[0]! }
assert.ok(
  sfCityView(romance, 0).relationships.options.some(
    (option) =>
      option.role === 'love' && option.text.includes('After the sirens'),
  ),
)
assert.equal(sfCityView(romance, null).relationships.options.length, 0)
assert.ok(sfCityCommand(romance, 0, { type: 'relationship', role: 'love' }))
assert.equal(match.seats[0]!.credits, beforePair.credits + 1)
assert.equal(match.seats[0]!.armor, beforePair.armor + 1)
assert.equal(
  sfCityCommand(romance, 0, { type: 'relationship', role: 'love' }),
  false,
)
console.log('Superfamous romance compatibility and pair bonuses: OK')

// Cash in an unused nemesis in round seven. It is public before the last
// bids, shares the existing once-per-game use, and pays contested winners only.
for (const contested of [false, true]) {
  const finaleGame = sfNewCityGame(81, ['alien-fire', 'magic-air'], [], {}, 4)
  const board = finaleGame.match
  const npc = 'accident-fire'
  board.cast.roles[0]!.nemesis = { npc, points: 3 }
  board.seats[0]!.stats.rizz = 3
  board.round = 7
  board.phase = 'reward'
  sfAdvanceRelationships(board, finaleGame.relationships)
  assert.ok(
    sfCityView(finaleGame, 0).relationships.options.some((option) =>
      option.title.includes('Final showdown'),
    ),
  )
  assert.ok(
    sfCityCommand(finaleGame, 0, { type: 'relationship', role: 'nemesis' }),
  )
  assert.equal(
    sfCityCommand(finaleGame, 0, { type: 'relationship', role: 'nemesis' }),
    false,
  )
  assert.deepEqual(sfCityView(finaleGame, null).relationships.challenges, [])
  board.round = 8
  board.phase = 'bid'
  sfAdvanceRelationships(board, finaleGame.relationships)
  const announced = sfCityView(finaleGame, null).relationships.challenges[0]!
  assert.equal(announced.finale, true)
  assert.equal(announced.lane, 'villain')
  assert.deepEqual(sfCityView(finaleGame, 1).relationships.challenges, [
    announced,
  ])
  // Exercise the actual relationship resolver without editing the villain ledger.
  board.outcomes = [
    {
      id: 'villain',
      capacity: 1,
      visited: true,
      contested,
      winners: [1],
      tied: [],
      grants: [],
      threat: { count: 0, warned: false, destroyed: false },
    },
  ]
  const start = board.seats.map((seat) => seat.renown)
  sfResolveRelationships(board, finaleGame.relationships)
  assert.deepEqual(
    board.seats.map((seat) => seat.renown),
    [start[0], start[1]! + (contested ? 3 : 0)],
  )
  assert.deepEqual(
    finaleGame.relationships.receipts,
    contested ? [{ npc, seat: 1, renown: 3 }] : [],
  )
}
console.log('Superfamous nemesis final showdown cash-in: OK')

function playLegacyChapter(run: SfLegacyRun, save?: SfLegacySave) {
  const apply = (event: Parameters<typeof sfLegacyEvent>[1]) => {
    assert.ok(sfLegacyEvent(run, event))
    save?.events.push(event)
  }
  const game = run.game
  while (game.match.phase !== 'done') {
    for (let seat = 0; seat < 2; seat++) {
      const command = sfCityCpuCommand(sfCityView(game, seat), seat)!
      apply({ type: 'command', seat, command })
    }
    apply({ type: 'resolve' })
    if (sfCityView(game, null).psychic.reading) {
      for (let seat = 0; seat < 2; seat++) {
        const command = sfCityCpuCommand(sfCityView(game, seat), seat)
        if (command) apply({ type: 'command', seat, command })
      }
      apply({ type: 'resolve' })
    }
    for (let seat = 0; seat < 2; seat++) {
      for (let step = 0; step < 40; step++) {
        const command = sfCityCpuCommand(sfCityView(game, seat), seat)
        if (!command) break
        apply({ type: 'command', seat, command })
      }
    }
    apply({ type: 'advance' })
    verifyCast(game)
  }
}

const legacyHero = SF_NPC_DECK[0]!.signature
for (const middle of ['spotlight', 'underworld'] as const) {
  for (const final of ['last-stand', 'reckoning'] as const) {
    const run = sfNewLegacyRun(432, legacyHero)
    const save = sfNewLegacySave(432, legacyHero)
    assert.equal(sfLegacyChoose(run, middle), false)
    assert.equal(sfLegacyView(run).choices.length, 0)
    for (const next of [middle, final] satisfies SfLegacyNodeId[]) {
      playLegacyChapter(run, save)
      const previous = structuredClone(run.game.match.seats[0]!)
      const roles = structuredClone(run.game.match.cast.roles[0]!)
      const signatures = structuredClone(
        run.game.match.signatureSlots.active[0]!,
      )
      assert.equal(sfLegacyView(run).choices.length, 2)
      assert.ok(sfLegacyView(run).choices.every((choice) => choice.teaser))
      const story = sfLegacyChapterStory(run)
      assert.ok(story.headline.includes(SF_NPC_DECK[0]!.alias))
      assert.deepEqual(sfLegacyView(run).interlude, story)
      assert.equal(sfLegacyChoose(run, 'opening'), false)
      assert.ok(sfLegacyChoose(run, next))
      save.events.push({ type: 'chapter', node: next })
      assert.equal(run.chapters.at(-1)?.headline, story.headline)
      assert.deepEqual(run.chapters.at(-1)?.relationships, story.relationships)
      assert.deepEqual(sfParseLegacySave(JSON.stringify(save))?.run, run)
      assert.deepEqual(run.game.match.seats[0]!.stats, previous.stats)
      assert.equal(run.game.match.seats[0]!.morality, previous.morality)
      assert.equal(run.game.match.seats[0]!.form, previous.form)
      assert.deepEqual(run.game.match.cast.roles[0], roles)
      assert.deepEqual(run.game.match.signatureSlots.active[0], signatures)
      verifyCast(run.game)
      assert.equal(run.game.match.seats[0]!.renown, 0)
      assert.equal(run.game.match.seats[0]!.armor, 3)
    }
    playLegacyChapter(run, save)
    assert.deepEqual(sfParseLegacySave(JSON.stringify(save))?.run, run)
    assert.equal(run.chapters.length, 3)
    assert.ok(run.chapters.every((chapter) => chapter.headline.length > 0))
    const chapterView = sfLegacyView(run).chapters
    chapterView[0]!.relationships.push('not a real relationship')
    assert.ok(
      !run.chapters[0]!.relationships.includes('not a real relationship'),
    )
    assert.equal(new Set(run.chapters.map((chapter) => chapter.boss)).size, 3)
    assert.ok(run.ending)
    assert.equal(sfLegacyView(run).choices.length, 0)
    assert.equal(sfLegacyChoose(run, final), false)
    assert.equal(sfLegacyEvent(run, { type: 'advance' }), false)
    assert.equal(sfNewLegacyRun(432, legacyHero).chapters.length, 0)
    assert.deepEqual(
      sfNewLegacyRun(432, legacyHero),
      sfNewLegacyRun(432, legacyHero),
    )
  }
}
console.log('Superfamous Legacy branching run: OK')

assert.ok(gameSaveBySlug('superfamous')?.keys.includes(SF_LEGACY_SAVE_KEY))
const fresh = sfNewLegacySave(432, legacyHero)
const freshRun = sfNewLegacyRun(432, legacyHero)
const partial = sfAppendLegacySave(fresh, freshRun, {
  type: 'command',
  seat: 0,
  command: {
    type: 'seal',
    allocations: [{ id: 'training', tokens: 1, armor: 0 }],
  },
})!
assert.ok(partial)
assert.deepEqual(
  sfParseLegacySave(JSON.stringify(partial.save))?.run,
  partial.run,
)
assert.equal(fresh.events.length, 0)
assert.equal(freshRun.game.match.bids[0], null)
for (const event of [
  { type: 'chapter', node: 'reckoning' },
  { type: 'command', seat: 9, command: { type: 'seal', allocations: [] } },
  { type: 'advance' },
  { type: 'command', seat: 0, command: { type: 'seal', allocations: null } },
]) {
  assert.equal(sfAppendLegacySave(fresh, freshRun, event), null)
  assert.equal(
    sfParseLegacySave(JSON.stringify({ ...fresh, events: [event] })),
    null,
  )
}
assert.equal(sfParseLegacySave(JSON.stringify({ ...fresh, version: 99 })), null)
assert.equal(
  sfParseLegacySave(JSON.stringify({ ...fresh, hero: 'bogus' })),
  null,
)
assert.equal(sfParseLegacySave('{broken'), null)
assert.deepEqual(
  sfParseLegacySave(
    JSON.stringify({
      ...fresh,
      draft: { seat: 1 },
      run: { ending: 'hero-icon' },
    }),
  )?.run,
  freshRun,
)
console.log('Superfamous Legacy save replay and account registry: OK')

const teamRun = sfNewLegacyRun(432, legacyHero)
const teamSave = sfNewLegacySave(432, legacyHero)
assert.equal(
  sfAppendLegacySave(teamSave, teamRun, { type: 'team-invest' }),
  null,
)
playLegacyChapter(teamRun, teamSave)
const teamOffer = sfLegacyView(teamRun).teamCandidates
assert.equal(teamOffer.length, 3)
const member = teamOffer[0]!.npc
const recruited = sfAppendLegacySave(teamSave, teamRun, {
  type: 'team-recruit',
  npc: member,
})!
assert.ok(recruited)
assert.equal(teamRun.team, undefined)
assert.equal(recruited.run.team?.npc, member)
verifyCast(recruited.run.game)
assert.equal(
  sfAppendLegacySave(recruited.save, recruited.run, {
    type: 'team-recruit',
    npc: teamOffer[1]!.npc,
  }),
  null,
)
const actTwo = sfAppendLegacySave(recruited.save, recruited.run, {
  type: 'chapter',
  node: 'spotlight',
})!
assert.ok(actTwo)
assert.equal(actTwo.run.team?.npc, member)
assert.ok(actTwo.run.game.match.cast.reserved.includes(member))
assert.ok(!actTwo.run.game.match.cast.deck.includes(member))
assert.ok(!actTwo.run.game.match.cast.players.includes(member))
verifyCast(actTwo.run.game)
assert.deepEqual(
  sfParseLegacySave(JSON.stringify(actTwo.save))?.run,
  actTwo.run,
)
const budget = sfLegacyView(actTwo.run).teamBudget
const upgraded = sfAppendLegacySave(actTwo.save, actTwo.run, {
  type: 'team-invest',
})
if (budget > 0) {
  assert.ok(upgraded)
  assert.equal(upgraded.run.team?.points, 1)
  assert.equal(sfLegacyView(upgraded.run).teamBudget, budget - 1)
  assert.deepEqual(
    sfParseLegacySave(JSON.stringify(upgraded.save))?.run,
    upgraded.run,
  )
} else assert.equal(upgraded, null)
playLegacyChapter(actTwo.run, actTwo.save)
assert.deepEqual(
  sfParseLegacySave(JSON.stringify(actTwo.save))?.run,
  actTwo.run,
)
assert.ok(actTwo.run.game.match.cast.reserved.includes(member))
const actThree = sfAppendLegacySave(actTwo.save, actTwo.run, {
  type: 'chapter',
  node: 'reckoning',
})!
assert.ok(actThree)
verifyCast(actThree.run.game)
playLegacyChapter(actThree.run, actThree.save)
assert.deepEqual(
  sfParseLegacySave(JSON.stringify(actThree.save))?.run,
  actThree.run,
)
assert.ok(actThree.run.ending)
assert.ok(
  actThree.run.chapters[2]!.relationships.some((line) =>
    line.includes(SF_NPC_DECK.find((npc) => npc.signature === member)!.alias),
  ),
)
assert.equal(sfNewLegacyRun(432, legacyHero).team, undefined)
console.log('Superfamous Legacy team reservation, progression and replay: OK')

const powerRun = sfNewLegacyRun(432, legacyHero)
const powerSave = sfNewLegacySave(432, legacyHero)
assert.deepEqual(sfLegacyPowerCandidates(powerRun), [])
assert.equal(sfLegacyDiscoverPower(powerRun, legacyHero, 3), false)
playLegacyChapter(powerRun, powerSave)
const offers = sfLegacyPowerCandidates(powerRun)
if (offers.length) {
  const choice = offers[0]!
  const discovered = sfAppendLegacySave(powerSave, powerRun, {
    type: 'power-discover',
    identity: choice.identity,
    tier: choice.tier,
  })!
  assert.ok(discovered)
  assert.deepEqual(sfLegacyPowerCandidates(discovered.run), [])
  assert.equal(
    sfAppendLegacySave(discovered.save, discovered.run, {
      type: 'power-discover',
      identity: choice.identity,
      tier: choice.tier,
    }),
    null,
  )
  const next = sfAppendLegacySave(discovered.save, discovered.run, {
    type: 'chapter',
    node: 'spotlight',
  })!
  assert.equal(
    next.run.game.match.signatureSlots.active[0]?.[choice.tier],
    choice.identity,
  )
  assert.deepEqual(sfParseLegacySave(JSON.stringify(next.save))?.run, next.run)
}
const unlocked = structuredClone(powerRun)
unlocked.game.match.seats[0]!.form = 3
unlocked.game.match.signatureSlots.active[0] = {}
const offered = sfLegacyPowerCandidates(unlocked)
assert.ok(offered.length > 0 && offered.length <= 3)
assert.ok(offered.every((choice) => choice.tier === 3))
assert.equal(sfLegacyDiscoverPower(unlocked, legacyHero, 3), false)
assert.ok(sfLegacyDiscoverPower(unlocked, offered[0]!.identity, 3))
assert.deepEqual(sfLegacyPowerCandidates(unlocked), [])
assert.equal(sfLegacyDiscoverPower(unlocked, offered[0]!.identity, 3), false)
console.log('Superfamous Legacy inter-act power discovery: OK')

const badgeGame = sfNewCityGame(
  432,
  SF_NPC_DECK.slice(0, 2).map((npc) => npc.signature),
)
const seal = { type: 'seal' as const, allocations: [] }
assert.deepEqual(
  sfAchievementCodes(
    badgeGame,
    { type: 'command', seat: 0, command: seal },
    'bid',
    false,
    false,
  ),
  ['superfamous-sealed'],
)
assert.deepEqual(
  sfAchievementCodes(
    badgeGame,
    { type: 'command', seat: 1, command: seal },
    'bid',
    false,
    false,
  ),
  [],
)
const badgePlayer = badgeGame.match.seats[0]!
badgePlayer.form = 3
badgePlayer.stats.strength = 5
badgePlayer.renown = 100
badgePlayer.morality = 5
badgeGame.match.phase = 'done'
badgeGame.finale = {
  stopped: true,
  threshold: 4,
  total: 4,
  bonus: [3, 1],
  villainFirst: false,
}
badgeGame.villain.contribution = [3, 1]
const earned = sfAchievementCodes(
  badgeGame,
  { type: 'advance' },
  'reward',
  false,
  false,
)
assert.deepEqual(
  new Set(earned),
  new Set([
    'superfamous-third-form',
    'superfamous-self-made',
    'superfamous-first-win',
    'superfamous-saint',
    'superfamous-contribution',
  ]),
)
badgePlayer.morality = -5
assert.ok(
  sfAchievementCodes(
    badgeGame,
    { type: 'advance' },
    'reward',
    true,
    true,
  ).includes('superfamous-menace'),
)
assert.ok(
  sfAchievementCodes(
    badgeGame,
    { type: 'advance' },
    'reward',
    true,
    true,
  ).includes('superfamous-legacy'),
)
assert.ok(
  !sfAchievementCodes(
    badgeGame,
    { type: 'advance' },
    'reward',
    true,
    true,
  ).includes('superfamous-self-made'),
)
badgeGame.finale.stopped = false
assert.ok(
  sfAchievementCodes(
    badgeGame,
    { type: 'advance' },
    'reward',
    false,
    false,
  ).includes('superfamous-city-lost'),
)
assert.ok(
  !sfAchievementCodes(
    badgeGame,
    { type: 'advance' },
    'reward',
    false,
    false,
  ).includes('superfamous-first-win'),
)
assert.equal(achievementsForGame('superfamous').length, 12)
console.log('Superfamous achievement outcome awards: OK')

const unfinished = sfNewCityGame(
  432,
  SF_NPC_DECK.slice(0, 2).map((npc) => npc.signature),
)
assert.equal(sfScrapbookPage(unfinished, 432), null)
const collected = sfScrapbookPage(badgeGame, 432)
assert.ok(collected)
assert.equal(collected.identity, badgeGame.match.cast.players[0])
assert.equal(collected.ending, 'city-lost')
assert.deepEqual(collected.villains, [badgeGame.villain.boss])
const collection = sfAddScrapbookPage([], collected)
assert.deepEqual(sfAddScrapbookPage(collection, collected), collection)
assert.deepEqual(sfReadScrapbook(JSON.stringify(collection)), collection)
assert.deepEqual(
  sfReadScrapbook([{ ...collected, identity: 'unknown' }, ...collection]),
  collection,
)
assert.ok(gameSaveBySlug('superfamous')?.keys.includes(SF_SCRAPBOOK_KEY))
assert.equal(
  new Set(Object.values(SF_SCRAPBOOK_ENDINGS).map((entry) => entry.art)).size,
  5,
)
assert.ok(Object.values(SF_SCRAPBOOK_ENDINGS).every((entry) => entry.art))
const migrated = sfReadCollection(JSON.stringify(collection))
assert.ok(migrated.characters.includes(collected.identity))
assert.ok(migrated.characters.includes(collected.villains[0]!))
assert.deepEqual(migrated.endings, ['city-lost'])
let discoveries = migrated
for (let i = 0; i < 41; i++)
  discoveries = sfCollectPage(discoveries, {
    ...collected,
    id: 'city:' + (1000 + i) + ':' + collected.identity,
    ending: 'city-saved',
  })
assert.equal(discoveries.pages.length, 40)
assert.ok(!discoveries.pages.some((page) => page.id === collected.id))
assert.ok(discoveries.endings.includes('city-lost'))
assert.deepEqual(sfReadCollection(JSON.stringify(discoveries)), discoveries)
assert.deepEqual(sfCollectPage(discoveries, discoveries.pages[0]!), discoveries)
assert.deepEqual(
  sfReadCollection({
    version: 2,
    characters: ['unknown'],
    endings: ['unknown'],
    pages: [],
  }).characters,
  [],
)
console.log(
  'Superfamous scrapbook: outcome, deduplication, validation and save registration OK',
)

// Older saves and Legacy v1 remain on their original scoring. Newly created
// Standard/online city journals select edition nine at their creation boundary.
const scoringOld = sfNewCityGame(
  712,
  ['alien-fire', 'magic-air'],
  undefined,
  {},
  8,
)
const scoringNew = sfNewCityGame(
  712,
  ['alien-fire', 'magic-air'],
  undefined,
  {},
  9,
)
assert.equal(scoringOld.match.rules.finaleAccounting, undefined)
assert.equal(scoringNew.match.rules.finaleAccounting, 'recent')
assert.equal(sfCityView(scoringOld, null).villain.recentContribution, undefined)
assert.deepEqual(
  sfCityView(scoringNew, null).villain.recentContribution,
  [0, 0],
)
assert.equal(sfCityView(scoringNew, null).villain.recentTarget, 4)
console.log(
  'Superfamous edition-nine scoring with historical edition preservation: OK',
)
