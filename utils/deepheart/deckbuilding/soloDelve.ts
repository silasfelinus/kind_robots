import {
  deckEngine,
  deckSize,
  EVOLUTION_COST,
  MAX_DECK_SIZE,
  type DeckState,
} from './deckEngine'
import {
  COMPETITIVE_DELVE_MONSTERS,
  DELVE_CONTENT_VERSION,
  DELVE_FAMILIES,
  DELVE_HEROES,
  DELVE_MARKET,
  EXPANDED_DELVE_MARKET,
  DELVE_MONSTERS,
} from './delveCatalog'

const deck = deckEngine(DELVE_FAMILIES)
export const SOLO_DELVE_VERSION = 'solo-delve-1'
export const SOLO_PREVIOUS_CONTENT_VERSION = 'delve-solo-2'
export const SOLO_DELVE_CONTENT_VERSION = 'delve-solo-3'
type SoloContentVersion =
  | typeof DELVE_CONTENT_VERSION
  | typeof SOLO_PREVIOUS_CONTENT_VERSION
  | typeof SOLO_DELVE_CONTENT_VERSION
const MAX_ENERGY = 3
const MAX_FIGHT_TURNS = 20
const MAX_HP = 48
const STOPS = 5
type RoomKind =
  'fight' | 'elite' | 'shop' | 'camp' | 'puzzle' | 'treasure' | 'boss'
type Phase =
  | 'route'
  | 'combat'
  | 'reward'
  | 'shop'
  | 'camp'
  | 'puzzle'
  | 'treasure'
  | 'victory'
  | 'defeat'
type Relic = 'torch' | 'wardstone' | 'coin-charm' | 'heart-charm'
const RELICS: readonly Relic[] = [
  'torch',
  'wardstone',
  'coin-charm',
  'heart-charm',
]
interface Door {
  id: string
  kind: RoomKind
  monster?: string
}
interface Enemy {
  id: string
  hp: number
  maxHp: number
  intent: number
  turn: number
  elite: boolean
}
export interface SoloDelveState {
  version: typeof SOLO_DELVE_VERSION
  contentVersion: SoloContentVersion
  seed: number
  rng: number
  hero: string
  phase: Phase
  depth: number
  stop: number
  hp: number
  maxHp: number
  energy: number
  gold: number
  deck: DeckState
  relics: Relic[]
  doors: Door[]
  chosen: Door | null
  enemy: Enemy | null
  offers: string[]
  visited: string[]
  defeated: number
}
export type SoloCommand =
  | { type: 'door' | 'play' | 'take' | 'buy' | 'remove' | 'evolve'; id: string }
  | { type: 'end-turn' | 'leave' | 'heal' | 'solve' | 'force' | 'open' }

