/**
 * deepheart/t-036 (Silas, 2026-12-07 PT): monsters are the main loop. A
 * defeated monster adds its trophy card to the victor's deck; the score is the
 * renown on every trophy owned at the end (hand, deck, draw, discard). Fights
 * resolve by numbers, with no partial damage, failed attacks or wounds, and no
 * experience. Upgrades cost gold and a buy, or come free as a monster prize.
 */
import assert from 'node:assert/strict'
import { dungeonRewardFixture } from './deepheartDungeonFixture'
import {
  deepheartLeaderboardTally,
  rankDeepheartLeaderboard,
} from '../../server/utils/deepheartLeaderboard'
import type { OnlineMatch } from '../../server/utils/onlineMatchService'
import {
  COMPETITIVE_CREW_CONTENT,
  COMPETITIVE_CURRENT_CONTENT,
  DEEPHEART_CREW_COMPETITIVE_RULES as crew,
  DEEPHEART_CURRENT_COMPETITIVE_RULES as rules,
  DEEPHEART_V6_COMPETITIVE_RULES as v6,
  UPGRADE_GOLD,
  competitiveRulesFor,
  deckRenown,
  type DelveCommand,
  type DelveState,
} from '../deepheart/deckbuilding/competitiveDelve'
import {
  COMPETITIVE_FAMILIES,
  DELVE_FAMILIES,
  DELVE_MONSTERS,
  DELVE_TROPHIES,
  TROPHY_FAMILIES,
  trophyFamilyId,
} from '../deepheart/deckbuilding/delveCatalog'
import {
  DECK_ZONES,
  deckEngine,
  deckSize,
} from '../deepheart/deckbuilding/deckEngine'
import {
  V6_CARDS,
  V6_CREW,
  V6_DECK_CAP,
  V6_DUNGEON,
  V6_ENCOUNTERS,
  V6_MAGIC_ITEMS,
  V6_MERCHANT,
  V6_STAPLES,
} from '../deepheart/deckbuilding/v6Catalog'
import {
  playV6CrewCard,
  v6Deck,
  v6Delver,
  V6_CLASSES,
} from '../deepheart/deckbuilding/v6Crew'
import { deepheartArtSrc } from '../deepheart/renderedArt'
import {
  applyHumanCommand,
  applyNextCpuCommand,
  createMatch,
  replayMatch,
  type MatchConfig,
} from '../multiplayer/match'

// The v6 content is separate from the active v5 engine until integration.
assert.equal(V6_CREW.length, 50)
assert.equal(new Set(V6_CREW.map((delver) => delver.id)).size, 50)
assert.equal(V6_MERCHANT.length, 20)
assert.equal(V6_MAGIC_ITEMS.length, 8)
assert.equal(V6_DECK_CAP, 15)
assert.equal(new Set(V6_CARDS.map((card) => card.id)).size, V6_CARDS.length)
const v6Ids = new Set(V6_CARDS.map((card) => card.id))
for (const crewClass of Object.keys(V6_STAPLES)) {
  assert.ok(
    V6_CREW.filter((delver) => delver.crewClass === crewClass).length >= 4,
  )
}
for (const delver of V6_CREW) {
  assert.equal(delver.starter.length, 3)
  assert.ok(delver.starter.every((id) => v6Ids.has(id)))
  assert.ok(delver.passive.amount > 0)
}
for (const card of V6_CARDS) {
  assert.ok(deepheartArtSrc(card.artKey), card.id + ' art')
  assert.ok(card.effects.length || card.magic, card.id + ' effect')
  assert.ok(card.cost >= 0 && card.renown >= 0 && card.burnGold >= 0)
}
for (const layer of V6_DUNGEON) {
  assert.equal(layer.pileCount, 3)
  assert.equal(layer.monsters.filter((monster) => monster.boss).length, 1)
  assert.ok(
    layer.monsters.every(
      (monster) => monster.strength > 0 && monster.renown > 0,
    ),
  )
  assert.ok(layer.monsters.every((monster) => deepheartArtSrc(monster.artKey)))
  assert.equal(layer.encounters.length, V6_ENCOUNTERS.length)
}
for (const encounter of V6_ENCOUNTERS) {
  assert.ok(deepheartArtSrc(encounter.artKey), encounter.id + ' art')
  assert.equal(encounter.guard, encounter.legacyGuard - 1)
  assert.ok(encounter.guard > 0)
}
assert.deepEqual(
  V6_DUNGEON.map(
    (layer) => layer.monsters.find((entry) => entry.boss)!.strength,
  ),
  [8, 11, 14],
)

