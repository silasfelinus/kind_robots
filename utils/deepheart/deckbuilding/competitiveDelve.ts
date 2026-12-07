import type { MatchConfig, MatchRules } from '../../multiplayer/match'
import {
  deckEngine,
  deckSize,
  EVOLUTION_COST,
  MAX_DECK_SIZE,
  type DeckState,
} from './deckEngine'
import {
  DELVE_CONTENT_VERSION,
  DELVE_FAMILIES,
  COMPETITIVE_DELVE_HEROES,
  CREW_DELVERS,
  CREW_SIZE,
  DELVE_HEROES,
  DELVE_MARKET,
  EXPANDED_DELVE_MARKET,
  COMPETITIVE_DELVE_MONSTERS,
  DELVE_MONSTERS,
  DELVE_ROOMS,
  EXPANDED_DELVE_ROOMS,
} from './delveCatalog'

const deck = deckEngine(DELVE_FAMILIES)
const ROUNDS = 9
export const COMPETITIVE_EXPANDED_CONTENT = 'delve-competitive-2'
/** Expanded market and rooms, one hero per seat (kept replayable). */
export const COMPETITIVE_MARKET_CONTENT = 'delve-competitive-3'
/** Crew of two: each seat drafts two delvers whose five cards form the deck. */
export const COMPETITIVE_CURRENT_CONTENT = 'delve-competitive-4'
type Player = {
  id: string
  hero: string | null
  crew?: string[]
  deck: DeckState | null
  loot: number
  earnedXp: number
  wounds: number
  evolved: boolean
}
type Monster = { id: string; hp: number }
export type DelveCommand =
  | { type: 'hero' | 'play' | 'fight' | 'room' | 'buy' | 'evolve'; id: string }
  | { type: 'advance' | 'end' }
