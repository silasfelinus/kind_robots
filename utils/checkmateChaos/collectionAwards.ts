import { COLLECTION_CARDS, type CollectionState } from './collection'

export const COLLECTION_AWARDS = [
  {
    id: 'booster-beginner',
    title: 'First Booster',
    description: 'Own any expansion card',
    coins: 25,
  },
  {
    id: 'collector',
    title: 'Curious Collector',
    description: 'Own 40 distinct cards',
    coins: 50,
  },
] as const

export type CollectionAwardId = (typeof COLLECTION_AWARDS)[number]['id']
export type CollectionAward = (typeof COLLECTION_AWARDS)[number]

export function collectionAward(id: unknown): CollectionAward | undefined {
  return COLLECTION_AWARDS.find((award) => award.id === id)
}

export function collectionAwardEligible(
  state: CollectionState,
  id: CollectionAwardId,
): boolean {
  if (id === 'booster-beginner') {
    return COLLECTION_CARDS.some(
      (card) => card.packEligible && (state.owned[card.id] ?? 0) > 0,
    )
  }
  if (id === 'collector') {
    return (
      COLLECTION_CARDS.filter((card) => (state.owned[card.id] ?? 0) > 0)
        .length >= 40
    )
  }
  return false
}

export function claimCollectionAward(
  state: CollectionState,
  claimed: readonly CollectionAwardId[],
  id: CollectionAwardId,
): { state: CollectionState; claimed: CollectionAwardId[]; coins: number } {
  const award = collectionAward(id)
  if (!award || claimed.includes(id) || !collectionAwardEligible(state, id)) {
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