for (const seats of [2, 3, 4]) {
  const config: MatchConfig = {
    id: 'v6-draft-' + seats,
    game: v6.game,
    rulesVersion: v6.rulesVersion,
    contentVersion: v6.contentVersion,
    seed: 912 + seats,
    seats: Array.from({ length: seats }, (_, i) => ({
      id: 'p' + i,
      kind: 'cpu' as const,
    })),
  }
  let state = v6.create(config)
  assert.deepEqual(state, v6.create(config))
  assert.equal(state.combatTuning, true)
  for (const entry of state.monsters) {
    assert.equal(
      entry.hp,
      V6_DUNGEON[0]!.monsters.find((enemy) => enemy.id === entry.id)!.strength,
    )
  }
  const allOffers = state.players.flatMap((player) =>
    Object.values(v6.playerView(state, player.id).classDraft!.offers).flat(),
  )
  assert.equal(new Set(allOffers).size, allOffers.length)
  for (const player of state.players) {
    const view = v6.playerView(state, player.id)
    for (const crewClass of V6_CLASSES) {
      const offers = view.classDraft!.offers[crewClass]
      assert.ok(offers.length >= 1 && offers.length <= 4)
      assert.ok(offers.every((id) => v6Delver(id).crewClass === crewClass))
    }
    assert.ok(!JSON.stringify(view).includes('classOffers'))
  }
  while (state.draft) {
    const actor = v6.activeSeats(state)[0]!
    const legal = v6.legalActions(state, actor)
    const view = v6.playerView(state, actor)
    assert.ok(legal.length)
    assert.ok(
      legal.every(
        (action) => action.type === 'hero' && view.heroes.includes(action.id),
      ),
    )
    state = v6.apply(state, actor, v6.cpuChoice(view, legal))
  }
  assert.equal(
    new Set(state.players.flatMap((player) => player.crew!)).size,
    4 * seats,
  )
  for (const player of state.players) {
    assert.equal(
      new Set(player.crew!.map((id) => v6Delver(id).crewClass)).size,
      4,
    )
    assert.equal(deckSize(player.deck!), 12)
    assert.equal(player.deck!.zones.hand.length, 5)
    assert.ok(
      player.crew!.every((id) =>
        DECK_ZONES.flatMap((zone) => player.deck!.zones[zone]).some(
          (card) => card.family === v6Delver(id).signature.id,
        ),
      ),
    )
    let deck = player.deck!
    for (let i = 0; i < 3; i++) deck = v6Deck.gain(deck, 'coin')
    assert.equal(deckSize(deck), V6_DECK_CAP)
    assert.throws(() => v6Deck.gain(deck, 'coin'), /capacity/)
  }
  assert.equal(state.market.length, 5)
  const openingMarket = state.market.map((id) =>
    V6_MERCHANT.find((card) => card.id === id),
  )
  assert.ok(openingMarket.some((card) => card?.kind === 'coin'))
  assert.ok(
    openingMarket.some((card) => card?.kind === 'gear' && card.cost <= 3),
  )
  assert.ok(openingMarket.filter((card) => card?.kind === 'gear').length >= 2)
  assert.equal(new Set(state.market).size, 5)
  assert.ok(
    state.market.every((id) =>
      [...V6_MERCHANT, ...V6_MAGIC_ITEMS].some((card) => card.id === id),
    ),
  )
  assert.equal(v6.playerView(state, 'p0').market.length, 7)
  assert.equal(state.dungeonLayers?.length, 3)
  for (const [index, piles] of state.dungeonLayers!.entries()) {
    assert.equal(piles.length, 3)
    const boss = V6_DUNGEON[index]!.monsters.find((enemy) => enemy.boss)!
    const pile = piles.find((cards) => cards.includes(boss.id))!
    assert.ok(pile.indexOf(boss.id) >= Math.floor(pile.length / 2))
    const cards = piles.flat()
    const encounters = cards.filter((id) => id.startsWith('encounter:'))
    const monsters = cards.filter((id) => !id.startsWith('encounter:'))
    assert.equal(cards.length, seats + 4)
    assert.equal(new Set(cards).size, cards.length)
    assert.equal(encounters.length, 2)
    assert.equal(monsters.length, seats + 2)
    assert.ok(
      encounters.every((id) =>
        V6_ENCOUNTERS.some((encounter) => id === 'encounter:' + encounter.id),
      ),
    )
    assert.ok(
      monsters.every((id) =>
        V6_DUNGEON[index]!.monsters.some((enemy) => enemy.id === id),
      ),
    )
    assert.ok(piles.every((cards) => cards.length > 0))
    assert.ok(piles.some((cards) => !cards[0]!.startsWith('encounter:')))
  }
  assert.deepEqual(v6.create(config).dungeonLayers, state.dungeonLayers)
  assert.notDeepEqual(
    v6.create({ ...config, seed: config.seed + 1 }).dungeonLayers,
    state.dungeonLayers,
  )
  assert.ok(
    !JSON.stringify(v6.playerView(state, 'p0')).includes('dungeonLayers'),
  )
  let turns = 0
  while (!v6.terminalResult(state)) {
    const actor = v6.activeSeats(state)[0]!
    const legal = v6.legalActions(state, actor)
    assert.ok(!legal.some((move) => move.type === 'advance'))
    state = v6.apply(
      state,
      actor,
      v6.cpuChoice(v6.playerView(state, actor), legal),
    )
    assert.ok(++turns < 3000)
  }
  assert.equal(competitiveRulesFor(config), v6)
  assert.equal(v6.playerView(state, 'p0').classDraft, null)
  const terminal = v6.terminalResult(state)!
  const details = v6.playerView(state, 'p0').resultDetails!
  for (const score of terminal.scores) {
    const detail = details.crews.find((entry) => entry.id === score.id)!
    assert.equal(
      score.score,
      detail.layers.reduce((sum, layer) => sum + layer.renown, 0) +
        detail.bossRenown +
        detail.gearRenown +
        detail.magicRenown,
    )
  }
  // Exercise each separate scoring bucket with a deterministic terminal fixture.
  const terminalFixture = structuredClone(state)
  terminalFixture.players[0]!.deck = v6Deck.create('p0', 43, [
    'v6-old-buckler',
    'v6-magic-dawn-beacon',
    trophyFamilyId('warden'),
  ])
  const breakdown = v6
    .playerView(terminalFixture, 'p0')
    .resultDetails!.crews.find((entry) => entry.id === 'p0')!
  assert.equal(breakdown.gearRenown, 2)
  assert.equal(breakdown.magicRenown, 3)
  assert.ok(breakdown.bossRenown > 0)
  assert.equal(
    v6
      .terminalResult(terminalFixture)!
      .scores.find((score) => score.id === 'p0')!.score,
    breakdown.gearRenown + breakdown.magicRenown + breakdown.bossRenown,
  )
}

{
  let deck = v6Deck.create('passive', 12, ['v6-blade', 'v6-blade'])
  deck = playV6CrewCard(deck, deck.zones.hand[0]!.id, ['brannoc'])
  assert.equal(deck.attack, 4)
  assert.equal(deck.actions, 1, 'v6 weapons do not consume actions')
  deck = playV6CrewCard(deck, deck.zones.hand[0]!.id, ['brannoc'])
  assert.equal(deck.attack, 7, 'crew passive triggers only on first weapon')
  deck = v6Deck.endTurn(v6Deck.advance(v6Deck.advance(deck)))
  deck = playV6CrewCard(deck, deck.zones.hand[0]!.id, ['brannoc'])
  assert.equal(deck.attack, 4, 'crew passive resets each turn')
}

{
  let deck = v6Deck.create('merchant', 31, [
    'v6-purse',
    'v6-blade',
    'v6-old-buckler',
  ])
  deck = v6Deck.reward(deck, 0, 3)
  deck = v6Deck.buy(deck, 'v6-purse')
  assert.equal(deck.buys, 0)
  assert.equal(deck.gold, 1)
  assert.throws(() => v6Deck.buy(deck, 'v6-blade'), /Cannot buy/)
  const blade = deck.zones.hand.find((card) => card.family === 'v6-blade')!
  deck = v6Deck.play(deck, blade.id)
  deck = v6Deck.fight(deck, 3, 0)
  assert.equal(deck.attack, 0)
  const gear = deck.zones.hand.find((card) => card.family === 'v6-old-buckler')!
  assert.equal(deckRenown(deck), 2)
  deck = v6Deck.remove(deck, gear.id)
  assert.equal(deckRenown(deck), 0)
  assert.equal(deckSize(deck), 3)
  deck = v6Deck.endTurn(deck)
  assert.equal(deck.buys, 1)
}

{
  let deck = v6Deck.create('spell', 16, [
    'v6-ash-oracle',
    'v6-blade',
    'v6-purse',
    'v6-rune-scribe',
    'wound',
  ])
  const play = (family: string) => {
    const card = deck.zones.hand.find((entry) => entry.family === family)!
    deck = playV6CrewCard(deck, card.id, [])
  }
  play('v6-ash-oracle')
  assert.equal(deck.spellRepeat, 1)
  play('v6-blade')
  assert.equal(deck.attack, 6, 'double the printed weapon attack once')
  assert.equal(deck.spellRepeat, 0)
  play('v6-purse')
  assert.equal(deck.gold, 2, 'no second repeat')
  play('v6-rune-scribe')
  assert.equal(deck.spellTrash, 1)
  const curse = deck.zones.hand.find((card) => card.family === 'wound')!
  deck = v6Deck.spellTrash(deck, curse.id)
  assert.equal(deck.gold, 2, 'spell trash costs no gold')
  assert.equal(deckSize(deck), 4)
  assert.equal(deck.spellTrash, 0)
  assert.throws(() => v6Deck.spellTrash(deck, curse.id), /No spell trash/)
  deck = v6Deck.endTurn(deck)
  assert.equal(deck.spellRepeat, 0)
  assert.equal(deck.spellTrash, 0)
}
{
  let deck = v6Deck.create('expire', 3, ['v6-ash-oracle', 'v6-blade'])
  deck = playV6CrewCard(
    deck,
    deck.zones.hand.find((card) => card.family === 'v6-ash-oracle')!.id,
    [],
  )
  deck = v6Deck.endTurn(deck)
  assert.equal(deck.spellRepeat, 0, 'unused charge expires')
}

