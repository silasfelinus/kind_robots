import type {
  MatchConfig,
  MatchRules,
  MatchEvent,
  PublicActionRecap,
} from '../../multiplayer/match'
import {
  deckEngine,
  deckSize,
  EVOLUTION_COST,
  MAX_DECK_SIZE,
  MAX_RESOURCE,
  type DeckState,
} from './deckEngine'
import {
  DELVE_CONTENT_VERSION,
  COMPETITIVE_DELVE_HEROES,
  CREW_DELVERS,
  CREW_SIZE,
  DELVE_HEROES,
  DELVE_MARKET,
  EXPANDED_DELVE_MARKET,
  COMPETITIVE_DELVE_MONSTERS,
  DELVE_MONSTERS,
  DELVE_ROOMS,
  DELVE_TROPHIES,
  COMPETITIVE_FAMILIES,
  EXPANDED_DELVE_ROOMS,
  trophyFamilyId,
  trophyRenown,
  trophyCardRenown,
} from './delveCatalog'

import {
  V6_CONTENT_VERSION,
  V6_DECK_CAP,
  V6_MERCHANT,
  V6_MAGIC_ITEMS,
  V6_DUNGEON,
  V6_STAPLES,
} from './v6Catalog'
import {
  seedDungeon,
  dungeonFront,
  encounterFor,
  type DungeonLayer,
} from './v6Dungeon'
import {
  availableCrew,
  dealClassOffers,
  playV6CrewCard,
  v6Deck,
  v6Delver,
  v6Starter,
  V6_CLASSES,
  V6_BASIC_SHOP,
  v6Card,
  V6_PLAYABLE_FAMILIES,
  type ClassOffers,
} from './v6Crew'

const deck = deckEngine(COMPETITIVE_FAMILIES)
const ROUNDS = 9
export const COMPETITIVE_EXPANDED_CONTENT = 'delve-competitive-2'
/** Expanded market and rooms, one hero per seat (kept replayable). */
export const COMPETITIVE_MARKET_CONTENT = 'delve-competitive-3'
/** Crew of two: each seat drafts two delvers whose five cards form the deck. */
export const COMPETITIVE_CREW_CONTENT = 'delve-competitive-4'
/**
 * Trophies and renown (deepheart/t-036, Silas 2026-12-07 PT): a defeated
 * monster adds its trophy card to the victor's deck; the score is the renown
 * on every trophy owned at the end. Fights resolve by numbers (attack meets
 * the monster's strength, or the fight is not offered), there are no wounds
 * and no experience, and upgrades cost gold or come free as a prize.
 */
export const COMPETITIVE_CURRENT_CONTENT = 'delve-competitive-5'
/** Paid upgrade price in gold, by the card's current tier (plus one buy). */
export const UPGRADE_GOLD = EVOLUTION_COST
const CREW_CONTENTS = [
  COMPETITIVE_CREW_CONTENT,
  COMPETITIVE_CURRENT_CONTENT,
  V6_CONTENT_VERSION,
]
const MARKET_CONTENTS = [COMPETITIVE_MARKET_CONTENT, ...CREW_CONTENTS]
const EXPANDED_CONTENTS = [COMPETITIVE_EXPANDED_CONTENT, ...MARKET_CONTENTS]
type Player = {
  id: string
  hero: string | null
  crew?: string[]
  deck: DeckState | null
  loot: number
  earnedXp: number
  wounds: number
  evolved: boolean
  /** Free upgrades won as prizes (trophy content only). */
  upgrades?: number
  trashedThisTurn?: boolean
  freeTrash?: number
  magicOffer?: string[]
  magicPrice?: number
  mirrored?: boolean
  wildcardUsed?: boolean
  pursuitSupply?: true
}
type Monster = { id: string; hp: number }
export type DelveCommand =
  | { type: 'hero' | 'play' | 'fight' | 'room' | 'buy' | 'evolve'; id: string }
  | { type: 'trash' | 'burn' | 'magic'; id: string }
  | { type: 'decline-magic' }
  | { type: 'spell-trash' | 'claim-monster' | 'steal-gold'; id: string }
  | { type: 'advance' | 'end' }
export interface DelveState {
  expandedContent?: true
  expandedMarket?: true
  crewDraft?: true
  trophies?: true
  classOffers?: ClassOffers[]
  dungeonLayers?: DungeonLayer[]
  dungeonEmpty?: boolean
  /** Bonuses for monsters that were face-up at the start of this round. */
  ripening?: Record<string, number>
  /** New v6 previews use the revised combat costs; old snapshots do not. */
  combatTuning?: true
  /** At each new layer, the trailing crew gets first choice of refreshed stock. */
  catchUpMarket?: true
  merchantPriority?: string
  /** First rival turn after a claim pays two extra attack. */
  wildcardInteraction?: true
  /** New previews permit gold-backed exploration and trailing gear discounts. */
  accessTuning?: true
  /** New previews trade guard for missing attack and award stronger gear renown. */
  tacticsTuning?: true
  /** New previews maintain a viable finite-stock gear market. */
  gearMarketTuning?: true
  /** New v6 previews use more accessible resource exchanges. */
  resourceTuning?: true
  /** New previews permit one free ordinary retirement at the deck cap. */
  capacityTuning?: true
  /** A crew at least four renown behind can buy finite non-gear stock more cheaply. */
  pursuitTuning?: true
  /** New previews give trailing crews flexible supplies at turn start. */
  pursuitSupplyTuning?: true
  monsterClaims?: Record<string, string>
  draftPick?: number
  rng: number
  round: number
  turn: number
  order: number[]
  depth: number
  finished: boolean
  draft: boolean
  players: Player[]
  heroes: string[]
  market: string[]
  marketQueue: string[]
  stock: Record<string, number>
  monsters: Monster[]
  monsterQueue: string[]
  rooms: string[]
  roomQueue: string[]
  finalBossDefeated: boolean
}
function random(state: DelveState, limit: number) {
  let t = (state.rng = (state.rng + 0x6d2b79f5) | 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * limit)
}
function shuffle(state: DelveState, values: string[]) {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(state, i + 1)
    const saved = result[i]!
    result[i] = result[j]!
    result[j] = saved
  }
  return result
}
const monster = (id: string) => DELVE_MONSTERS.find((entry) => entry.id === id)!
const room = (id: string) =>
  EXPANDED_DELVE_ROOMS.find((entry) => entry.id === id)!
const family = (id: string) =>
  V6_PLAYABLE_FAMILIES.find((entry) => entry.id === id)!
const crewDelver = (id: string) =>
  CREW_DELVERS.find((entry) => entry.id === id)!
const trophy = (monsterId: string) =>
  DELVE_TROPHIES.find((entry) => entry.monster === monsterId)!
const kindOf = (familyId: string) =>
  V6_PLAYABLE_FAMILIES.find((entry) => entry.id === familyId)!.kind