const family = (id: string) => DELVE_FAMILIES.find((entry) => entry.id === id)!
const monster = (id: string) => DELVE_MONSTERS.find((entry) => entry.id === id)!
function random(state: SoloDelveState, limit: number) {
  let t = (state.rng = (state.rng + 0x6d2b79f5) | 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * limit)
}
function sample(state: SoloDelveState, ids: string[], count: number) {
  const pool = [...ids]
  const result: string[] = []
  while (pool.length && result.length < count)
    result.push(pool.splice(random(state, pool.length), 1)[0]!)
  return result
}
function options(state: SoloDelveState): Door[] {
  const pool =
    state.contentVersion === DELVE_CONTENT_VERSION
      ? COMPETITIVE_DELVE_MONSTERS
      : DELVE_MONSTERS
  const enemies = pool.filter(
    (entry) => entry.depth === state.depth && !entry.boss,
  )
  const ids = sample(
    state,
    enemies.map((entry) => entry.id),
    2,
  )
  const choices: RoomKind[][] = [
    ['fight', 'elite'],
    ['camp', 'shop'],
    ['fight', 'puzzle'],
    ['camp', 'treasure'],
    ['boss'],
  ]
  return choices[state.stop]!.map((kind, i) => ({
    id: state.depth + '-' + state.stop + '-' + i,
    kind,
    ...(kind === 'boss'
      ? {
          monster: pool.find(
            (entry) => entry.depth === state.depth && entry.boss,
          )!.id,
        }
      : kind === 'fight' || kind === 'elite'
        ? { monster: ids[i]! }
        : {}),
  }))
}
function newTurn(state: SoloDelveState) {
  // Solo owns energy; the deck engine retains its action chain and draw semantics.
  state.energy = MAX_ENERGY
  state.deck.actions = MAX_ENERGY
  deck.assertValid(state.deck)
}
export function createSoloDelve(
  seed: number,
  heroId: string,
  contentVersion: SoloContentVersion = SOLO_DELVE_CONTENT_VERSION,
): SoloDelveState {
  const hero = DELVE_HEROES.find((entry) => entry.id === heroId)
  if (
    !hero ||
    !Number.isSafeInteger(seed) ||
    ![
      DELVE_CONTENT_VERSION,
      SOLO_PREVIOUS_CONTENT_VERSION,
      SOLO_DELVE_CONTENT_VERSION,
    ].includes(contentVersion)
  )
    throw new Error('Invalid Solo Delve start.')
  const state: SoloDelveState = {
    version: SOLO_DELVE_VERSION,
    contentVersion,
    seed,
    rng: seed | 0,
    hero: hero.id,
    phase: 'route',
    depth: 1,
    stop: 0,
    hp: MAX_HP,
    maxHp: MAX_HP,
    energy: MAX_ENERGY,
    gold: 5,
    deck: deck.create('solo', seed, hero.starter),
    relics: [],
    doors: [],
    chosen: null,
    enemy: null,
    offers: [],
    visited: [],
    defeated: 0,
  }
  newTurn(state)
  state.doors = options(state)
  return state
}
function energyCost(id: string) {
  const kind = family(id).kind
  if (kind === 'treasure') return 0
  return family(id).cost >= 5 ? 2 : 1
}
function activeCards(state: SoloDelveState) {
  return [
    ...state.deck.zones.hand,
    ...state.deck.zones.draw,
    ...state.deck.zones.discard,
    ...state.deck.zones.played,
  ]
}
function marketOffers(state: SoloDelveState) {
  return sample(
    state,
    (state.contentVersion === SOLO_DELVE_CONTENT_VERSION
      ? EXPANDED_DELVE_MARKET
      : DELVE_MARKET
    )
      .filter((entry) => entry.depth <= state.depth)
      .map((entry) => entry.id),
    3,
  )
}
function advanceRoom(state: SoloDelveState) {
  state.enemy = null
  state.chosen = null
  state.offers = []
  if (++state.stop === STOPS) {
    if (state.depth === 3) {
      state.phase = 'victory'
      state.doors = []
      return
    }
    state.depth++
    state.stop = 0
  }
  state.phase = 'route'
  state.doors = options(state)
}
function relic(state: SoloDelveState) {
  const available = RELICS.filter((id) => !state.relics.includes(id))
  if (!available.length) return
  const id = available[random(state, available.length)]!
  state.relics.push(id)
  if (id === 'heart-charm') {
    state.maxHp += 6
    state.hp += 6
  }
}
function intent(state: SoloDelveState, enemy: Enemy) {
  const attack = monster(enemy.id).attack + (enemy.elite ? 1 : 0)
  // Every third turn is a telegraphed heavy attack.
  return attack + (enemy.turn % 3 === 0 ? 2 : 0) + random(state, 2)
}
function combatStart(state: SoloDelveState, door: Door) {
  const def = monster(door.monster!)
  const hp = def.hp + (door.kind === 'elite' ? 4 : 0)
  const enemy: Enemy = {
    id: def.id,
    hp,
    maxHp: hp,
    intent: 0,
    turn: 1,
    elite: door.kind === 'elite',
  }
  enemy.intent = intent(state, enemy)
  state.enemy = enemy
  state.phase = 'combat'
  newTurn(state)
}
function commandKey(command: unknown): string | null {
  if (!command || typeof command !== 'object') return null
  const entry = command as Record<string, unknown>
  if (
    ['door', 'play', 'take', 'buy', 'remove', 'evolve'].includes(
      String(entry.type),
    )
  )
    return Object.keys(entry).length === 2 && typeof entry.id === 'string'
      ? JSON.stringify([entry.type, entry.id])
      : null
  return ['end-turn', 'leave', 'heal', 'solve', 'force', 'open'].includes(
    String(entry.type),
  ) && Object.keys(entry).length === 1
    ? String(entry.type)
    : null
}
export function soloLegalActions(state: SoloDelveState): SoloCommand[] {
  if (state.phase === 'route')
    return state.doors.map((door) => ({ type: 'door', id: door.id }))
  if (state.phase === 'combat')
    return [
      ...deck
        .playable(state.deck)
        .filter((id) => {
          const card = state.deck.zones.hand.find((entry) => entry.id === id)!
          return energyCost(card.family) <= state.energy
        })
        .map((id): SoloCommand => ({ type: 'play', id })),
      { type: 'end-turn' },
    ]
  if (state.phase === 'reward')
    return [
      ...(deckSize(state.deck) < MAX_DECK_SIZE
        ? state.offers.map((id): SoloCommand => ({ type: 'take', id }))
        : []),
      { type: 'leave' },
    ]
  if (state.phase === 'shop')
    return [
      ...(deckSize(state.deck) < MAX_DECK_SIZE
        ? state.offers
            .filter((id) => family(id).cost + 2 <= state.gold)
            .map((id): SoloCommand => ({ type: 'buy', id }))
        : []),
      ...(state.gold >= 4 && deckSize(state.deck) > 1
        ? activeCards(state).map((card): SoloCommand => ({
            type: 'remove',
            id: card.id,
          }))
        : []),
      { type: 'leave' },
    ]
  if (state.phase === 'camp')
    return [
      { type: 'heal' },
      ...activeCards(state)
        .filter(
          (card) =>
            card.family !== 'wound' &&
            card.tier !== 3 &&
            state.deck.xp >= EVOLUTION_COST[card.tier],
        )
        .map((card): SoloCommand => ({ type: 'evolve', id: card.id })),
      { type: 'leave' },
    ]
  if (state.phase === 'puzzle')
    return [
      ...(state.gold >= 3 ? [{ type: 'solve' } as const] : []),
      { type: 'force' },
      { type: 'leave' },
    ]
  if (state.phase === 'treasure') return [{ type: 'open' }, { type: 'leave' }]
  return []
}
export function applySoloCommand(
  previous: SoloDelveState,
  input: SoloCommand,
): SoloDelveState {
  const command = soloLegalActions(previous).find(
    (entry) => commandKey(entry) === commandKey(input),
  )
  if (!command) throw new Error('Illegal Solo Delve command.')
  const state = structuredClone(previous)
  switch (command.type) {
    case 'door': {
      const door = state.doors.find((entry) => entry.id === command.id)!
      state.chosen = door
      state.visited.push(door.id)
      state.doors = []
      if (door.monster) combatStart(state, door)
      else {
        state.phase = door.kind as 'shop' | 'camp' | 'puzzle' | 'treasure'
        if (door.kind === 'shop') state.offers = marketOffers(state)
      }
      break
    }
    case 'play': {
      const card = state.deck.zones.hand.find(
        (entry) => entry.id === command.id,
      )!
      state.energy -= energyCost(card.family)
      state.deck = deck.play(state.deck, card.id)
      break
    }
    case 'end-turn': {
      const enemy = state.enemy!
      const cards = state.deck
      const attack = cards.attack + (state.relics.includes('torch') ? 1 : 0)
      const guard = cards.guard + (state.relics.includes('wardstone') ? 1 : 0)
      enemy.hp = Math.max(0, enemy.hp - attack)
      state.gold += cards.gold
      state.deck = deck.endTurn(
        deck.advance(
          deck.fight(deck.advance(cards), cards.attack, cards.guard),
        ),
      )
      newTurn(state)
      if (!enemy.hp) {
        const def = monster(enemy.id)
        state.defeated++
        state.gold +=
          def.loot +
          (enemy.elite ? 3 : 0) +
          (state.relics.includes('coin-charm') ? 2 : 0)
        state.deck = deck.reward(state.deck, def.xp + (enemy.elite ? 2 : 0))
        if (enemy.elite || def.boss) relic(state)
        state.enemy = null
        if (def.boss && state.depth === 3) advanceRoom(state)
        else {
          state.phase = 'reward'
          state.offers = marketOffers(state)
        }
      } else {
        state.hp = Math.max(0, state.hp - Math.max(0, enemy.intent - guard))
        if (!state.hp || enemy.turn >= MAX_FIGHT_TURNS) {
          state.hp = 0
          state.phase = 'defeat'
        } else {
          enemy.turn++
          enemy.intent = intent(state, enemy)
        }
      }
      break
    }
    case 'take':
      state.deck = deck.gain(state.deck, command.id)
      advanceRoom(state)
      break
    case 'buy':
      state.gold -= family(command.id).cost + 2
      state.deck = deck.gain(state.deck, command.id)
      state.offers = state.offers.filter((id) => id !== command.id)
      break
    case 'remove':
      state.gold -= 4
      state.deck = deck.remove(state.deck, command.id)
      break
    case 'heal':
      state.hp = Math.min(state.maxHp, state.hp + 14)
      advanceRoom(state)
      break
    case 'evolve':
      state.deck = deck.evolve(state.deck, command.id)
      advanceRoom(state)
      break
    case 'solve':
      state.gold -= 3
      state.deck = deck.reward(state.deck, 3)
      state.offers = marketOffers(state)
      state.phase = 'reward'
      break
    case 'force':
      state.hp = Math.max(0, state.hp - 5)
      if (!state.hp) state.phase = 'defeat'
      else {
        state.gold += 5
        state.deck = deck.reward(state.deck, 2)
        advanceRoom(state)
      }
      break
    case 'open':
      state.gold += 6
      relic(state)
      advanceRoom(state)
      break
    case 'leave':
      advanceRoom(state)
      break
  }
  deck.assertValid(state.deck)
  return state
}