{
  const config: MatchConfig = {
    id: 'dungeon-reward-acceptance',
    game: v6.game,
    rulesVersion: v6.rulesVersion,
    contentVersion: v6.contentVersion,
    seed: 72,
    seats: [
      { id: 'p0', kind: 'cpu' },
      { id: 'p1', kind: 'cpu' },
    ],
  }
  let state = dungeonRewardFixture(config)
  const actor = v6.activeSeats(state)[0]!
  const enemy = state.monsters[0]!
  const rival = state.players.find((player) => player.id !== actor)!.id
  const move = (command: DelveCommand) => {
    state = v6.apply(state, actor, command)
  }
  assert.equal(state.depth, 1)
  move({ type: 'fight', id: enemy.id })
  assert.equal(
    state.depth,
    2,
    'exhausting the final pile opens the next layer immediately',
  )
  const offer = v6.playerView(state, actor).own!.magicOffer
  assert.equal(new Set(offer).size, 2)
  assert.equal(v6.playerView(state, rival).own!.magicOffer.length, 0)
  assert.ok(
    !v6.legalActions(state, actor).some((action) => action.type === 'end'),
  )
  assert.throws(
    () => v6.apply(state, actor, { type: 'magic', id: 'forged' }),
    /Illegal/,
  )
  const selected = offer[0]!
  const before = deckRenown(
    state.players.find((player) => player.id === actor)!.deck,
  )
  move({ type: 'magic', id: selected })
  assert.equal(v6.playerView(state, actor).own!.magicOffer.length, 0)
  assert.equal(
    deckRenown(state.players.find((player) => player.id === actor)!.deck),
    before + V6_MAGIC_ITEMS.find((item) => item.id === selected)!.renown,
  )

  // All eight relics have observable effects, not just final-score text.
  const relicState = dungeonRewardFixture(config)
  const owner = relicState.players.find((player) => player.id === actor)!
  owner.deck = v6Deck.create(actor, 71, [
    ...V6_MAGIC_ITEMS.map((item) => item.id),
    'v6-blade',
    'v6-blade',
    'v6-blade',
  ])
  const next = v6.apply(relicState, actor, { type: 'end' })
  const updated = next.players.find((player) => player.id === actor)!
  assert.equal(updated.deck!.actions, 2)
  assert.equal(updated.deck!.buys, 2)
  assert.equal(updated.deck!.guard, 3)
  assert.equal(updated.deck!.gold, 1)
  assert.equal(updated.deck!.attack, 2)
  assert.equal(updated.deck!.zones.hand.length, 6)
  assert.equal(updated.freeTrash, 1)

  // A full deck can retire an owned card outside the hand, even without gold.
  state = dungeonRewardFixture(config)
  const capped = state.players.find((player) => player.id === actor)!
  capped.deck = v6Deck.create(actor, 5, Array(15).fill('v6-blade'))
  capped.deck = v6Deck.grant(capped.deck, [
    { resource: 'gold', amount: 3 },
    { resource: 'attack', amount: enemy.hp },
  ])
  const buried = capped.deck.zones.draw[0]!
  const legacyCap = structuredClone(state)
  delete legacyCap.capacityTuning
  const legacyRetired = v6.apply(legacyCap, actor, {
    type: 'trash',
    id: buried.id,
  })
  assert.equal(
    legacyRetired.players.find((player) => player.id === actor)!.deck!.gold,
    2,
  )
  capped.deck.gold = 0
  const noGoldLegacy = structuredClone(state)
  delete noGoldLegacy.capacityTuning
  assert.throws(() =>
    v6.apply(noGoldLegacy, actor, { type: 'trash', id: buried.id }),
  )
  assert.equal(v6.playerView(state, actor).own!.trashGoldCost, 0)
  assert.ok(
    !v6.legalActions(state, actor).some((action) => action.type === 'fight'),
  )
  move({ type: 'trash', id: buried.id })
  const freed = state.players.find((player) => player.id === actor)!.deck!
  assert.equal(deckSize(freed), 14)
  assert.equal(freed.gold, 0)
  assert.equal(v6.playerView(state, actor).own!.trashGoldCost, 1)
  assert.ok(freed.zones.removed.some((card) => card.id === buried.id))
  assert.ok(
    !v6.legalActions(state, actor).some((action) => action.type === 'trash'),
  )
  move({ type: 'fight', id: enemy.id })
  assert.equal(
    deckSize(state.players.find((player) => player.id === actor)!.deck!),
    15,
  )
  assert.ok(
    !v6.legalActions(state, actor).some((action) => action.type === 'trash'),
    'refilling to capacity does not reset ordinary retirement',
  )

  // A full deck can use an already-earned spell trash to make room for a prize.
  state = dungeonRewardFixture(config)
  const full = state.players.find((player) => player.id === actor)!
  full.deck = v6Deck.create(actor, 5, Array(14).fill('v6-blade'))
  full.deck = v6Deck.grant(full.deck, [
    { resource: 'attack', amount: enemy.hp },
  ])
  full.deck.spellTrash = 1
  move({ type: 'fight', id: enemy.id })
  assert.equal(
    deckSize(state.players.find((player) => player.id === actor)!.deck!),
    15,
  )
  assert.ok(
    !v6.legalActions(state, actor).some((action) => action.type === 'magic'),
  )
  const trash = v6
    .legalActions(state, actor)
    .find((action) => action.type === 'spell-trash')!
  assert.ok(trash)
  move(trash)
  const reward = v6
    .legalActions(state, actor)
    .find((action) => action.type === 'magic')!
  assert.ok(reward)
  move(reward)
  assert.equal(
    deckSize(state.players.find((player) => player.id === actor)!.deck!),
    15,
  )
}

// Leaderboards count only server-terminal records with matching membership.
{
  const config: MatchConfig = {
    id: 'leaderboard-fixture',
    game: v6.game,
    rulesVersion: v6.rulesVersion,
    contentVersion: v6.contentVersion,
    seed: 72,
    seats: [
      { id: 'p0', kind: 'human', userId: 1 },
      { id: 'p1', kind: 'human', userId: 2 },
    ],
  }
  const state = dungeonRewardFixture(config)
  state.finished = true
  state.players[0]!.deck = v6Deck.create('p0', 1, [trophyFamilyId('warden')])
  state.players[1]!.deck = v6Deck.create('p1', 2, ['v6-purse'])
  const match: OnlineMatch = {
    version: 1,
    id: config.id,
    game: config.game,
    owner: 1,
    config,
    accepted: [1, 2],
    status: 'finished',
    record: { config, state, revision: 0, events: [] },
    resignedSeat: null,
  }
  const totals: Parameters<typeof deepheartLeaderboardTally>[0] = new Map()
  deepheartLeaderboardTally(totals, match, new Set([1, 2]))
  deepheartLeaderboardTally(
    totals,
    { ...match, status: 'resigned' },
    new Set([1, 2]),
  )
  deepheartLeaderboardTally(totals, match, new Set())
  const names = new Map([
    [1, 'Winner'],
    [2, 'Rival'],
  ])
  const ranked = rankDeepheartLeaderboard(totals, names, 'wins', 0, 20)
  assert.deepEqual(
    ranked.data.map((row) => [
      row.username,
      row.wins,
      row.losses,
      row.bestRenown,
    ]),
    [
      ['Winner', 1, 0, 3],
      ['Rival', 0, 1, 0],
    ],
  )
  assert.equal(ranked.data[0]!.winRate, 1)
  assert.equal(ranked.data[1]!.winRate, 0)
  assert.ok(ranked.data.every((row) => !('id' in row)))
  assert.equal(
    rankDeepheartLeaderboard(totals, new Map([[2, 'Rival']]), 'winRate', 0, 20)
      .total,
    1,
  )
  assert.equal(
    rankDeepheartLeaderboard(totals, names, 'bestRenown', 1, 1).data[0]!.rank,
    2,
  )
}