/** Rooms ask for at least one guard, so none is free to walk into. */
const roomGuard = (id: string) => Math.max(1, room(id).guard)
const ownedCards = (cards: DeckState) => [
  ...cards.zones.hand,
  ...cards.zones.played,
  ...cards.zones.discard,
  ...cards.zones.draw,
]
/** Renown counts every trophy owned: hand, deck (draw), discard and played. */
export function deckRenown(cards: DeckState | null): number {
  return cards
    ? ownedCards(cards).reduce(
        (sum, card) =>
          sum + trophyCardRenown(card) + (v6Card(card.family)?.renown ?? 0),
        0,
      )
    : 0
}
function upgradeCost(player: Player, tier: 1 | 2) {
  return (player.upgrades ?? 0) > 0
    ? { gold: 0, buys: 0 }
    : { gold: UPGRADE_GOLD[tier], buys: 1 }
}
/** Snake draft: seats pick 0..n-1, then n-1..0, so the last seat picks twice in a row. */
function draftSeat(pick: number, seats: number) {
  return pick < seats ? pick : 2 * seats - 1 - pick
}
const active = (state: DelveState) => state.players[state.order[state.turn]!]!
function fillMarket(state: DelveState) {
  while (state.market.length < 5 && state.marketQueue.length) {
    const gearSlots = state.market.filter(
      (id) => v6Card(id)?.kind === 'gear',
    ).length
    const nextGear =
      state.gearMarketTuning && gearSlots < 2
        ? state.marketQueue.findIndex(
            (id) => v6Card(id)?.kind === 'gear' && (state.stock[id] ?? 0) > 0,
          )
        : -1
    // Reserve up to two of five slots for remaining finite gear stock.
    // Preserve seeded ordering within each category and never replenish stock.
    state.market.push(state.marketQueue.splice(Math.max(0, nextGear), 1)[0]!)
  }
}
/** Trophy content measures a monster by its trophy strength. */
const strength = (state: DelveState, id: string) =>
  state.combatTuning
    ? (V6_DUNGEON[state.depth - 1]?.monsters.find((entry) => entry.id === id)
        ?.strength ?? trophy(id).strength)
    : state.trophies
      ? trophy(id).strength
      : monster(id).hp

