import {
  COLLECTION_CARDS,
  ownsLegalDeck,
  type CollectionState,
} from './collection'

export const COLLECTION_AWARDS = [
  {
    id: 'booster-beginner',
    title: 'First Booster',
    description: 'Own any expansion card',
    coins: 25,
    tier: 1,
    art: 'An opened booster with a single golden chess card',
  },
  {
    id: 'collector',
    title: 'Curious Collector',
    description: 'Own 40 distinct cards',
    coins: 50,
    tier: 1,
    art: 'An overflowing cabinet of forty card sleeves',
  },
  {
    id: 'common-five',
    title: 'Common Ground',
    description: 'Own five distinct common expansion cards',
    coins: 25,
    tier: 1,
    art: 'Five pawns carrying small banners',
  },
  {
    id: 'uncommon-five',
    title: 'Uncommon Sense',
    description: 'Own five distinct uncommon expansion cards',
    coins: 35,
    tier: 1,
    art: 'Five emerald knights arranged in a fan',
  },
  {
    id: 'rare-first',
    title: 'Rare Find',
    description: 'Own a rare expansion card',
    coins: 30,
    tier: 1,
    art: 'A sapphire rook shining inside a treasure chest',
  },
  {
    id: 'epic-first',
    title: 'Epic Encounter',
    description: 'Own an epic expansion card',
    coins: 50,
    tier: 2,
    art: 'A violet queen emerging from a luminous portal',
  },
  {
    id: 'fifty-cards',
    title: 'Half a Hundred',
    description: 'Own 50 distinct cards',
    coins: 50,
    tier: 2,
    art: 'A tower of fifty illustrated playing cards',
  },
  {
    id: 'eighty-cards',
    title: 'Shelf Life',
    description: 'Own 80 distinct cards',
    coins: 75,
    tier: 2,
    art: 'A chess library with a spiral staircase',
  },
  {
    id: 'hundred-cards',
    title: 'Century Club',
    description: 'Own 100 distinct cards',
    coins: 100,
    tier: 3,
    art: 'A gilded centenary medallion with a chess crown',
  },
  {
    id: 'complete-catalog',
    title: 'Full House',
    description: 'Own all 160 cards',
    coins: 200,
    tier: 3,
    art: 'A full circular mosaic of chess pieces and cards',
  },
  {
    id: 'first-deck',
    title: 'Architect',
    description: 'Save a legal Constructed deck',
    coins: 25,
    tier: 1,
    art: 'An architect knight with a blueprint and fifteen cards',
  },
  {
    id: 'three-decks',
    title: 'Three Ways to Win',
    description: 'Have three saved legal Constructed decks',
    coins: 50,
    tier: 2,
    art: 'Three distinct deck boxes beneath a chessboard',
  },
] as const

export type CollectionAwardId = (typeof COLLECTION_AWARDS)[number]['id']
export type CollectionAward = (typeof COLLECTION_AWARDS)[number]
type Decks = Readonly<Record<string, readonly string[]>>

export function collectionAward(id: unknown): CollectionAward | undefined {
  return COLLECTION_AWARDS.find((award) => award.id === id)
}

export function collectionAwardEligible(
  state: CollectionState,
  id: CollectionAwardId,
  decks: Decks = {},
): boolean {
  const owned = COLLECTION_CARDS.filter(
    (card) => (state.owned[card.id] ?? 0) > 0,
  )
  const expansion = owned.filter((card) => card.packEligible)
  switch (id) {
    case 'booster-beginner':
      return expansion.length > 0
    case 'collector':
      return owned.length >= 40
    case 'common-five':
      return expansion.filter((card) => card.rarity === 'common').length >= 5
    case 'uncommon-five':
      return expansion.filter((card) => card.rarity === 'uncommon').length >= 5
    case 'rare-first':
      return expansion.some((card) => card.rarity === 'rare')
    case 'epic-first':
      return expansion.some((card) => card.rarity === 'epic')
    case 'fifty-cards':
      return owned.length >= 50
    case 'eighty-cards':
      return owned.length >= 80
    case 'hundred-cards':
      return owned.length >= 100
    case 'complete-catalog':
      return owned.length === COLLECTION_CARDS.length
    case 'first-deck':
      return (
        Object.values(decks).filter((cards) => ownsLegalDeck(state, cards))
          .length >= 1
      )
    case 'three-decks':
      return (
        Object.values(decks).filter((cards) => ownsLegalDeck(state, cards))
          .length >= 3
      )
    default:
      return false
  }
}

export function claimCollectionAward(
  state: CollectionState,
  claimed: readonly CollectionAwardId[],
  id: CollectionAwardId,
  decks: Decks = {},
): { state: CollectionState; claimed: CollectionAwardId[]; coins: number } {
  const award = collectionAward(id)
  if (
    !award ||
    claimed.includes(id) ||
    !collectionAwardEligible(state, id, decks)
  ) {
    throw new Error('Collection award unavailable')
  }
  const coins = state.coins + award.coins
  const revision = state.revision + 1
  if (
    !Number.isSafeInteger(coins) ||
    coins < 0 ||
    !Number.isSafeInteger(revision)
  ) {
    throw new Error('Invalid award balance')
  }
  return {
    state: { ...state, coins, revision },
    claimed: [...claimed, id],
    coins: award.coins,
  }
}