// Encounter costs must match the visible board and spend only the revised guard.
{
  const config: MatchConfig = {
    id: 'combat-cost-fixture',
    game: v6.game,
    rulesVersion: v6.rulesVersion,
    contentVersion: v6.contentVersion,
    seed: 81,
    seats: [
      { id: 'p0', kind: 'cpu' },
      { id: 'p1', kind: 'cpu' },
    ],
  }
  const state = dungeonRewardFixture(config)
  const actor = v6.activeSeats(state)[0]!
  const player = state.players.find((entry) => entry.id === actor)!
  state.dungeonLayers![0] = [['encounter:cache'], [], []]
  state.monsters = []
  state.rooms = ['encounter:cache']
  player.deck = { ...player.deck!, guard: 1, gold: 0 }
  assert.equal(v6.playerView(state, actor).rooms[0]!.guard, 1)
  const command = { type: 'room', id: 'encounter:cache' } as const
  const legacy = structuredClone(state)
  delete legacy.combatTuning
  assert.equal(v6.playerView(legacy, actor).rooms[0]!.guard, 2)
  assert.ok(
    !v6.legalActions(legacy, actor).some((entry) => entry.type === 'room'),
  )
  assert.ok(
    v6.legalActions(state, actor).some((entry) => entry.type === 'room'),
  )
  const next = v6.apply(state, actor, command)
  const deck = next.players.find((entry) => entry.id === actor)!.deck!
  assert.equal(deck.guard, 0)
  assert.equal(deck.gold, 2)
  assert.equal(next.depth, 2)
  for (const entry of next.monsters) {
    assert.equal(
      entry.hp,
      V6_DUNGEON[1]!.monsters.find((enemy) => enemy.id === entry.id)!.strength,
    )
  }
}

// Access tuning: a room accepts guard first, then gold for the shortfall.
// A trailing crew receives a one-gold gear discount, not free renown.
{
  const config: MatchConfig = {
    id: 'access-tuning-fixture',
    game: v6.game,
    rulesVersion: v6.rulesVersion,
    contentVersion: v6.contentVersion,
    seed: 109,
    seats: [
      { id: 'p0', kind: 'cpu' },
      { id: 'p1', kind: 'cpu' },
    ],
  }
  const state = dungeonRewardFixture(config)
  const actor = v6.activeSeats(state)[0]!
  const player = state.players.find((entry) => entry.id === actor)!
  const rival = state.players.find((entry) => entry.id !== actor)!
  player.deck = v6Deck.create(actor, 1, ['v6-blade', 'v6-purse'])
  rival.deck = v6Deck.create(rival.id, 2, ['v6-old-buckler', 'v6-blade'])
  state.dungeonLayers![0] = [['encounter:library'], [], []]
  state.monsters = []
  state.rooms = ['encounter:library']
  state.market = ['v6-old-buckler']
  state.stock['v6-old-buckler'] = 2
  const explore = { type: 'room', id: 'encounter:library' } as const
  const buy = { type: 'buy', id: 'v6-old-buckler' } as const
  player.deck = { ...player.deck, guard: 1, gold: 0 }
  assert.throws(() => v6.apply(state, actor, explore))
  player.deck.gold = 1
  const oldExchange = structuredClone(state)
  delete oldExchange.resourceTuning
  assert.throws(() => v6.apply(oldExchange, actor, explore))
  const affordable = v6.apply(state, actor, explore)
  const paid = affordable.players.find((entry) => entry.id === actor)!
  assert.equal(paid.deck!.gold, 0)
  assert.equal(paid.deck!.guard, 0)
  delete state.resourceTuning
  assert.equal(v6.playerView(state, actor).market[0]!.cost, 1)
  assert.equal(v6.playerView(state, rival.id).market[0]!.cost, 2)
  const bought = v6.apply(state, actor, buy)
  assert.equal(
    bought.players.find((entry) => entry.id === actor)!.deck!.gold,
    0,
  )
  assert.equal(bought.stock[buy.id], 1)
  assert.equal(v6.playerView(bought, actor).market[0]!.cost, 2)
  player.deck.gold = 2
  const legacy = structuredClone(state)
  delete legacy.accessTuning
  assert.equal(v6.playerView(legacy, actor).market[0]!.cost, 2)
  assert.throws(() => v6.apply(legacy, actor, explore))
  const explored = v6.apply(state, actor, explore)
  const after = explored.players.find((entry) => entry.id === actor)!
  assert.equal(after.deck!.guard, 0)
  assert.equal(after.deck!.gold, 0)
  assert.equal(after.upgrades, (player.upgrades ?? 0) + 1)
  assert.equal(explored.depth, 2)
}

// A trailing crew can invest in finite non-gear stock without changing
// basic prices, gear discounts, ties, or already-issued match rules.
{
  const config: MatchConfig = {
    id: 'pursuit-tuning-fixture',
    game: v6.game,
    rulesVersion: v6.rulesVersion,
    contentVersion: v6.contentVersion,
    seed: 111,
    seats: [
      { id: 'p0', kind: 'cpu' },
      { id: 'p1', kind: 'cpu' },
    ],
  }
  const state = dungeonRewardFixture(config)
  const actor = v6.activeSeats(state)[0]!
  const player = state.players.find((entry) => entry.id === actor)!
  const rival = state.players.find((entry) => entry.id !== actor)!
  player.deck = v6Deck.create(actor, 1, ['v6-blade', 'v6-purse'])
  player.deck.gold = 2
  rival.deck = v6Deck.create(rival.id, 2, ['v6-old-buckler', 'v6-blade'])
  state.market = ['v6-cleave', 'v6-old-buckler']
  state.stock['v6-cleave'] = 2
  state.stock['v6-old-buckler'] = 2
  const buy = { type: 'buy', id: 'v6-cleave' } as const
  assert.equal(v6.playerView(state, actor).market[0]!.cost, 3)
  assert.throws(() => v6.apply(state, actor, buy))
  rival.deck = v6Deck.create(rival.id, 2, ['v6-old-buckler', 'v6-old-buckler'])
  const view = v6.playerView(state, actor)
  assert.equal(view.market[0]!.cost, 2)
  assert.equal(view.market[1]!.cost, 1)
  assert.equal(view.market.find((item) => item.id === 'v6-purse')!.cost, 2)
  assert.equal(v6.playerView(state, rival.id).market[0]!.cost, 3)
  const legacy = structuredClone(state)
  delete legacy.pursuitTuning
  assert.equal(v6.playerView(legacy, actor).market[0]!.cost, 3)
  assert.throws(() => v6.apply(legacy, actor, buy))
  const bought = v6.apply(state, actor, buy)
  const purchasedDeck = bought.players.find(
    (entry) => entry.id === actor,
  )!.deck!
  assert.equal(purchasedDeck.gold, 0)
  assert.equal(bought.stock[buy.id], 1)
  assert.equal(deckRenown(purchasedDeck), 0)
  rival.deck = v6Deck.create(rival.id, 2, ['v6-blade'])
  assert.equal(v6.playerView(state, actor).market[0]!.cost, 3)
}