export interface DelveState {
  expandedContent?: true
  expandedMarket?: true
  crewDraft?: true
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
const family = (id: string) => DELVE_FAMILIES.find((entry) => entry.id === id)!
const crewDelver = (id: string) =>
  CREW_DELVERS.find((entry) => entry.id === id)!
/** Snake draft: seats pick 0..n-1, then n-1..0, so the last seat picks twice in a row. */
function draftSeat(pick: number, seats: number) {
  return pick < seats ? pick : 2 * seats - 1 - pick
}
const active = (state: DelveState) => state.players[state.order[state.turn]!]!
function fillMarket(state: DelveState) {
  while (state.market.length < 5 && state.marketQueue.length)
    state.market.push(state.marketQueue.shift()!)
}
function fillMonsters(state: DelveState) {
  while (state.monsters.length < 3 && state.monsterQueue.length) {
    const id = state.monsterQueue.shift()!
    state.monsters.push({ id, hp: monster(id).hp })
  }
}
function startDepth(state: DelveState) {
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
  state.monsters = [{ id: boss.id, hp: boss.hp }]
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
    ...([
      COMPETITIVE_EXPANDED_CONTENT,
      COMPETITIVE_MARKET_CONTENT,
      COMPETITIVE_CURRENT_CONTENT,
    ].includes(config.contentVersion)
      ? { expandedContent: true as const }
      : {}),
    ...([COMPETITIVE_MARKET_CONTENT, COMPETITIVE_CURRENT_CONTENT].includes(
      config.contentVersion,
    )
      ? { expandedMarket: true as const }
      : {}),
    ...(config.contentVersion === COMPETITIVE_CURRENT_CONTENT
      ? { crewDraft: true as const, draftPick: 0 }
      : {}),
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
    })),
    heroes: [],
    market: [],
    marketQueue: [],
    stock: Object.fromEntries(
      ([COMPETITIVE_MARKET_CONTENT, COMPETITIVE_CURRENT_CONTENT].includes(
        config.contentVersion,
      )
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
  if (state.draft) return state.heroes.map((id) => ({ type: 'hero', id }))
  const player = active(state)
  const cards = player.deck!
  if (cards.phase === 'play')
    return [
      ...deck.playable(cards).map((id): DelveCommand => ({ type: 'play', id })),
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
  if (cards.buys > 0 && deckSize(cards) < MAX_DECK_SIZE)
    for (const id of state.market)
      if (cards.gold >= family(id).cost && (state.stock[id] ?? 0) > 0)
        actions.push({ type: 'buy', id })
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
  if (value.type === 'advance' || value.type === 'end')
    return Object.keys(value).length === 1 ? String(value.type) : null
  return ['hero', 'play', 'fight', 'room', 'buy', 'evolve'].includes(
    String(value.type),
  ) &&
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
  if (command.type === 'hero' && state.crewDraft) {
    const delver = crewDelver(command.id)
    const crew = (player.crew ??= [])
    crew.push(delver.id)
    player.hero ??= delver.id
    state.heroes = state.heroes.filter((id) => id !== delver.id)
    if (crew.length === CREW_SIZE)
      player.deck = deck.create(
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
    player.deck = deck.create(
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
  switch (command.type) {
    case 'play':
      player.deck = deck.play(cards, command.id)
      break
    case 'advance':
      player.deck = deck.advance(cards)
      break
    case 'fight': {
      const target = state.monsters.find((entry) => entry.id === command.id)!
      const def = monster(target.id)
      target.hp -= Math.max(1, cards.attack - Math.floor(player.wounds / 3))
      player.deck = deck.advance(deck.fight(cards, cards.attack, cards.guard))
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
      player.deck = deck.advance(deck.fight(cards, 0, target.guard))
      player.wounds = Math.max(0, player.wounds - target.heal)
      award(player, target.loot, target.xp)
      state.rooms = state.rooms.filter((id) => id !== target.id)
      if (state.roomQueue.length) state.rooms.push(state.roomQueue.shift()!)
      break
    }
    case 'buy':
      player.deck = deck.buy(cards, command.id)
      state.stock[command.id] = state.stock[command.id]! - 1
      if (state.stock[command.id] === 0) {
        state.market = state.market.filter((id) => id !== command.id)
        fillMarket(state)
      }
      break
    case 'evolve':
      player.deck = deck.evolve(cards, command.id)
      player.evolved = true
      break
    case 'end':
      player.deck = deck.endTurn(cards)
      player.evolved = false
      if (++state.turn === state.players.length) {
        state.turn = 0
        if (state.round === ROUNDS || state.finalBossDefeated) {
          state.finished = true
          break
        }
        state.round++
        state.order.push(state.order.shift()!)
        const depth = Math.ceil(state.round / 3)
        if (depth !== state.depth) {
          state.depth = depth
          startDepth(state)
        }
      }
      break
  }
  return state
}
function terminalResult(state: DelveState) {
  if (!state.finished) return null
  const scores = state.players
    .map((player) => ({
      id: player.id,
      loot: player.loot,
      earnedXp: player.earnedXp,
      wounds: player.wounds,
      score: player.loot + player.earnedXp - player.wounds,
    }))
    .sort((a, b) => b.score - a.score)
  return {
    scores,
    winners: scores
      .filter((entry) => entry.score === scores[0]!.score)
      .map((entry) => entry.id),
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
    heroes: [...state.heroes],
    market: state.market.map((id) => ({
      id,
      stock: state.stock[id]!,
      cost: family(id).cost,
    })),
    monsters: state.monsters.map((entry) => ({
      ...monster(entry.id),
      hp: entry.hp,
    })),
    rooms: state.rooms.map(room),
    players: state.players.map((entry) => ({
      id: entry.id,
      hero: entry.hero,
      crew: [...(entry.crew ?? (entry.hero ? [entry.hero] : []))],
      loot: entry.loot,
      earnedXp: entry.earnedXp,
      wounds: entry.wounds,
      deckCount: entry.deck ? deckSize(entry.deck) : 0,
      handCount: entry.deck?.zones.hand.length ?? 0,
      played: structuredClone(entry.deck?.zones.played ?? []),
    })),
    own: cards
      ? {
          phase: cards.phase,
          attack: cards.attack,
          guard: cards.guard,
          gold: cards.gold,
          actions: cards.actions,
          buys: cards.buys,
          xp: cards.xp,
          hand: structuredClone(cards.zones.hand),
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
  }
}
type View = ReturnType<typeof playerView>
type Result = NonNullable<ReturnType<typeof terminalResult>>
function cpuChoice(view: View, legal: readonly DelveCommand[]): DelveCommand {
  const own = view.own
  const score = (action: DelveCommand): number => {
    if (action.type === 'hero') {
      const mine = view.players.find((entry) => entry.id === view.actor)?.crew
      const first = mine?.[0] ? crewDelver(mine[0]) : null
      return first && first.role !== crewDelver(action.id)?.role ? 2 : 1
    }
    if (!own) return 0
    if (action.type === 'play') {
      const card = own.hand.find((entry) => entry.id === action.id)!
      const face = deck.face(card)
      return (
        10 +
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
    if (action.type === 'buy') return 2 + family(action.id).cost
    if (action.type === 'evolve')
      return (
        10 + (own.collection.find((entry) => entry.id === action.id)?.tier ?? 0)
      )
    return 0
  }
  if (!legal.length) throw new Error('No legal delve action.')
  return [...legal].sort((a, b) => score(b) - score(a))[0]!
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

export const DEEPHEART_CURRENT_COMPETITIVE_RULES: typeof DEEPHEART_COMPETITIVE_RULES =
  {
    ...DEEPHEART_COMPETITIVE_RULES,
    contentVersion: COMPETITIVE_CURRENT_CONTENT,
  }

/** Resolve the exact saved catalog, or the current catalog for a new match. */
export function competitiveRulesFor(
  config?: Pick<MatchConfig, 'game' | 'rulesVersion' | 'contentVersion'>,
) {
  if (!config) return DEEPHEART_CURRENT_COMPETITIVE_RULES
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
  if (config.contentVersion === COMPETITIVE_CURRENT_CONTENT)
    return DEEPHEART_CURRENT_COMPETITIVE_RULES
  throw new Error('Incompatible competitive delve content.')
}
