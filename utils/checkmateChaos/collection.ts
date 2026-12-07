import { CARDS, CORE_CARDS, COPY_LIMIT, isLegalDeck } from './cards'
import { CARD_RARITIES } from './rarities'

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic'
export const COLLECTION_VERSION = 1
export const PACK_PRICE = 100
export const PACK_SIZE = 5
export const STARTER_COINS = 100
export const RARITY_WEIGHTS = {
  common: 65,
  uncommon: 25,
  rare: 9,
  epic: 1,
} as const
export const SALE_VALUES = {
  common: 2,
  uncommon: 5,
  rare: 10,
  epic: 15,
} as const

const rarities = Object.keys(RARITY_WEIGHTS) as Rarity[]
const starterIds = new Set(CORE_CARDS.map((card) => card.id))
export const COLLECTION_CARDS = CARDS.map((card) => {
  const rarity = CARD_RARITIES[card.id]
  if (!rarity) throw new Error('Missing rarity: ' + card.id)
  const starterCopies = starterIds.has(card.id) ? COPY_LIMIT : 0
  return {
    ...card,
    rarity,
    starterCopies,
    packEligible: starterCopies === 0,
    sellValue: SALE_VALUES[rarity],
  }
})
const byId = new Map(COLLECTION_CARDS.map((card) => [card.id, card]))
const pools = Object.fromEntries(
  rarities.map((rarity) => [
    rarity,
    COLLECTION_CARDS.filter(
      (card) => card.packEligible && card.rarity === rarity,
    ).map((card) => card.id),
  ]),
) as Record<Rarity, string[]>

export type CollectionState = {
  version: typeof COLLECTION_VERSION
  revision: number
  coins: number
  owned: Record<string, number>
}

export type SavedDeck = { cards: readonly string[] }

// Trusted server supplies unbiased integers in [0, upperExclusive).
export type Roll = (upperExclusive: number) => number

function checkedRoll(roll: Roll, upper: number): number {
  if (upper < 1) throw new Error('Empty booster pool')
  const value = roll(upper)
  if (!Number.isSafeInteger(value) || value < 0 || value >= upper) {
    throw new Error('Invalid random roll')
  }
  return value
}

function checkedCoins(coins: number): number {
  if (!Number.isSafeInteger(coins) || coins < 0) {
    throw new Error('Invalid currency balance')
  }
  return coins
}

function checkedCount(count: number): number {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new Error('Invalid card count')
  }
  return count
}

function ownedCount(state: CollectionState, id: string): number {
  return checkedCount(
    Object.prototype.hasOwnProperty.call(state.owned, id)
      ? state.owned[id]!
      : 0,
  )
}

function nextRevision(state: CollectionState): number {
  if (state.version !== COLLECTION_VERSION) {
    throw new Error('Unsupported collection version')
  }
  return checkedCount(state.revision + 1)
}

// Only call when creating the unique authoritative account record.
export function createCollection(): CollectionState {
  return {
    version: COLLECTION_VERSION,
    revision: 0,
    coins: STARTER_COINS,
    owned: Object.fromEntries(
      COLLECTION_CARDS.filter((card) => card.starterCopies > 0).map((card) => [
        card.id,
        card.starterCopies,
      ]),
    ),
  }
}

export function rarityForRoll(value: number): Rarity {
  if (!Number.isInteger(value) || value < 0 || value >= 100) {
    throw new Error('Invalid rarity roll')
  }
  let remaining = value
  for (const rarity of rarities) {
    if (remaining < RARITY_WEIGHTS[rarity]) return rarity
    remaining -= RARITY_WEIGHTS[rarity]
  }
  throw new Error('Invalid rarity configuration')
}

export function ownsLegalDeck(
  state: CollectionState,
  ids: readonly string[],
): boolean {
  if (!isLegalDeck(ids)) return false
  const used = new Map<string, number>()
  for (const id of ids) {
    const count = (used.get(id) ?? 0) + 1
    if (count > ownedCount(state, id)) return false
    used.set(id, count)
  }
  return true
}

export function openBooster(
  state: CollectionState,
  roll: Roll,
): { state: CollectionState; cards: string[]; newCards: boolean[] } {
  const revision = nextRevision(state)
  const coins = checkedCoins(state.coins)
  if (coins < PACK_PRICE) throw new Error('Not enough coins')
  const cards: string[] = []
  const newCards: boolean[] = []
  const owned = { ...state.owned }
  for (let index = 0; index < PACK_SIZE; index++) {
    const rarity = rarityForRoll(checkedRoll(roll, 100))
    const pool = pools[rarity]
    const id = pool[checkedRoll(roll, pool.length)]!
    cards.push(id)
    newCards.push((owned[id] ?? 0) === 0)
    owned[id] = checkedCount((owned[id] ?? 0) + 1)
  }
  return {
    state: { ...state, revision, coins: coins - PACK_PRICE, owned },
    cards,
    newCards,
  }
}

export function sellableCopies(
  state: CollectionState,
  id: string,
  decks: readonly SavedDeck[],
): number {
  const card = byId.get(id)
  if (!card) throw new Error('Unknown card')
  const current = ownedCount(state, id)
  const deckFloor = Math.max(
    0,
    ...decks.map((deck) => deck.cards.filter((item) => item === id).length),
  )
  return Math.max(0, current - Math.max(1, card.starterCopies, deckFloor))
}

export function sellCopies(
  state: CollectionState,
  id: string,
  count: number,
  decks: readonly SavedDeck[],
): { state: CollectionState; coins: number } {
  const revision = nextRevision(state)
  if (!Number.isSafeInteger(count) || count <= 0) {
    throw new Error('Invalid sale quantity')
  }
  const card = byId.get(id)
  if (!card || count > sellableCopies(state, id, decks)) {
    throw new Error('Protected or insufficient copies')
  }
  const coins = checkedCoins(card.sellValue * count)
  return {
    state: {
      ...state,
      revision,
      coins: checkedCoins(checkedCoins(state.coins) + coins),
      owned: { ...state.owned, [id]: ownedCount(state, id) - count },
    },
    coins,
  }
}
