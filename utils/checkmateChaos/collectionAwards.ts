import {
  COLLECTION_CARDS,
  ownsLegalDeck,
  type CollectionState,
} from './collection'
import { CAMPAIGNS, PUZZLES } from './campaigns'
import { CARD_PUZZLES } from './campaignExtras'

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
  {
    id: 'first-chapter',
    title: 'Opening Gambit',
    description: 'Win a story chapter',
    coins: 25,
    tier: 1,
    art: 'A first sprinkle of candy falling on a single chess square',
  },
  {
    id: 'sugarbomb-victory',
    title: 'Licorice Deposed',
    description: 'Win the Sugarbomb Kingdom campaign',
    coins: 75,
    tier: 2,
    art: 'The Sugarbomb Kingdom celebrating a victorious champion',
  },
  {
    id: 'ashen-victory',
    title: 'Embers Rekindled',
    description: 'Win the Ashen Checkmate campaign',
    coins: 75,
    tier: 2,
    art: 'The Ashen kingdom glowing again after its victory',
  },
  {
    id: 'jackpot-victory',
    title: 'House Always Loses',
    description: 'Win the Jackpot Apocalypse campaign',
    coins: 75,
    tier: 2,
    art: 'The neon Jackpot city lit up by a winning streak',
  },
  {
    id: 'two-roads',
    title: 'Two Roads',
    description: 'Win one campaign through both of its pacts',
    coins: 50,
    tier: 3,
    art: 'A daring glitter path splitting from the main road',
  },
  {
    id: 'first-puzzle',
    title: 'Problem Solver',
    description: 'Solve a puzzle',
    coins: 25,
    tier: 1,
    art: 'A taffy trap sprung on a cornered piece',
  },
  {
    id: 'all-puzzles',
    title: 'Puzzle Master',
    description: 'Solve all 12 puzzles',
    coins: 100,
    tier: 3,
    art: 'A tilting pinball pit of solved chess problems',
  },
  {
    id: 'run-victory',
    title: 'Chaos Champion',
    description: 'Win a solo run',
    coins: 75,
    tier: 2,
    art: 'The final spin of a roulette wheel landing on victory',
  },
  {
    id: 'bold-run',
    title: 'Fortune Favors the Bold',
    description: 'Win a solo run on the bold route',
    coins: 75,
    tier: 3,
    art: 'A high roller pushing every chip onto one square',
  },
] as const

export type CollectionAwardId = (typeof COLLECTION_AWARDS)[number]['id']
export type CollectionAward = (typeof COLLECTION_AWARDS)[number]
type Decks = Readonly<Record<string, readonly string[]>>

// Gameplay badges reuse existing original commissioned plates (receipts in
// server/utils/checkmateChaosArtReceipts.ts) instead of new renders.
export const GAMEPLAY_AWARD_BADGES: Partial<
  Record<CollectionAwardId, { path: string; imageId: number }>
> = {
  'first-chapter': {
    path: '/images/checkmate-chaos/encounters/first-sprinkle.webp',
    imageId: 287097,
  },
  'sugarbomb-victory': {
    path: '/images/checkmate-chaos/endings/sugarbomb-kingdom-victory.webp',
    imageId: 287080,
  },
  'ashen-victory': {
    path: '/images/checkmate-chaos/endings/ashen-checkmate-victory.webp',
    imageId: 287084,
  },
  'jackpot-victory': {
    path: '/images/checkmate-chaos/endings/jackpot-apocalypse-victory.webp',
    imageId: 287088,
  },
  'two-roads': {
    path: '/images/checkmate-chaos/encounters/glitter-dare.webp',
    imageId: 287100,
  },
  'first-puzzle': {
    path: '/images/checkmate-chaos/encounters/taffy-trap.webp',
    imageId: 287098,
  },
  'all-puzzles': {
    path: '/images/checkmate-chaos/encounters/tilt-pit.webp',
    imageId: 287108,
  },
  'run-victory': {
    path: '/images/checkmate-chaos/encounters/final-spin.webp',
    imageId: 287111,
  },
  'bold-run': {
    path: '/images/checkmate-chaos/encounters/high-roller.webp',
    imageId: 287110,
  },
}

export const PUZZLE_COUNT = PUZZLES.length + CARD_PUZZLES.length

function wonBothPacts(milestones: ReadonlySet<string>) {
  return CAMPAIGNS.some((world) =>
    world.pacts.every((pact) =>
      milestones.has('pact:' + world.id + ':' + pact.id),
    ),
  )
}

export function collectionAward(id: unknown): CollectionAward | undefined {
  return COLLECTION_AWARDS.find((award) => award.id === id)
}

export function collectionAwardEligible(
  state: CollectionState,
  id: CollectionAwardId,
  decks: Decks = {},
  milestones: readonly string[] = [],
): boolean {
  const played = new Set(milestones)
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
    case 'first-chapter':
      return milestones.some((entry) => entry.startsWith('chapter:'))
    case 'sugarbomb-victory':
      return played.has('story:sugarbomb-kingdom')
    case 'ashen-victory':
      return played.has('story:ashen-checkmate')
    case 'jackpot-victory':
      return played.has('story:jackpot-apocalypse')
    case 'two-roads':
      return wonBothPacts(played)
    case 'first-puzzle':
      return milestones.some((entry) => entry.startsWith('puzzle:'))
    case 'all-puzzles':
      return (
        milestones.filter((entry) => entry.startsWith('puzzle:')).length >=
        PUZZLE_COUNT
      )
    case 'run-victory':
      return milestones.some((entry) => /^run:[a-z-]+$/.test(entry))
    case 'bold-run':
      return played.has('run-route:bold')
    default:
      return false
  }
}

export function claimCollectionAward(
  state: CollectionState,
  claimed: readonly CollectionAwardId[],
  id: CollectionAwardId,
  decks: Decks = {},
  milestones: readonly string[] = [],
): { state: CollectionState; claimed: CollectionAwardId[]; coins: number } {
  const award = collectionAward(id)
  if (
    !award ||
    claimed.includes(id) ||
    !collectionAwardEligible(state, id, decks, milestones)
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