function encounterGuard(state: DelveState, id: string) {
  const encounter = encounterFor(id)
  return encounter
    ? state.combatTuning
      ? encounter.guard
      : encounter.legacyGuard
    : roomGuard(id)
}
function trashGold(state: DelveState, cards: DeckState) {
  return state.capacityTuning && deckSize(cards) >= V6_DECK_CAP ? 0 : 1
}
function roomGold(state: DelveState, id: string, cards: DeckState) {
  return state.accessTuning
    ? Math.max(0, encounterGuard(state, id) - cards.guard) *
        (state.resourceTuning ? 1 : 2)
    : 0
}
function marketCost(state: DelveState, player: Player, id: string) {
  const cost = family(id).cost
  if (!state.accessTuning) return cost
  const score = deckRenown(player.deck)
  const scores = state.players.map((entry) => deckRenown(entry.deck))
  const deficit = Math.max(...scores) - score
  if (score !== Math.min(...scores) || deficit <= 0) return cost
  const gear = v6Card(id)?.kind === 'gear'
  const pursuit =
    state.pursuitTuning && deficit >= 4 && !V6_BASIC_SHOP.includes(id)
  return gear || pursuit ? Math.max(1, cost - 1) : cost
}
function fillMonsters(state: DelveState) {
  while (state.monsters.length < 3 && state.monsterQueue.length) {
    const id = state.monsterQueue.shift()!
    state.monsters.push({ id, hp: strength(state, id) })
  }
}
function refreshDungeon(state: DelveState) {
  const piles = state.dungeonLayers?.[state.depth - 1]
  if (!piles) return
  const fronts = dungeonFront(piles)
  state.monsters = fronts
    .filter((id) => !encounterFor(id))
    .map((id) => ({ id, hp: strength(state, id) }))
  state.rooms = fronts.filter((id) => !!encounterFor(id))
}
function fightStrength(state: DelveState, target: Monster, actor: string) {
  const claimant = state.monsterClaims?.[target.id]
  return target.hp + (claimant && claimant !== actor ? 2 : 0)
}
function combatPayment(
  state: DelveState,
  target: Monster,
  actor: string,
  cards: DeckState,
) {
  const required = fightStrength(state, target, actor)
  const attack = state.tacticsTuning
    ? Math.min(required, cards.attack)
    : required
  const guard = state.tacticsTuning
    ? (required - attack) * (state.resourceTuning ? 1 : 2)
    : 0
  return { attack, guard }
}
function gearBonus(state: DelveState, id: string) {
  return state.tacticsTuning && v6Card(id)?.kind === 'gear'
    ? state.gearMarketTuning
      ? 3
      : 2
    : 0
}
function wildcardReady(state: DelveState, player: Player) {
  if (!state.wildcardInteraction || player.wildcardUsed) return false
  const delver = player.crew
    ?.map(v6Delver)
    .find((entry) => entry.crewClass === 'wildcard')
  return (
    !!delver &&
    !!player.deck?.zones.played.some(
      (card) =>
        card.family === delver.signature.id ||
        card.family === V6_STAPLES.wildcard.id,
    )
  )
}
function monsterRenown(state: DelveState, id: string) {
  return trophy(id).renown + (state.ripening?.[id] ?? 0)
}
function ripenDungeon(state: DelveState) {
  if (!state.ripening) return
  const previous = state.ripening
  state.ripening = Object.fromEntries(
    state.monsters.map(({ id }) => [
      id,
      previous[id] === undefined ? 0 : Math.min(2, previous[id] + 1),
    ]),
  )
}
function refreshV6Market(state: DelveState) {
  if (!state.catchUpMarket) return
  // Shuffle only unsold finite stock, never manufacture cards or replenish
  // depleted stock. Basic purchases remain available throughout.
  state.marketQueue = shuffle(
    state,
    [...new Set([...state.market, ...state.marketQueue])].filter(
      (id) => (state.stock[id] ?? 0) > 0,
    ),
  )
  state.market = []
  fillMarket(state)
  delete state.merchantPriority
  if (!state.market.length) return
  const scores = state.players.map((player) => deckRenown(player.deck))
  const lowest = Math.min(...scores)
  if (scores.every((score) => score === lowest)) return
  // Break a tie among trailing crews in upcoming turn order, starting
  // with the current actor, without changing or granting extra turns.
  const upcoming = [
    ...state.order.slice(state.turn),
    ...state.order.slice(0, state.turn),
  ]
  const first = upcoming.find((index) => scores[index] === lowest)!
  state.merchantPriority = state.players[first]!.id
}
function consumeDungeon(state: DelveState, id: string) {
  const piles = state.dungeonLayers![state.depth - 1]!
  const pile = piles.find((entry) => entry[0] === id)
  if (!pile) throw new Error('Only the face-up dungeon card can be resolved.')
  pile.shift()
  if (state.monsterClaims)
    state.monsterClaims = Object.fromEntries(
      Object.entries(state.monsterClaims).filter(([key]) => key !== id),
    )
  if (piles.every((entry) => !entry.length)) {
    if (state.depth === 3) state.dungeonEmpty = true
    else {
      state.depth++
      refreshV6Market(state)
    }
  }
  refreshDungeon(state)
}
function magicOffer(state: DelveState, player: Player, price: number) {
  player.magicOffer = shuffle(
    state,
    V6_MAGIC_ITEMS.map((item) => item.id),
  ).slice(0, 2)
  player.magicPrice = price
}
function startDepth(state: DelveState) {
  if (state.dungeonLayers) {
    refreshDungeon(state)
    return
  }
  if (!state.classOffers) {
    state.marketQueue = shuffle(
      state,
      (state.expandedMarket ? EXPANDED_DELVE_MARKET : DELVE_MARKET)
        .filter(
          (entry) =>
            entry.depth <= state.depth && (state.stock[entry.id] ?? 0) > 0,
        )
        .map((entry) => entry.id),
    )
    state.market = []
    fillMarket(state)
  }
  const pool = state.expandedContent
    ? DELVE_MONSTERS
    : COMPETITIVE_DELVE_MONSTERS
  const enemies = pool.filter(
    (entry) => entry.depth === state.depth && !entry.boss,
  )
  const boss = pool.find((entry) => entry.depth === state.depth && entry.boss)!
  state.monsterQueue = shuffle(
    state,
    enemies.map((entry) => entry.id),
  )
  state.monsters = [{ id: boss.id, hp: strength(state, boss.id) }]
  fillMonsters(state)
  state.roomQueue = shuffle(
    state,
    (state.expandedMarket ? EXPANDED_DELVE_ROOMS : DELVE_ROOMS).map(
      (entry) => entry.id,
    ),
  )
  state.rooms = state.roomQueue.splice(0, 3)
}
function create(config: MatchConfig): DelveState {
  const ids = config.seats.map((seat) => seat.id)
  if (ids.length < 2 || ids.length > 4 || new Set(ids).size !== ids.length)
    throw new Error('Invalid delve seats.')
  const state: DelveState = {
    ...(EXPANDED_CONTENTS.includes(config.contentVersion)
      ? { expandedContent: true as const }
      : {}),
    ...(MARKET_CONTENTS.includes(config.contentVersion)
      ? { expandedMarket: true as const }
      : {}),
    ...(CREW_CONTENTS.includes(config.contentVersion)
      ? { crewDraft: true as const }
      : {}),
    ...([COMPETITIVE_CURRENT_CONTENT, V6_CONTENT_VERSION].includes(
      config.contentVersion,
    )
      ? { trophies: true as const }
      : {}),
    ...(CREW_CONTENTS.includes(config.contentVersion) ? { draftPick: 0 } : {}),
    rng: config.seed | 0,
    round: 0,
    turn: 0,
    order: ids.map((_, i) => i),
    depth: 1,
    finished: false,
    draft: true,
    players: ids.map((id) => ({
      id,
      hero: null,
      deck: null,
      loot: 0,
      earnedXp: 0,
      wounds: 0,
      evolved: false,
      ...([COMPETITIVE_CURRENT_CONTENT, V6_CONTENT_VERSION].includes(
        config.contentVersion,
      )
        ? { upgrades: 0 }
        : {}),
    })),
    heroes: [],
    market: [],
    marketQueue: [],
    stock: Object.fromEntries(
      (MARKET_CONTENTS.includes(config.contentVersion)
        ? EXPANDED_DELVE_MARKET
        : DELVE_MARKET
      ).map((entry) => [entry.id, 2]),
    ),
    monsters: [],
    monsterQueue: [],
    rooms: [],
    roomQueue: [],
    finalBossDefeated: false,
  }
  if (config.contentVersion === V6_CONTENT_VERSION) {
    state.combatTuning = true
    state.catchUpMarket = true
    state.wildcardInteraction = true
    state.accessTuning = true
    state.tacticsTuning = true
    state.gearMarketTuning = true
    state.resourceTuning = true
    state.capacityTuning = true
    state.pursuitTuning = true
    state.pursuitSupplyTuning = true
    state.monsterClaims = {}
    state.classOffers = dealClassOffers(ids.length, (pool) =>
      shuffle(state, pool),
    )
    state.stock = Object.fromEntries(V6_MERCHANT.map((card) => [card.id, 2]))
    state.marketQueue = shuffle(
      state,
      V6_MERCHANT.map((card) => card.id),
    )
    const rare = shuffle(
      state,
      V6_MAGIC_ITEMS.map((item) => item.id),
    )[0]!
    state.stock[rare] = 1
    state.marketQueue.splice(
      random(state, state.marketQueue.length + 1),
      0,
      rare,
    )
    // A random kingdom still needs viable routes to gold and gear.
    // Keep the remaining slots and later refills seeded within each category.
    const takeMarket = (predicate: (id: string) => boolean) =>
      state.marketQueue.splice(state.marketQueue.findIndex(predicate), 1)[0]!
    const affordableGear = takeMarket(
      (id) => v6Card(id)?.kind === 'gear' && family(id).cost <= 3,
    )
    const gear = takeMarket((id) => v6Card(id)?.kind === 'gear')
    const coin = takeMarket((id) => v6Card(id)?.kind === 'coin')
    state.marketQueue.unshift(affordableGear, gear, coin)
    state.dungeonLayers = seedDungeon(
      (pool) => shuffle(state, pool),
      ids.length,
    )
    fillMarket(state)
    startDepth(state)
    state.ripening = Object.fromEntries(state.monsters.map(({ id }) => [id, 0]))
    return state
  }
  state.heroes = shuffle(
    state,
    (state.crewDraft
      ? CREW_DELVERS
      : state.expandedContent
        ? DELVE_HEROES
        : COMPETITIVE_DELVE_HEROES
    ).map((entry) => entry.id),
  )
  startDepth(state)
  return state
}
function activeSeats(state: DelveState): string[] {
  return state.finished ? [] : [active(state).id]
}
function legalActions(state: DelveState, actor: string): DelveCommand[] {
  if (state.finished || active(state).id !== actor) return []
  const player = active(state)
  if (state.draft) {
    const offers = state.classOffers?.[state.order[state.turn]!]
    const heroes = offers
      ? availableCrew(offers, player.crew ?? [])
      : state.heroes
    return heroes.map((id) => ({ type: 'hero', id }))
  }
  const engine = state.classOffers ? v6Deck : deck
  const capacity = state.classOffers ? V6_DECK_CAP : MAX_DECK_SIZE
  const cards = player.deck!
  if (state.classOffers) {
    const actions: DelveCommand[] = engine
      .playable(cards)
      .map((id) => ({ type: 'play', id }))
    const size = deckSize(cards)
    const trashTargets = size >= capacity ? ownedCards(cards) : cards.zones.hand
    const canTrash =
      size > 1 &&
      ((!player.trashedThisTurn && cards.gold >= trashGold(state, cards)) ||
        (player.freeTrash ?? 0) > 0)
    const trashActions: DelveCommand[] = canTrash
      ? trashTargets.map((card) => ({ type: 'trash', id: card.id }))
      : []
    if (player.magicOffer?.length) {
      const rewards: DelveCommand[] =
        size < capacity && cards.gold >= (player.magicPrice ?? 0)
          ? player.magicOffer.map((id) => ({ type: 'magic', id }))
          : []
      rewards.push(...actions)
      for (const card of cards.zones.hand) {
        if (size > 1 && cards.spellTrash)
          rewards.push({ type: 'spell-trash', id: card.id })
        if (size > 1 && (v6Card(card.family)?.burnGold ?? 0) > 0)
          rewards.push({ type: 'burn', id: card.id })
      }
      return [...rewards, ...trashActions, { type: 'decline-magic' }]
    }
    if (wildcardReady(state, player)) {
      for (const target of state.monsters)
        if (!state.monsterClaims?.[target.id])
          actions.push({ type: 'claim-monster', id: target.id })
      if (cards.gold < MAX_RESOURCE)
        for (const rival of state.players)
          if (rival.id !== actor && (rival.deck?.gold ?? 0) > 0)
            actions.push({ type: 'steal-gold', id: rival.id })
    }
    if (size > 1 && cards.spellTrash)
      for (const card of cards.zones.hand)
        actions.push({ type: 'spell-trash', id: card.id })
    if (size < capacity) {
      for (const entry of state.monsters) {
        const payment = combatPayment(state, entry, actor, cards)
        if (cards.attack >= payment.attack && cards.guard >= payment.guard)
          actions.push({ type: 'fight', id: entry.id })
      }
      if (cards.buys > 0)
        for (const id of [...state.market, ...V6_BASIC_SHOP])
          if (
            cards.gold >= marketCost(state, player, id) &&
            (!state.merchantPriority ||
              state.merchantPriority === actor ||
              V6_BASIC_SHOP.includes(id))
          )
            actions.push({ type: 'buy', id })
    }
    for (const id of state.rooms)
      if (
        cards.guard >= encounterGuard(state, id) ||
        (state.accessTuning && cards.gold >= roomGold(state, id, cards))
      )
        actions.push({ type: 'room', id })
    for (const card of ownedCards(cards)) {
      if (
        card.tier !== 3 &&
        !['trophy', 'curse'].includes(kindOf(card.family))
      ) {
        const cost = upgradeCost(player, card.tier)
        if (cards.gold >= cost.gold && cards.buys >= cost.buys)
          actions.push({ type: 'evolve', id: card.id })
      }
    }
    if (size > 1) {
      for (const card of cards.zones.hand) {
        if ((v6Card(card.family)?.burnGold ?? 0) > 0)
          actions.push({ type: 'burn', id: card.id })
      }
    }
    return [...actions, ...trashActions, { type: 'end' }]
  }
  if (cards.phase === 'play')
    return [
      ...engine
        .playable(cards)
        .map((id): DelveCommand => ({ type: 'play', id })),
      { type: 'advance' },
    ]
  if (cards.phase === 'fight' && state.trophies)
    return [
      ...state.monsters
        .filter(
          (entry) => cards.attack >= entry.hp && deckSize(cards) < capacity,
        )
        .map((entry): DelveCommand => ({ type: 'fight', id: entry.id })),
      ...state.rooms
        .filter((id) => cards.guard >= roomGuard(id))
        .map((id): DelveCommand => ({ type: 'room', id })),
      { type: 'advance' },
    ]
  if (cards.phase === 'fight') {
    return [
      ...state.monsters
        .filter(() => cards.attack > 0)
        .map((entry): DelveCommand => ({ type: 'fight', id: entry.id })),
      ...state.rooms
        .filter((id) => cards.guard >= room(id).guard)
        .map((id): DelveCommand => ({ type: 'room', id })),
      { type: 'advance' },
    ]
  }
  const actions: DelveCommand[] = [{ type: 'end' }]
  if (cards.buys > 0 && deckSize(cards) < capacity)
    for (const id of state.market)
      if (cards.gold >= family(id).cost && (state.stock[id] ?? 0) > 0)
        actions.push({ type: 'buy', id })
  if (state.trophies) {
    for (const card of ownedCards(cards)) {
      if (card.tier === 3 || ['trophy', 'curse'].includes(kindOf(card.family)))
        continue
      const cost = upgradeCost(player, card.tier)
      if (cards.gold >= cost.gold && cards.buys >= cost.buys)
        actions.push({ type: 'evolve', id: card.id })
    }
    return actions
  }
  if (!player.evolved)
    for (const card of [
      ...cards.zones.hand,
      ...cards.zones.played,
      ...cards.zones.discard,
      ...cards.zones.draw,
    ])
      if (
        card.tier !== 3 &&
        card.family !== 'wound' &&
        cards.xp >= EVOLUTION_COST[card.tier]
      )
        actions.push({ type: 'evolve', id: card.id })
  return actions
}
function commandKey(input: unknown): string | null {
  if (!input || typeof input !== 'object') return null
  const value = input as Record<string, unknown>
  if (
    value.type === 'advance' ||
    value.type === 'end' ||
    value.type === 'decline-magic'
  )
    return Object.keys(value).length === 1 ? String(value.type) : null
  return [
    'hero',
    'play',
    'fight',
    'room',
    'buy',
    'evolve',
    'spell-trash',
    'claim-monster',
    'steal-gold',
    'trash',
    'burn',
    'magic',
  ].includes(String(value.type)) &&
    Object.keys(value).length === 2 &&
    typeof value.id === 'string'
    ? JSON.stringify([value.type, value.id])
    : null
}
function award(player: Player, loot: number, xp: number) {
  player.loot += loot
  player.earnedXp += xp
  player.deck = deck.reward(player.deck!, xp, Math.floor(loot / 2))
}
function apply(
  previous: DelveState,
  actor: string,
  input: DelveCommand,
): DelveState {
  const command = legalActions(previous, actor).find(
    (entry) => commandKey(entry) === commandKey(input),
  )
  if (!command) throw new Error('Illegal delve command.')
  const state = structuredClone(previous)
  const player = active(state)
  const engine = state.classOffers ? v6Deck : deck
  if (command.type === 'hero' && state.classOffers) {
    const delver = v6Delver(command.id)
    const crew = (player.crew ??= [])
    crew.push(delver.id)
    player.hero ??= delver.id
    if (crew.length === V6_CLASSES.length)
      player.deck = engine.create(
        player.id,
        random(state, 2147483647),
        v6Starter(crew),
      )
    const pick = (state.draftPick ?? 0) + 1
    state.draftPick = pick
    state.turn = pick % state.players.length
    if (pick === V6_CLASSES.length * state.players.length) {
      state.draft = false
      state.round = 1
    }
    return state
  }
  if (command.type === 'hero' && state.crewDraft) {
    const delver = crewDelver(command.id)
    const crew = (player.crew ??= [])
    crew.push(delver.id)
    player.hero ??= delver.id
    state.heroes = state.heroes.filter((id) => id !== delver.id)
    if (crew.length === CREW_SIZE)
      player.deck = engine.create(
        player.id,
        random(state, 2147483647),
        crew.flatMap((id) => crewDelver(id).starter),
      )
    const pick = (state.draftPick ?? 0) + 1
    state.draftPick = pick
    if (pick === CREW_SIZE * state.players.length) {
      state.turn = 0
      state.draft = false
      state.round = 1
    } else state.turn = draftSeat(pick, state.players.length)
    return state
  }
  if (command.type === 'hero') {
    const hero = DELVE_HEROES.find((entry) => entry.id === command.id)!
    player.hero = hero.id
    player.deck = engine.create(
      player.id,
      random(state, 2147483647),
      hero.starter,
    )
    state.heroes = state.heroes.filter((id) => id !== hero.id)
    if (++state.turn === state.players.length) {
      state.turn = 0
      state.draft = false
      state.round = 1
    }
    return state
  }
  const cards = player.deck!
  if (command.type === 'magic' || command.type === 'decline-magic') {
    if (command.type === 'magic') {
      const next = engine.gain(cards, command.id)
      next.gold -= player.magicPrice ?? 0
      player.deck = next
    }
    delete player.magicOffer
    delete player.magicPrice
    return state
  }
  if (command.type === 'claim-monster' || command.type === 'steal-gold') {
    player.wildcardUsed = true
    if (command.type === 'claim-monster')
      (state.monsterClaims ??= {})[command.id] = actor
    else {
      const rival = state.players.find((entry) => entry.id === command.id)!
      rival.deck!.gold--
      player.deck = engine.reward(cards, 0, 1)
    }
    return state
  }
  if (command.type === 'spell-trash') {
    player.deck = engine.spellTrash(cards, command.id)
    return state
  }
  if (
    state.classOffers &&
    (command.type === 'trash' || command.type === 'burn')
  ) {
    const card = ownedCards(cards).find((entry) => entry.id === command.id)!
    const next = engine.remove(cards, command.id)
    if (command.type === 'trash') {
      if ((player.freeTrash ?? 0) > 0)
        player.freeTrash = (player.freeTrash ?? 0) - 1
      else {
        next.gold -= trashGold(state, cards)
        player.trashedThisTurn = true
      }
      player.deck = next
    } else {
      player.deck = engine.reward(next, 0, v6Card(card.family)!.burnGold)
    }
    return state
  }
  if (state.trophies && command.type === 'fight') {
    // Automatic by numbers: legality already checked attack >= strength.
    const target = state.monsters.find((entry) => entry.id === command.id)!
    const def = monster(target.id)
    const prize = trophy(def.id)
    const payment = combatPayment(state, target, actor, cards)
    let next = engine.fight(cards, payment.attack, payment.guard)
    next = engine.gain(next, trophyFamilyId(def.id))
    const bonus = state.ripening?.[def.id] ?? 0
    if (bonus)
      next.zones.discard[next.zones.discard.length - 1]!.renownBonus = bonus
    const v6Enemy = state.dungeonLayers
      ? V6_DUNGEON[state.depth - 1]?.monsters.find(
          (entry) => entry.id === def.id,
        )
      : undefined
    player.deck = engine.reward(
      next,
      0,
      v6Enemy?.gold ?? Math.floor(def.loot / 2),
    )
    if (prize.prize) player.upgrades = (player.upgrades ?? 0) + 1
    if (state.dungeonLayers) {
      consumeDungeon(state, target.id)
      if (def.boss) magicOffer(state, player, 0)
    } else {
      state.monsters = state.monsters.filter((entry) => entry.id !== target.id)
      fillMonsters(state)
    }
    if (def.id === 'king') state.finalBossDefeated = true
    return state
  }
  if (state.dungeonLayers && command.type === 'room') {
    const encounter = encounterFor(command.id)!
    const guard = encounterGuard(state, command.id)
    const gold = roomGold(state, command.id, cards)
    let next = engine.fight(
      cards,
      0,
      state.accessTuning ? Math.min(cards.guard, guard) : guard,
    )
    next.gold -= gold
    switch (encounter.effect) {
      case 'trash':
        player.freeTrash = (player.freeTrash ?? 0) + 1
        break
      case 'upgrade':
        player.upgrades = (player.upgrades ?? 0) + 1
        break
      case 'buy-magic':
        magicOffer(state, player, 7)
        break
      case 'curse-or-treasure':
        if (deckSize(next) < V6_DECK_CAP)
          next = engine.gain(next, random(state, 2) ? 'v6-purse' : 'wound')
        break
      case 'gold':
        next = engine.reward(next, 0, encounter.gold)
        break
    }
    player.deck = next
    consumeDungeon(state, command.id)
    return state
  }
  if (state.trophies && command.type === 'room') {
    const target = room(command.id)
    const next = engine.fight(cards, 0, roomGuard(target.id))
    player.deck = engine.reward(
      next,
      0,
      target.loot + (target.heal > 0 ? 1 : 0),
    )
    if (target.xp >= 3) player.upgrades = (player.upgrades ?? 0) + 1
    state.rooms = state.rooms.filter((id) => id !== target.id)
    if (state.roomQueue.length) state.rooms.push(state.roomQueue.shift()!)
    return state
  }
  if (state.trophies && command.type === 'evolve') {
    const card = ownedCards(cards).find((entry) => entry.id === command.id)!
    const cost = upgradeCost(player, card.tier as 1 | 2)
    if (!cost.buys) player.upgrades = (player.upgrades ?? 0) - 1
    player.deck = engine.upgrade(cards, command.id, cost)
    return state
  }
  switch (command.type) {
    case 'play':
      player.deck = state.classOffers
        ? playV6CrewCard(cards, command.id, player.crew ?? [])
        : engine.play(cards, command.id)
      if (
        state.dungeonLayers &&
        !player.mirrored &&
        ownedCards(cards).some(
          (card) => v6Card(card.family)?.magic?.effect === 'double-next-weapon',
        )
      ) {
        const played = cards.zones.hand.find((card) => card.id === command.id)!
        if (v6Card(played.family)?.kind === 'weapon') {
          player.deck = engine.grant(player.deck, engine.face(played).effects)
          player.mirrored = true
        }
      }
      break
    case 'advance':
      player.deck = engine.advance(cards)
      break
    case 'fight': {
      const target = state.monsters.find((entry) => entry.id === command.id)!
      const def = monster(target.id)
      target.hp -= Math.max(1, cards.attack - Math.floor(player.wounds / 3))
      player.deck = engine.advance(
        engine.fight(cards, cards.attack, cards.guard),
      )
      if (target.hp <= 0) {
        award(player, def.loot, def.xp)
        state.monsters = state.monsters.filter(
          (entry) => entry.id !== target.id,
        )
        fillMonsters(state)
        if (def.id === 'king') state.finalBossDefeated = true
      } else {
        player.wounds = Math.min(
          9,
          player.wounds + Math.max(0, def.attack - cards.guard),
        )
        award(player, 0, 1)
      }
      break
    }
    case 'room': {
      const target = room(command.id)
      player.deck = engine.advance(engine.fight(cards, 0, target.guard))
      player.wounds = Math.max(0, player.wounds - target.heal)
      award(player, target.loot, target.xp)
      state.rooms = state.rooms.filter((id) => id !== target.id)
      if (state.roomQueue.length) state.rooms.push(state.roomQueue.shift()!)
      break
    }
    case 'buy':
      player.deck = engine.buy(
        cards,
        command.id,
        marketCost(state, player, command.id),
      )
      if (gearBonus(state, command.id))
        player.deck.zones.discard[
          player.deck.zones.discard.length - 1
        ]!.renownBonus = gearBonus(state, command.id)
      if (state.classOffers && V6_BASIC_SHOP.includes(command.id)) break
      if (state.merchantPriority === actor) delete state.merchantPriority
      state.stock[command.id] = state.stock[command.id]! - 1
      if (state.stock[command.id] === 0) {
        state.market = state.market.filter((id) => id !== command.id)
        fillMarket(state)
      }
      break
    case 'evolve':
      player.deck = engine.evolve(cards, command.id)
      player.evolved = true
      break
    case 'end':
      if (state.merchantPriority === actor) delete state.merchantPriority
      if (state.wildcardInteraction) {
        player.wildcardUsed = false
        if (state.monsterClaims)
          state.monsterClaims = Object.fromEntries(
            Object.entries(state.monsterClaims).filter(
              ([, claimant]) => claimant === actor,
            ),
          )
      }
      player.deck = engine.endTurn(cards)
      delete player.pursuitSupply
      player.evolved = false
      if (state.classOffers) {
        player.trashedThisTurn = false
        player.freeTrash = 0
        player.mirrored = false
        for (const card of ownedCards(player.deck)) {
          const magic = v6Card(card.family)?.magic
          if (!magic) continue
          const resources = {
            'draw-at-turn-start': 'draw',
            'extra-buy-at-turn-start': 'buys',
            'guard-at-turn-start': 'guard',
            'gold-at-turn-start': 'gold',
            'action-at-turn-start': 'actions',
            'attack-at-turn-start': 'attack',
          } as const
          if (magic.effect === 'free-trash-per-turn')
            player.freeTrash += magic.amount
          else if (magic.effect !== 'double-next-weapon')
            player.deck = engine.grant(player.deck, [
              { resource: resources[magic.effect], amount: magic.amount },
            ])
        }
      }
      if (++state.turn === state.players.length) {
        state.turn = 0
        if (
          state.round === ROUNDS ||
          state.finalBossDefeated ||
          state.dungeonEmpty
        ) {
          state.finished = true
          break
        }
        state.round++
        ripenDungeon(state)
        state.order.push(state.order.shift()!)
        const depth = Math.ceil(state.round / 3)
        if (!state.dungeonLayers && depth !== state.depth) {
          state.depth = depth
          startDepth(state)
        }
      }
      if (state.pursuitSupplyTuning) {
        const incoming = active(state)
        const scores = state.players.map((entry) => deckRenown(entry.deck))
        const score = deckRenown(incoming.deck)
        if (
          incoming.deck &&
          score === Math.min(...scores) &&
          Math.max(...scores) - score >= 4
        ) {
          incoming.deck = engine.grant(incoming.deck, [
            { resource: 'gold', amount: 2 },
            { resource: 'guard', amount: 2 },
          ])
          incoming.pursuitSupply = true
        }
      }
      break
  }
  return state
}
/** Trophy content scores renown; earlier content kept loot + XP - wounds. */
function playerScore(state: DelveState, player: Player) {
  return state.trophies
    ? deckRenown(player.deck)
    : player.loot + player.earnedXp - player.wounds
}
function terminalResult(state: DelveState) {
  if (!state.finished) return null
  const scores = state.players
    .map((player) => ({
      id: player.id,
      loot: player.loot,
      earnedXp: player.earnedXp,
      wounds: player.wounds,
      ...(state.trophies
        ? {
            renown: deckRenown(player.deck),
            trophies: player.deck
              ? ownedCards(player.deck).filter(
                  (card) => kindOf(card.family) === 'trophy',
                ).length
              : 0,
          }
        : {}),
      score: playerScore(state, player),
    }))
    .sort((a, b) => b.score - a.score)
  return {
    scores,
    winners: scores
      .filter((entry) => entry.score === scores[0]!.score)
      .map((entry) => entry.id),
  }
}
function finishedDelveDetails(state: DelveState) {
  if (!state.finished) return null
  const crews = state.players.map((player) => {
    const trophies =
      state.trophies && player.deck
        ? ownedCards(player.deck).flatMap((card) => {
            const entry = DELVE_TROPHIES.find((item) => item.id === card.family)
            if (!entry) return []
            const enemy = monster(entry.monster)
            return [
              {
                id: entry.monster,
                name: enemy.name,
                depth: enemy.depth,
                boss: enemy.boss,
                renown: trophyCardRenown(card),
                artKey: entry.artKey,
              },
            ]
          })
        : []
    return {
      id: player.id,
      layers: [1, 2, 3].map((depth) => ({
        depth,
        renown: trophies
          .filter((entry) => entry.depth === depth && !entry.boss)
          .reduce((sum, entry) => sum + entry.renown, 0),
      })),
      gearRenown:
        player.deck && state.classOffers
          ? ownedCards(player.deck).reduce((sum, card) => {
              const definition = v6Card(card.family)
              return (
                sum +
                (definition?.kind === 'gear'
                  ? definition.renown + (card.renownBonus ?? 0)
                  : 0)
              )
            }, 0)
          : 0,
      magicRenown:
        player.deck && state.classOffers
          ? ownedCards(player.deck).reduce((sum, card) => {
              const definition = v6Card(card.family)
              return (
                sum +
                (definition?.kind === 'magic-item' ? definition.renown : 0)
              )
            }, 0)
          : 0,
      bossKills: trophies.filter((entry) => entry.boss).length,
      bossRenown: trophies
        .filter((entry) => entry.boss)
        .reduce((sum, entry) => sum + entry.renown, 0),
      highlights: [...trophies]
        .sort((a, b) => b.renown - a.renown || a.id.localeCompare(b.id))
        .slice(0, 3),
    }
  })
  return {
    reason: state.finalBossDefeated
      ? 'hollow-king'
      : state.dungeonEmpty
        ? 'dungeon-empty'
        : 'round-cap',
    round: state.round,
    crews,
  }
}