/** JSON snapshot validation for the separate Solo Delve save slot.
 * Trust only a locally owned save; server multiplayer never uses this loader.
 */
export function restoreSoloDelve(snapshot: SoloDelveState): SoloDelveState {
  const state = structuredClone(snapshot)
  if (
    state.version !== SOLO_DELVE_VERSION ||
    ![
      DELVE_CONTENT_VERSION,
      SOLO_PREVIOUS_CONTENT_VERSION,
      SOLO_DELVE_CONTENT_VERSION,
    ].includes(state.contentVersion) ||
    !DELVE_HEROES.some((hero) => hero.id === state.hero) ||
    !Number.isSafeInteger(state.seed) ||
    !Number.isSafeInteger(state.rng) ||
    !Number.isInteger(state.depth) ||
    state.depth < 1 ||
    state.depth > 3 ||
    !Number.isInteger(state.stop) ||
    state.stop < 0 ||
    state.stop > STOPS ||
    !Number.isInteger(state.hp) ||
    state.hp < 0 ||
    state.hp > state.maxHp ||
    !Number.isInteger(state.maxHp) ||
    state.maxHp < MAX_HP ||
    state.maxHp > MAX_HP + 6 ||
    !Number.isInteger(state.gold) ||
    state.gold < 0 ||
    !Number.isInteger(state.energy) ||
    state.energy < 0 ||
    state.energy > MAX_ENERGY ||
    ![
      'route',
      'combat',
      'reward',
      'shop',
      'camp',
      'puzzle',
      'treasure',
      'victory',
      'defeat',
    ].includes(state.phase) ||
    new Set(state.relics).size !== state.relics.length ||
    state.relics.some((id) => !RELICS.includes(id)) ||
    (state.phase === 'combat' && (!state.enemy || state.enemy.hp <= 0)) ||
    (state.phase === 'route' && !state.doors.length) ||
    (state.phase === 'defeat' && state.hp !== 0) ||
    (state.phase !== 'defeat' && state.hp === 0)
  )
    throw new Error('Invalid Solo Delve save.')
  deck.assertValid(state.deck)
  return state
}