// Catch-up supplies are granted once on entering a trailing crew's turn,
// not for ordinary actions, and never change renown or older saved matches.
{
  const config: MatchConfig = {
    id: 'pursuit-supply-fixture',
    game: v6.game,
    rulesVersion: v6.rulesVersion,
    contentVersion: v6.contentVersion,
    seed: 112,
    seats: [
      { id: 'p0', kind: 'cpu' },
      { id: 'p1', kind: 'cpu' },
    ],
  }
  const state = dungeonRewardFixture(config)
  const actor = v6.activeSeats(state)[0]!
  const player = state.players.find((entry) => entry.id === actor)!
  const rival = state.players.find((entry) => entry.id !== actor)!
  player.deck = v6Deck.create(actor, 1, [
    'v6-old-buckler',
    'v6-old-buckler',
    'v6-old-buckler',
  ])
  rival.deck = v6Deck.create(rival.id, 2, ['v6-blade', 'v6-purse'])
  const legacy = structuredClone(state)
  delete legacy.pursuitSupplyTuning
  const old = v6.apply(legacy, actor, { type: 'end' })
  const next = v6.apply(state, actor, { type: 'end' })
  assert.equal(v6.activeSeats(next)[0], rival.id)
  const oldView = v6.playerView(old, rival.id).own!
  const view = v6.playerView(next, rival.id).own!
  assert.equal(view.gold, oldView.gold + 2)
  assert.equal(view.guard, oldView.guard + 2)
  assert.equal(view.pursuitSupply, true)
  assert.equal(oldView.pursuitSupply, undefined)
  assert.equal(deckRenown(next.players.find((p) => p.id === rival.id)!.deck), 0)
  const blade = view.hand.find((card) => card.family === 'v6-blade')!
  const play = v6
    .legalActions(next, rival.id)
    .find((move) => move.type === 'play' && move.id === blade.id)!
  assert.ok(play)
  const played = v6.playerView(v6.apply(next, rival.id, play), rival.id).own!
  const oldPlayed = v6.playerView(v6.apply(old, rival.id, play), rival.id).own!
  assert.equal(played.gold, oldPlayed.gold + 2)
  assert.equal(played.guard, oldPlayed.guard + 2)
  player.deck = v6Deck.create(actor, 1, ['v6-old-buckler'])
  const close = v6.apply(state, actor, { type: 'end' })
  assert.equal(v6.playerView(close, rival.id).own!.pursuitSupply, false)
  player.deck = v6Deck.create(actor, 1, ['v6-blade'])
  const tied = v6.apply(state, actor, { type: 'end' })
  assert.equal(v6.playerView(tied, rival.id).own!.pursuitSupply, false)
}

// The house CPU gathers playable resources before committing to combat or
// shopping, and values gear's actual renown rather than its sticker price.
{
  const config: MatchConfig = {
    id: 'cpu-tactics-fixture',
    game: v6.game,
    rulesVersion: v6.rulesVersion,
    contentVersion: v6.contentVersion,
    seed: 113,
    seats: [
      { id: 'p0', kind: 'cpu' },
      { id: 'p1', kind: 'cpu' },
    ],
  }
  const state = dungeonRewardFixture(config)
  const actor = v6.activeSeats(state)[0]!
  const player = state.players.find((entry) => entry.id === actor)!
  player.deck = v6Deck.create(actor, 1, ['v6-blade', 'v6-purse'])
  player.deck = v6Deck.grant(player.deck, [
    { resource: 'attack', amount: state.monsters[0]!.hp },
    { resource: 'gold', amount: 6 },
  ])
  state.market = ['v6-old-buckler', 'v6-ember-strike']
  state.stock['v6-old-buckler'] = 2
  state.stock['v6-ember-strike'] = 2
  const legal = v6.legalActions(state, actor)
  assert.ok(legal.some((move) => move.type === 'fight'))
  assert.equal(v6.cpuChoice(v6.playerView(state, actor), legal).type, 'play')
  state.round = 8
  const purchases = legal.filter((move) => move.type === 'buy')
  assert.ok(
    purchases.some(
      (move) => move.type === 'buy' && move.id === 'v6-ember-strike',
    ),
  )
  assert.deepEqual(v6.cpuChoice(v6.playerView(state, actor), purchases), {
    type: 'buy',
    id: 'v6-old-buckler',
  })
}

// Tactics tuning makes guard useful in combat and rewards owned gear.
{
  const config: MatchConfig = {
    id: 'tactics-tuning-fixture',
    game: v6.game,
    rulesVersion: v6.rulesVersion,
    contentVersion: v6.contentVersion,
    seed: 110,
    seats: [
      { id: 'p0', kind: 'cpu' },
      { id: 'p1', kind: 'cpu' },
    ],
  }
  const state = dungeonRewardFixture(config)
  const actor = v6.activeSeats(state)[0]!
  const player = state.players.find((entry) => entry.id === actor)!
  const target = state.monsters[0]!
  player.deck = v6Deck.create(actor, 1, ['v6-blade', 'v6-purse'])
  player.deck = { ...player.deck, attack: target.hp - 1, guard: 0, gold: 4 }
  const fight = { type: 'fight', id: target.id } as const
  assert.throws(() => v6.apply(state, actor, fight))
  player.deck.guard = 1
  const oldExchange = structuredClone(state)
  delete oldExchange.resourceTuning
  assert.throws(() => v6.apply(oldExchange, actor, fight))
  const affordable = v6.apply(state, actor, fight)
  const paid = affordable.players.find((entry) => entry.id === actor)!.deck!
  assert.equal(paid.attack, 0)
  assert.equal(paid.guard, 0)
  delete state.resourceTuning
  player.deck.guard = 2
  const legacy = structuredClone(state)
  delete legacy.tacticsTuning
  assert.throws(() => v6.apply(legacy, actor, fight))
  const fought = v6.apply(state, actor, fight)
  const spent = fought.players.find((entry) => entry.id === actor)!.deck!
  assert.equal(spent.attack, 0)
  assert.equal(spent.guard, 0)
  state.market = ['v6-old-buckler']
  state.stock['v6-old-buckler'] = 2
  const buy = { type: 'buy', id: 'v6-old-buckler' } as const
  assert.equal(v6.playerView(state, actor).market[0]!.renownBonus, 3)
  const oldMarket = structuredClone(state)
  delete oldMarket.gearMarketTuning
  const oldPurchase = v6.apply(oldMarket, actor, buy)
  assert.equal(
    deckRenown(oldPurchase.players.find((entry) => entry.id === actor)!.deck),
    4,
  )
  assert.equal(v6.playerView(oldMarket, actor).market[0]!.renownBonus, 2)
  const bought = v6.apply(state, actor, buy)
  const deck = bought.players.find((entry) => entry.id === actor)!.deck!
  const gear = deck.zones.discard.find((card) => card.family === buy.id)!
  assert.equal(gear.renownBonus, 3)
  assert.equal(deckRenown(deck), 5)
  assert.equal(deckRenown(v6Deck.remove(deck, gear.id)), 0)
  bought.finished = true
  assert.equal(
    v6
      .playerView(bought, actor)
      .resultDetails!.crews.find((entry) => entry.id === actor)!.gearRenown,
    5,
  )
}