function playerView(state: DelveState, actor: string) {
  const player = state.players.find((entry) => entry.id === actor)
  if (!player) throw new Error('Unknown delver.')
  const cards = player.deck
  return {
    actor,
    round: state.round,
    depth: state.depth,
    active: activeSeats(state)[0] ?? null,
    crewDraft: !!state.crewDraft,
    trophies: !!state.trophies,
    heroes: state.classOffers
      ? state.draft
        ? availableCrew(
            state.classOffers[state.players.indexOf(player)]!,
            player.crew ?? [],
          )
        : []
      : [...state.heroes],
    classDraft:
      state.draft && state.classOffers
        ? {
            offers: structuredClone(
              state.classOffers[state.players.indexOf(player)]!,
            ),
            picked: [...(player.crew ?? [])],
          }
        : null,
    fourClassCrew: !!state.classOffers,
    merchantPriority: state.merchantPriority ?? null,
    market: [...state.market, ...(state.classOffers ? V6_BASIC_SHOP : [])].map(
      (id) => ({
        id,
        stock:
          state.classOffers && V6_BASIC_SHOP.includes(id)
            ? null
            : state.stock[id]!,
        cost: marketCost(state, player, id),
        renownBonus: gearBonus(state, id),
      }),
    ),
    monsters: state.monsters.map((entry) => ({
      ...monster(entry.id),
      hp: fightStrength(state, entry, actor),
      guardPerMissingAttack: state.tacticsTuning
        ? state.resourceTuning
          ? 1
          : 2
        : 0,
      claimedBy: state.monsterClaims?.[entry.id] ?? null,
      ...(state.trophies
        ? {
            renown: monsterRenown(state, entry.id),
            prize: trophy(entry.id).prize,
          }
        : {}),
    })),
    rooms: state.rooms.map((id) => {
      const encounter = encounterFor(id)
      return state.dungeonLayers && encounter
        ? {
            ...encounter,
            id,
            guard: encounterGuard(state, id),
            goldPerMissingGuard: state.accessTuning
              ? state.resourceTuning
                ? 1
                : 2
              : 0,
            loot: encounter.gold,
            xp: 0,
            heal: 0,
          }
        : room(id)
    }),
    dungeonFronts: state.dungeonLayers
      ? state.dungeonLayers[state.depth - 1]!.map((pile) => ({
          id: pile[0] ?? null,
          count: pile.length,
        }))
      : null,
    players: state.players.map((entry) => ({
      id: entry.id,
      hero: entry.hero,
      crew: [...(entry.crew ?? (entry.hero ? [entry.hero] : []))],
      loot: entry.loot,
      earnedXp: entry.earnedXp,
      wounds: entry.wounds,
      score: playerScore(state, entry),
      upgrades: entry.upgrades ?? 0,
      deckCount: entry.deck ? deckSize(entry.deck) : 0,
      handCount: entry.deck?.zones.hand.length ?? 0,
      played: structuredClone(entry.deck?.zones.played ?? []),
      publicTrophies:
        state.trophies && entry.deck
          ? ownedCards(entry.deck)
              .flatMap((card) => {
                const prize = DELVE_TROPHIES.find(
                  (item) => item.id === card.family,
                )
                return prize
                  ? [
                      {
                        id: prize.monster,
                        name: monster(prize.monster).name,
                        renown: trophyCardRenown(card),
                        artKey: prize.artKey,
                      },
                    ]
                  : []
              })
              .sort((a, b) => a.id.localeCompare(b.id))
          : [],
    })),
    own: cards
      ? {
          phase: cards.phase,
          trashedThisTurn: !!player.trashedThisTurn,
          ...(state.pursuitSupplyTuning
            ? { pursuitSupply: !!player.pursuitSupply }
            : {}),
          freeTrash: player.freeTrash ?? 0,
          trashGoldCost: trashGold(state, cards),
          magicOffer: [...(player.magicOffer ?? [])],
          magicPrice: player.magicPrice ?? 0,
          spellTrash: cards.spellTrash ?? 0,
          spellRepeat: cards.spellRepeat ?? 0,
          attack: cards.attack,
          guard: cards.guard,
          gold: cards.gold,
          actions: cards.actions,
          buys: cards.buys,
          xp: cards.xp,
          hand: structuredClone(cards.zones.hand),
          drawCount: cards.zones.draw.length,
          discardCount: cards.zones.discard.length,
          // Evolution can choose a copy from any active zone without exposing draw order.
          collection: [
            ...cards.zones.hand,
            ...cards.zones.draw,
            ...cards.zones.discard,
            ...cards.zones.played,
          ]
            .map((card) => ({ ...card }))
            .sort((a, b) => a.id.localeCompare(b.id)),
        }
      : null,
    result: terminalResult(state),
    resultDetails: finishedDelveDetails(state),
  }
}
type View = ReturnType<typeof playerView>
type Result = NonNullable<ReturnType<typeof terminalResult>>
function cpuChoice(view: View, legal: readonly DelveCommand[]): DelveCommand {
  const own = view.own
  const score = (action: DelveCommand): number => {
    if (action.type === 'hero') {
      if (view.fourClassCrew)
        return v6Delver(action.id).signature.effects.reduce(
          (sum, effect) => sum + effect.amount,
          0,
        )
      const mine = view.players.find((entry) => entry.id === view.actor)?.crew
      const first = mine?.[0] ? crewDelver(mine[0]) : null
      return first && first.role !== crewDelver(action.id)?.role ? 2 : 1
    }
    if (!own) return 0
    if (action.type === 'magic') return 100 + (v6Card(action.id)?.renown ?? 0)
    if (action.type === 'decline-magic') return -0.5
    if (action.type === 'steal-gold') return 30
    if (action.type === 'claim-monster') {
      const target = view.monsters.find((entry) => entry.id === action.id)!
      return view.round < ROUNDS &&
        !legal.some((move) => move.type === 'fight' && move.id === target.id)
        ? 0.5 + (target.renown ?? 0) / 10
        : -1
    }
    if (action.type === 'spell-trash') {
      const card = own.hand.find((entry) => entry.id === action.id)!
      const strength = v6Deck
        .face(card)
        .effects.reduce((sum, effect) => sum + effect.amount, 0)
      return kindOf(card.family) === 'curse'
        ? 60
        : own.collection.length >= V6_DECK_CAP &&
            !trophyRenown(card.family) &&
            !v6Card(card.family)?.renown &&
            strength <= 3
          ? 48 - strength
          : -1
    }
    if (action.type === 'trash' || action.type === 'burn') {
      const card = own.collection.find((entry) => entry.id === action.id)!
      const size = own.collection.length
      const definition = v6Card(card.family)
      const strength = v6Deck
        .face(card)
        .effects.reduce((sum, effect) => sum + effect.amount, 0)
      if (action.type === 'burn')
        return size >= V6_DECK_CAP && (definition?.renown ?? 0) <= 1 ? 50 : -1
      return size >= V6_DECK_CAP &&
        kindOf(card.family) !== 'trophy' &&
        (definition?.renown ?? 0) === 0 &&
        strength <= 3
        ? 45 - strength
        : -1
    }
    if (action.type === 'play') {
      const card = own.hand.find((entry) => entry.id === action.id)!
      const face = (view.fourClassCrew ? v6Deck : deck).face(card)
      return (
        (view.fourClassCrew ? 70 : 10) +
        face.effects.reduce(
          (sum, effect) =>
            sum +
            effect.amount *
              (effect.resource === 'actions'
                ? 5
                : effect.resource === 'draw'
                  ? 3
                  : 1),
          0,
        )
      )
    }
    if (action.type === 'fight' && view.trophies) {
      const target = view.monsters.find((entry) => entry.id === action.id)!
      if (view.fourClassCrew && target.id === 'king' && view.round < ROUNDS) {
        const mine = view.players.find(
          (entry) => entry.id === view.actor,
        )!.score
        const rival = Math.max(
          ...view.players
            .filter((entry) => entry.id !== view.actor)
            .map((entry) => entry.score),
        )
        if (mine + (target.renown ?? 0) < rival) return -1
      }
      return (
        20 + (target.renown ?? 0) * 6 + target.loot + (target.prize ? 4 : 0)
      )
    }
    if (action.type === 'room' && view.trophies) {
      const encounter = encounterFor(action.id)
      if (encounter) return 12 + encounter.gold
      const target = room(action.id)
      return 3 + target.loot + (target.xp >= 3 ? 4 : 0)
    }
    if (action.type === 'evolve' && view.trophies) {
      const free =
        (view.players.find((entry) => entry.id === view.actor)?.upgrades ?? 0) >
        0
      const tier =
        own.collection.find((entry) => entry.id === action.id)?.tier ?? 1
      return free ? 40 + tier : 3 + tier * 2
    }
    if (action.type === 'fight') {
      const target = view.monsters.find((entry) => entry.id === action.id)!
      const wounds = view.players.find(
        (entry) => entry.id === view.actor,
      )!.wounds
      const attack = Math.max(1, own.attack - Math.floor(wounds / 3))
      return attack >= target.hp
        ? 20 + target.loot + target.xp
        : attack / 2 - Math.max(0, target.attack - own.guard)
    }
    if (action.type === 'room') {
      const target = room(action.id)
      return (
        2 +
        target.loot +
        target.xp +
        Math.min(
          target.heal,
          view.players.find((entry) => entry.id === view.actor)!.wounds,
        )
      )
    }
    if (action.type === 'buy') {
      const bonus =
        view.market.find((item) => item.id === action.id)?.renownBonus ?? 0
      const renown = (v6Card(action.id)?.renown ?? 0) + bonus
      if (view.fourClassCrew) {
        const price =
          view.market.find((item) => item.id === action.id)?.cost ??
          family(action.id).cost
        const power = family(action.id).tiers[0].effects.reduce(
          (sum, effect) =>
            sum +
            effect.amount *
              (effect.resource === 'actions' || effect.resource === 'draw'
                ? 2
                : 1),
          0,
        )
        const early = view.round <= 3
        const nearCap = own.collection.length >= V6_DECK_CAP - 1
        if (nearCap && renown === 0) return -1
        // Respect the opportunity cost of the last slot, rather than buying
        // the most expensive card or filling the deck with low-value cards.
        return (
          4 + renown * (early ? 3 : 6) + (early ? power * 2 : power) - price
        )
      }
      return 2 + family(action.id).cost + renown
    }
    if (action.type === 'evolve')
      return (
        10 + (own.collection.find((entry) => entry.id === action.id)?.tier ?? 0)
      )
    return 0
  }
  if (!legal.length) throw new Error('No legal delve action.')
  return [...legal].sort((a, b) => score(b) - score(a))[0]!
}
/** Only actions already public on the table; never raw hand instance IDs. */
export function delvePublicAction(
  after: DelveState,
  event?: MatchEvent<DelveCommand>,
): PublicActionRecap | null {
  const command = event?.command
  if (!command) return null
  switch (command.type) {
    case 'hero':
      return { kind: 'draft', cardId: command.id }
    case 'fight': {
      const cards = after.players.find(
        (entry) => entry.id === event?.seatId,
      )?.deck
      const gained = cards?.zones.discard.findLast(
        (card) => card.family === trophyFamilyId(command.id),
      )
      return after.trophies
        ? {
            kind: 'defeat',
            cardId: command.id,
            renown: gained
              ? trophyCardRenown(gained)
              : trophy(command.id).renown,
          }
        : { kind: 'attack', cardId: command.id }
    }
    case 'claim-monster':
      return { kind: 'claim-monster', cardId: command.id }
    case 'steal-gold':
      return { kind: 'steal-gold' }
    case 'buy':
      return { kind: 'buy', cardId: command.id }
    case 'room':
      return { kind: 'room', cardId: command.id }
    case 'end':
      return { kind: 'end' }
    default:
      return null
  }
}