export function soloCardFace(state: SoloDelveState, id: string) {
  const card = activeCards(state).find((entry) => entry.id === id)
  return card ? { ...deck.face(card), energy: energyCost(card.family) } : null
}

/** Deterministic playtest policy, not an optimal solver. */
export function soloCpuChoice(
  state: SoloDelveState,
  legal = soloLegalActions(state),
): SoloCommand {
  if (!legal.length) throw new Error('No legal Solo Delve action.')
  const score = (action: SoloCommand): number => {
    if (action.type === 'door') {
      const door = state.doors.find((entry) => entry.id === action.id)!
      if (door.kind === 'camp') return state.hp < state.maxHp - 8 ? 20 : 6
      if (door.kind === 'shop') return state.gold >= 6 ? 12 : 0
      if (door.kind === 'treasure') return state.hp > state.maxHp - 8 ? 16 : 2
      if (door.kind === 'elite') return state.hp > 35 ? 12 : -5
      if (door.kind === 'puzzle') return state.gold >= 3 ? 12 : 0
      return 5
    }
    if (action.type === 'play') {
      const face = soloCardFace(state, action.id)!
      return (
        10 +
        face.effects.reduce(
          (sum, effect) =>
            sum +
            effect.amount *
              (effect.resource === 'attack'
                ? 4
                : effect.resource === 'guard'
                  ? state.deck.guard < (state.enemy?.intent ?? 0)
                    ? 3
                    : 0
                  : effect.resource === 'draw'
                    ? 5
                    : effect.resource === 'gold'
                      ? 2
                      : 1),
          0,
        )
      )
    }
    if (action.type === 'take' || action.type === 'buy') {
      const card = family(action.id)
      return (
        2 +
        card.tiers[0].effects.reduce(
          (sum, effect) =>
            sum +
            effect.amount *
              (effect.resource === 'attack'
                ? 3
                : effect.resource === 'guard'
                  ? 2
                  : 1),
          0,
        )
      )
    }
    if (action.type === 'remove')
      return activeCards(state).find((entry) => entry.id === action.id)
        ?.family === 'wound'
        ? 25
        : -1
    if (action.type === 'heal') return state.hp < state.maxHp - 8 ? 20 : 1
    if (action.type === 'evolve')
      return (
        5 +
        (activeCards(state).find((entry) => entry.id === action.id)?.family ===
        'strike'
          ? 5
          : 0)
      )
    if (action.type === 'solve' || action.type === 'open') return 10
    if (action.type === 'force') return state.hp > 10 ? 4 : -1
    return 0
  }
  return [...legal].sort((a, b) => score(b) - score(a))[0]!
}