// Refresh at a layer boundary, offer the trailing crew first access,
// preserve finite stock, and release priority on a purchase or end turn.
{
  const config: MatchConfig = {
    id: 'merchant-priority-fixture',
    game: v6.game,
    rulesVersion: v6.rulesVersion,
    contentVersion: v6.contentVersion,
    seed: 91,
    seats: [
      { id: 'p0', kind: 'cpu' },
      { id: 'p1', kind: 'cpu' },
    ],
  }
  const state = dungeonRewardFixture(config)
  const actor = v6.activeSeats(state)[0]!
  const leading = state.players.find((entry) => entry.id === actor)!
  const trailing = state.players.find((entry) => entry.id !== actor)!
  leading.deck = v6Deck.create(actor, 1, ['v6-old-buckler', 'v6-blade'])
  leading.deck = v6Deck.grant(leading.deck, [
    { resource: 'attack', amount: state.monsters[0]!.hp },
    { resource: 'gold', amount: 9 },
  ])
  trailing.deck = v6Deck.create(trailing.id, 2, ['v6-blade', 'v6-purse'])
  trailing.deck = v6Deck.grant(trailing.deck, [{ resource: 'gold', amount: 9 }])
  const priorStock = structuredClone(state.stock)
  const id = state.monsters[0]!.id
  let next = v6.apply(state, actor, { type: 'fight', id })
  assert.equal(next.depth, 2)
  assert.equal(next.merchantPriority, trailing.id)
  assert.equal(v6.playerView(next, actor).merchantPriority, trailing.id)
  assert.deepEqual(next.stock, priorStock)
  assert.equal(
    new Set([...next.market, ...next.marketQueue]).size,
    next.market.length + next.marketQueue.length,
  )
  assert.ok(next.market.every((item) => next.stock[item]! > 0))
  const gearIds = new Set(
    V6_MERCHANT.filter((card) => card.kind === 'gear').map((card) => card.id),
  )
  assert.ok(next.market.filter((item) => gearIds.has(item)).length >= 2)
  assert.equal(next.market.length, 5)
  assert.equal(
    new Set([...next.market, ...next.marketQueue]).size,
    Object.keys(priorStock).length,
  )
  next = v6.apply(next, actor, { type: 'decline-magic' })
  assert.ok(
    !v6
      .legalActions(next, actor)
      .some((move) => move.type === 'buy' && next.market.includes(move.id)),
  )
  assert.ok(
    v6
      .legalActions(next, actor)
      .some((move) => move.type === 'buy' && move.id === 'v6-purse'),
  )
  next = v6.apply(next, actor, { type: 'end' })
  assert.equal(v6.activeSeats(next)[0], trailing.id)
  const buy = v6
    .legalActions(next, trailing.id)
    .find((move) => move.type === 'buy' && next.market.includes(move.id))
  assert.ok(buy)
  const afterBuy = v6.apply(next, trailing.id, buy)
  assert.equal(afterBuy.merchantPriority, undefined)
  assert.equal(
    v6.apply(next, trailing.id, { type: 'end' }).merchantPriority,
    undefined,
  )
  const legacy = structuredClone(state)
  delete legacy.catchUpMarket
  const old = v6.apply(legacy, actor, { type: 'fight', id })
  assert.equal(old.merchantPriority, undefined)
  assert.deepEqual(old.market, state.market)
}

// A played Wildcard card unlocks exactly one claim OR steal each turn.
{
  const config: MatchConfig = {
    id: 'wildcard-fixture',
    game: v6.game,
    rulesVersion: v6.rulesVersion,
    contentVersion: v6.contentVersion,
    seed: 102,
    seats: [
      { id: 'p0', kind: 'cpu' },
      { id: 'p1', kind: 'cpu' },
    ],
  }
  let state = dungeonRewardFixture(config)
  const actor = v6.activeSeats(state)[0]!
  const owner = state.players.find((entry) => entry.id === actor)!
  const rival = state.players.find((entry) => entry.id !== actor)!
  const target = state.monsters[0]!
  owner.deck = v6Deck.create(actor, 1, [V6_STAPLES.wildcard.id, 'v6-blade'])
  rival.deck = v6Deck.create(rival.id, 2, ['v6-blade', 'v6-purse'])
  rival.deck = v6Deck.grant(rival.deck, [
    { resource: 'gold', amount: 1 },
    { resource: 'attack', amount: target.hp },
  ])
  assert.ok(
    !v6
      .legalActions(state, actor)
      .some((move) => move.type === 'claim-monster'),
  )
  const scout = owner.deck.zones.hand.find(
    (card) => card.family === V6_STAPLES.wildcard.id,
  )!
  state = v6.apply(state, actor, { type: 'play', id: scout.id })
  const claim = { type: 'claim-monster', id: target.id } as const
  const steal = { type: 'steal-gold', id: rival.id } as const
  assert.ok(
    v6.legalActions(state, actor).some((move) => move.type === claim.type),
  )
  const stolen = v6.apply(state, actor, steal)
  assert.equal(
    stolen.players.find((entry) => entry.id === rival.id)!.deck!.gold,
    0,
  )
  assert.equal(
    stolen.players.find((entry) => entry.id === actor)!.deck!.gold,
    state.players.find((entry) => entry.id === actor)!.deck!.gold + 1,
  )
  assert.throws(() => v6.apply(stolen, actor, claim))
  const legacy = structuredClone(state)
  delete legacy.wildcardInteraction
  assert.throws(() => v6.apply(legacy, actor, claim))
  state = v6.apply(state, actor, claim)
  assert.equal(v6.playerView(state, actor).monsters[0]!.hp, target.hp)
  assert.equal(v6.playerView(state, rival.id).monsters[0]!.hp, target.hp + 2)
  assert.throws(() => v6.apply(state, actor, steal))
  state = v6.apply(state, actor, { type: 'end' })
  assert.equal(v6.activeSeats(state)[0], rival.id)
  assert.ok(
    !v6.legalActions(state, rival.id).some((move) => move.type === 'fight'),
  )
  const empowered = structuredClone(state)
  const other = empowered.players.find((entry) => entry.id === rival.id)!
  other.deck = v6Deck.grant(other.deck!, [{ resource: 'attack', amount: 2 }])
  const defeated = v6.apply(empowered, rival.id, {
    type: 'fight',
    id: target.id,
  })
  assert.equal(
    defeated.players.find((entry) => entry.id === rival.id)!.deck!.attack,
    0,
  )
  assert.equal(defeated.monsterClaims?.[target.id], undefined)
  state = v6.apply(state, rival.id, { type: 'end' })
  assert.equal(state.monsterClaims?.[target.id], undefined)
  assert.equal(v6.playerView(state, rival.id).monsters[0]!.hp, target.hp)
}