export const DEEPHEART_COMPETITIVE_RULES: MatchRules<
  DelveState,
  DelveCommand,
  View,
  Result
> = {
  game: 'deepheart',
  rulesVersion: 'competitive-1',
  contentVersion: DELVE_CONTENT_VERSION,
  create,
  activeSeats,
  legalActions,
  commandKey,
  apply,
  playerView,
  terminalResult,
  cpuChoice,
  publicActionRecap: delvePublicAction,
}

/** New matches opt in; legacy competitive-1 snapshots/replays retain their original pool. */
export const DEEPHEART_EXPANDED_COMPETITIVE_RULES: typeof DEEPHEART_COMPETITIVE_RULES =
  {
    ...DEEPHEART_COMPETITIVE_RULES,
    contentVersion: COMPETITIVE_EXPANDED_CONTENT,
  }

export const DEEPHEART_MARKET_COMPETITIVE_RULES: typeof DEEPHEART_COMPETITIVE_RULES =
  {
    ...DEEPHEART_COMPETITIVE_RULES,
    contentVersion: COMPETITIVE_MARKET_CONTENT,
  }

export const DEEPHEART_CREW_COMPETITIVE_RULES: typeof DEEPHEART_COMPETITIVE_RULES =
  {
    ...DEEPHEART_COMPETITIVE_RULES,
    contentVersion: COMPETITIVE_CREW_CONTENT,
  }

export const DEEPHEART_CURRENT_COMPETITIVE_RULES: typeof DEEPHEART_COMPETITIVE_RULES =
  {
    ...DEEPHEART_COMPETITIVE_RULES,
    contentVersion: COMPETITIVE_CURRENT_CONTENT,
  }

/**
 * The v6 four-class crew, merchant and dungeon piles (deepheart m8). Every new
 * local and online match starts on v6; v1-v5 saves and matches still replay
 * under their own catalog.
 */
export const DEEPHEART_V6_COMPETITIVE_RULES: typeof DEEPHEART_COMPETITIVE_RULES =
  {
    ...DEEPHEART_COMPETITIVE_RULES,
    contentVersion: V6_CONTENT_VERSION,
  }
/** The catalog a brand-new match is created with. */
export const DEEPHEART_NEW_MATCH_RULES = DEEPHEART_V6_COMPETITIVE_RULES

/** Resolve the exact saved catalog, or the new-match catalog for a new match. */
export function competitiveRulesFor(
  config?: Pick<MatchConfig, 'game' | 'rulesVersion' | 'contentVersion'>,
) {
  if (!config) return DEEPHEART_NEW_MATCH_RULES
  if (
    config.game !== DEEPHEART_COMPETITIVE_RULES.game ||
    config.rulesVersion !== DEEPHEART_COMPETITIVE_RULES.rulesVersion
  )
    throw new Error('Incompatible competitive delve rules.')
  if (config.contentVersion === DEEPHEART_COMPETITIVE_RULES.contentVersion)
    return DEEPHEART_COMPETITIVE_RULES
  if (
    config.contentVersion ===
    DEEPHEART_EXPANDED_COMPETITIVE_RULES.contentVersion
  )
    return DEEPHEART_EXPANDED_COMPETITIVE_RULES
  if (config.contentVersion === COMPETITIVE_MARKET_CONTENT)
    return DEEPHEART_MARKET_COMPETITIVE_RULES
  if (config.contentVersion === COMPETITIVE_CREW_CONTENT)
    return DEEPHEART_CREW_COMPETITIVE_RULES
  if (config.contentVersion === COMPETITIVE_CURRENT_CONTENT)
    return DEEPHEART_CURRENT_COMPETITIVE_RULES
  if (config.contentVersion === V6_CONTENT_VERSION)
    return DEEPHEART_V6_COMPETITIVE_RULES
  throw new Error('Incompatible competitive delve content.')
}