// Ripening only credits a monster exposed for a complete round.
{
  const config: MatchConfig = {
    id: 'ripening-fixture',
    game: v6.game,
    rulesVersion: v6.rulesVersion,
    contentVersion: v6.contentVersion,
    seed: 72,
    seats: [
      { id: 'p0', kind: 'cpu' },
      { id: 'p1', kind: 'cpu' },
    ],
  }
  let state = dungeonRewardFixture(config)
  const id = state.monsters[0]!.id
  const base = DELVE_TROPHIES.find((entry) => entry.monster === id)!.renown
  state.ripening = { [id]: 0 }
  for (let round = 1; round <= 3; round++) {
    for (let seat = 0; seat < 2; seat++) {
      const actor = v6.activeSeats(state)[0]!
      state = v6.apply(state, actor, { type: 'end' })
    }
    assert.equal(state.ripening![id], Math.min(round, 2))
  }
  const actor = v6.activeSeats(state)[0]!
  const owner = state.players.find((player) => player.id === actor)!
  owner.deck = v6Deck.grant(owner.deck!, [
    { resource: 'attack', amount: state.monsters[0]!.hp },
  ])
  assert.equal(v6.playerView(state, actor).monsters[0]!.renown, base + 2)
  const before = deckRenown(owner.deck)
  state = v6.apply(state, actor, { type: 'fight', id })
  const after = state.players.find((player) => player.id === actor)!.deck!
  const gained = after.zones.discard.find(
    (card) => card.family === trophyFamilyId(id),
  )!
  assert.equal(gained.renownBonus, 2)
  assert.equal(deckRenown(after), before + base + 2)
  assert.equal(
    v6.playerView(state, actor).players.find((player) => player.id === actor)!
      .publicTrophies[0]!.renown,
    base + 2,
  )
  assert.equal(
    v6.publicActionRecap!(state, {
      revision: 1,
      seatId: actor,
      requestId: 'ripened',
      command: { type: 'fight', id },
    })!.renown,
    base + 2,
  )
  const terminal = { ...state, finished: true }
  assert.equal(
    v6
      .playerView(terminal, actor)
      .resultDetails!.crews.find((entry) => entry.id === actor)!.bossRenown,
    base + 2,
  )
  assert.equal(deckRenown(v6Deck.remove(after, gained.id)), before)
  assert.ok(
    state.monsters.every(
      (monster) =>
        v6
          .playerView(state, actor)
          .monsters.find((entry) => entry.id === monster.id)!.renown ===
        DELVE_TROPHIES.find((entry) => entry.monster === monster.id)!.renown,
    ),
  )
}

const engine = deckEngine(COMPETITIVE_FAMILIES)

// Catalog: one trophy per monster, each worth renown and each doing something.
assert.equal(rules.contentVersion, 'delve-competitive-5')
assert.equal(COMPETITIVE_CURRENT_CONTENT, rules.contentVersion)
assert.equal(TROPHY_FAMILIES.length, DELVE_MONSTERS.length)
assert.equal(
  COMPETITIVE_FAMILIES.length,
  DELVE_FAMILIES.length + DELVE_MONSTERS.length,
)
for (const trophy of DELVE_TROPHIES) {
  const monster = DELVE_MONSTERS.find((entry) => entry.id === trophy.monster)!
  assert.ok(trophy.renown > 0, trophy.id)
  assert.ok(trophy.effects.length > 0, trophy.id + ' is not dead in hand')
  assert.ok(deepheartArtSrc(trophy.artKey), trophy.id + ' art')
  if (monster.boss) {
    assert.ok(trophy.prize, trophy.id + ' boss awards an upgrade')
    assert.ok(trophy.renown > monster.depth, trophy.id + ' boss renown')
  } else assert.equal(trophy.renown, monster.depth, trophy.id)
}
assert.deepEqual(
  DELVE_TROPHIES.filter((t) => t.renown >= 5).map((t) => t.monster),
  ['brine', 'king'],
)
for (const family of TROPHY_FAMILIES) assert.equal(family.kind, 'trophy')

// Engine: trophies play free, like treasure, and never upgrade.
{
  let deck = engine.create('p0', 9, ['strike', 'trophy-rats'])
  assert.equal(deck.zones.hand.length, 2)
  const trophyCard = deck.zones.hand.find((c) => c.family === 'trophy-rats')!
  deck = engine.play(deck, trophyCard.id)
  assert.equal(deck.actions, 1, 'trophies cost no action')
  assert.equal(deck.attack, 2)
  deck = engine.advance(engine.advance(deck))
  assert.throws(() => engine.upgrade(deck, trophyCard.id, { gold: 0, buys: 0 }))
  const strike = deck.zones.hand.find((c) => c.family === 'strike')!
  assert.throws(() => engine.upgrade(deck, strike.id, { gold: 3, buys: 1 }))
}

const config = (seed: number, seats = 2): MatchConfig => ({
  id: 'trophy-' + seed,
  game: rules.game,
  rulesVersion: rules.rulesVersion,
  contentVersion: rules.contentVersion,
  seed,
  seats: Array.from({ length: seats }, (_, i) => ({
    id: 'p' + i,
    kind: 'cpu' as const,
  })),
})
function drafted(seed: number, seats = 2) {
  let state = rules.create(config(seed, seats))
  while (state.draft) {
    const actor = rules.activeSeats(state)[0]!
    state = rules.apply(
      state,
      actor,
      rules.cpuChoice(
        rules.playerView(state, actor),
        rules.legalActions(state, actor),
      ),
    )
  }
  return state
}
const cards = (state: DelveState, seat: number) =>
  DECK_ZONES.filter((zone) => zone !== 'removed').flatMap(
    (zone) => state.players[seat]!.deck!.zones[zone],
  )

// Fights: offered only when attack meets strength; then the monster falls.
{
  const state = drafted(3)
  const seat = state.order[state.turn]!
  const actor = state.players[seat]!.id
  const fightState = structuredClone(state)
  const player = fightState.players[seat]!
  player.deck = { ...player.deck!, phase: 'fight', attack: 6, guard: 0 }
  fightState.monsters = [
    { id: 'rats', hp: 4 },
    { id: 'skeleton', hp: 6 },
    { id: 'warden', hp: 12 },
  ]
  fightState.monsterQueue = ['slime']
  const fights = rules
    .legalActions(fightState, actor)
    .filter((a) => a.type === 'fight')
    .map((a) => (a as { id: string }).id)
  assert.deepEqual(fights, ['rats', 'skeleton'], 'warden needs 12 attack')
  const before = deckSize(player.deck!)
  const after = rules.apply(fightState, actor, { type: 'fight', id: 'rats' })
  const winner = after.players[seat]!
  assert.equal(winner.deck!.phase, 'fight', 'leftover attack can fight again')
  assert.equal(winner.deck!.attack, 2)
  assert.equal(deckSize(winner.deck!), before + 1)
  assert.ok(
    winner.deck!.zones.discard.some((c) => c.family === trophyFamilyId('rats')),
  )
  assert.ok(!after.monsters.some((m) => m.id === 'rats'))
  assert.ok(
    after.monsters.some((m) => m.id === 'slime'),
    'refilled',
  )
  assert.equal(winner.wounds, 0)
  assert.equal(winner.earnedXp, 0)
  assert.equal(winner.deck!.xp, 0)
  assert.equal(deckRenown(winner.deck), deckRenown(player.deck) + 1)
  assert.ok(
    !rules.legalActions(after, actor).some((a) => a.type === 'fight'),
    'two attack fights nothing',
  )

  // A boss kill awards renown and a free upgrade prize.
  player.deck = { ...player.deck!, attack: 12 }
  const bossed = rules.apply(fightState, actor, { type: 'fight', id: 'warden' })
  assert.equal(bossed.players[seat]!.upgrades, 1)
  assert.equal(deckRenown(bossed.players[seat]!.deck), 3)
  const buying = structuredClone(bossed)
  buying.players[seat]!.deck = {
    ...buying.players[seat]!.deck!,
    phase: 'buy',
    gold: 0,
    buys: 0,
  }
  const upgrades = rules
    .legalActions(buying, actor)
    .filter((a) => a.type === 'evolve') as { type: 'evolve'; id: string }[]
  assert.ok(upgrades.length > 0, 'prize upgrade needs no gold or buy')
  const upgraded = rules.apply(buying, actor, upgrades[0]!)
  assert.equal(upgraded.players[seat]!.upgrades, 0)
  assert.equal(
    cards(upgraded, seat).find((c) => c.id === upgrades[0]!.id)!.tier,
    2,
  )
  assert.ok(
    !upgrades.some((u) =>
      cards(buying, seat).some(
        (c) => c.id === u.id && c.family.startsWith('trophy-'),
      ),
    ),
  )

  // Without a prize, an upgrade costs gold and a buy.
  const paid = structuredClone(upgraded)
  paid.players[seat]!.deck = {
    ...paid.players[seat]!.deck!,
    gold: UPGRADE_GOLD[1] - 1,
    buys: 1,
  }
  assert.ok(!rules.legalActions(paid, actor).some((a) => a.type === 'evolve'))
  paid.players[seat]!.deck!.gold = UPGRADE_GOLD[1]
  const target = rules
    .legalActions(paid, actor)
    .find(
      (a) =>
        a.type === 'evolve' &&
        cards(paid, seat).find((c) => c.id === a.id)!.tier === 1,
    ) as { type: 'evolve'; id: string }
  const spent = rules.apply(paid, actor, target)
  assert.equal(spent.players[seat]!.deck!.gold, 0)
  assert.equal(spent.players[seat]!.deck!.buys, 0)
}

// Simulations: every game finishes and replays, cards are conserved, the
// score is the trophy renown, and fighting beats buying alone.
type Policy = 'cpu' | 'buyer' | 'brute'
function play(seed: number, policies: Policy[]) {
  const cfg = config(seed, policies.length)
  let state = rules.create(cfg)
  let fights = 0
  let ends = 0
  const events: DelveCommand[] = []
  while (!rules.terminalResult(state)) {
    const actor = rules.activeSeats(state)[0]!
    const policy = policies[Number(actor.slice(1))]!
    const legal = rules
      .legalActions(state, actor)
      .filter((a) =>
        policy === 'buyer'
          ? a.type !== 'fight' && a.type !== 'room'
          : policy === 'brute'
            ? a.type !== 'buy' && a.type !== 'evolve'
            : true,
      )
    const command = rules.cpuChoice(rules.playerView(state, actor), legal)
    if (command.type === 'fight') fights++
    if (command.type === 'end') ends++
    events.push(command)
    const sizes = state.players.map((p) => (p.deck ? deckSize(p.deck) : 0))
    const next = rules.apply(state, actor, command)
    next.players.forEach((p, i) => {
      if (!p.deck) return
      engine.assertValid(p.deck)
      const grew = command.type === 'buy' || command.type === 'fight' ? 1 : 0
      if (sizes[i] && p.id === actor)
        assert.equal(deckSize(p.deck), sizes[i]! + grew)
      assert.equal(p.wounds, 0)
      assert.equal(p.earnedXp, 0)
      assert.equal(p.deck.xp, 0)
      assert.ok(!cards(next, i).some((c) => c.family === 'wound'))
    })
    state = next
    assert.ok(events.length < 3000)
  }
  const result = rules.terminalResult(state)!
  for (const score of result.scores) {
    const player = state.players.find((p) => p.id === score.id)!
    assert.equal(score.score, deckRenown(player.deck))
    assert.equal(score.renown, score.score)
  }
  return { result, fights, ends, state, cfg }
}

let simulated = 0
for (let seed = 1; seed <= 24; seed++) {
  const seats = 2 + (seed % 3)
  const { result, state, cfg } = play(seed * 101, Array(seats).fill('cpu'))
  assert.ok(state.finished)
  assert.ok(result.scores.some((s) => s.score > 0))
  // The same seats through the match layer replay to the same record.
  const hosted: MatchConfig = {
    ...cfg,
    seats: cfg.seats.map((seat, i) =>
      i ? seat : { id: seat.id, kind: 'human' as const, userId: 1 },
    ),
  }
  let record = createMatch(hosted, rules)
  while (!rules.terminalResult(record.state)) {
    const actor = rules.activeSeats(record.state)[0]!
    const next =
      actor === 'p0'
        ? applyHumanCommand(record, rules, 1, {
            matchId: hosted.id,
            game: hosted.game,
            expectedRevision: record.revision,
            requestId: 'trophy-' + record.revision,
            command: rules.cpuChoice(
              rules.playerView(record.state, actor),
              rules.legalActions(record.state, actor),
            ),
          })
        : applyNextCpuCommand(record, rules)
    assert.ok(next?.ok)
    record = next.record
  }
  assert.deepEqual(record.state, state)
  assert.deepEqual(replayMatch(hosted, rules, record.events), record)
  simulated++
}

let fighterWins = 0
let bruteWins = 0
let fights = 0
let ends = 0
const GAMES = 40
for (let seed = 1; seed <= GAMES; seed++) {
  const order: Policy[] = seed % 2 ? ['cpu', 'buyer'] : ['buyer', 'cpu']
  const vsBuyer = play(seed * 13, order)
  const cpuSeat = 'p' + order.indexOf('cpu')
  if (
    vsBuyer.result.winners.length === 1 &&
    vsBuyer.result.winners[0] === cpuSeat
  )
    fighterWins++
  const brutes: Policy[] = seed % 2 ? ['cpu', 'brute'] : ['brute', 'cpu']
  const vsBrute = play(seed * 17, brutes)
  if (vsBrute.result.winners.includes('p' + brutes.indexOf('cpu'))) bruteWins++
  const even = play(seed * 19, ['cpu', 'cpu'])
  fights += even.fights
  ends += even.ends
}
assert.ok(
  fighterWins >= GAMES * 0.9,
  'fighting outscores buying alone: ' + fighterWins + '/' + GAMES,
)
assert.ok(
  bruteWins >= GAMES * 0.6,
  'buying and upgrading still matter: ' + bruteWins + '/' + GAMES,
)
assert.ok(fights / ends >= 0.3, 'monsters are the main loop')

// Older content keeps its own rules: crew-of-two (delve-competitive-4)
// still scores loot + XP - wounds and replays unchanged.
assert.equal(
  competitiveRulesFor({
    ...config(1),
    contentVersion: COMPETITIVE_CREW_CONTENT,
  }),
  crew,
)
{
  const cfg = { ...config(5), contentVersion: COMPETITIVE_CREW_CONTENT }
  let state = crew.create(cfg)
  assert.equal(state.trophies, undefined)
  while (!crew.terminalResult(state)) {
    const actor = crew.activeSeats(state)[0]!
    state = crew.apply(
      state,
      actor,
      crew.cpuChoice(
        crew.playerView(state, actor),
        crew.legalActions(state, actor),
      ),
    )
  }
  for (const score of crew.terminalResult(state)!.scores) {
    assert.equal(score.score, score.loot + score.earnedXp - score.wounds)
    assert.equal(score.renown, undefined)
  }
}

console.log(
  `Deepheart trophies: ${DELVE_TROPHIES.length} trophy cards, ${simulated} renown matches replayed, fighters beat buyers ${fighterWins}/${GAMES}, builders beat brutes ${bruteWins}/${GAMES}, ${(fights / ends).toFixed(2)} fights per turn; delve-competitive-4 legacy verified.`,
)
