import { EXPANSION_CARDS } from './expansionCards'
import type { PowerId } from './powers'

export type PieceTarget = 'any' | 'minor' | 'p' | 'n' | 'b' | 'r' | 'q'

export type NonKingPiece = 'p' | 'n' | 'b' | 'r' | 'q'

export type InstantEffect =
  | { kind: 'swap'; pieces: [PieceTarget, PieceTarget] }
  | { kind: 'transform'; from: PieceTarget; to: 'n' | 'b' | 'minor' }
  | { kind: 'spawn'; rank: 2 | 3 | 4 }
  | {
      kind: 'shift'
      piece: PieceTarget
      direction: 'sideways' | 'backward' | 'forward' | 'diagonal'
    }
  | {
      kind: 'retire'
      controller: 'opponent'
      filter?: 'temporary' | 'continuous'
    }
  | {
      kind: 'relocate'
      piece: NonKingPiece
      pattern:
        | 'sideways-two'
        | 'backward-two'
        | 'forward-diagonal'
        | 'backward-diagonal'
        | 'knight-leap'
    }
  | {
      kind: 'redeploy'
      piece: NonKingPiece
      pattern: 'second-rank' | 'third-rank' | 'mirror-file' | 'central-four'
    }
  | {
      kind: 'recruit'
      piece: NonKingPiece
      pattern: 'orthogonal' | 'diagonal' | 'knight-leap'
    }
  | { kind: 'sacrifice-redeploy'; sacrifice: NonKingPiece; piece: NonKingPiece }
  | { kind: 'sacrifice-recruit'; piece: 'minor' | 'r' | 'q'; count: 2 | 3 | 4 }
  | { kind: 'split-material'; from: 'n' | 'b' | 'r' | 'q' }
  | {
      kind: 'upgrade-material'
      from: 'n' | 'b' | 'r'
      to: 'r' | 'q'
      sacrifice: 'p' | 'r' | 'b'
    }
  | { kind: 'royal-workshop' }
  | { kind: 'anchor-redeploy'; piece: NonKingPiece; anchor: 'king' | 'queen' }

export type OngoingEffect =
  | { kind: 'spawn-after-move'; scope: 'self' }
  | { kind: 'alternate-destination'; scope: 'opponent' }
  | {
      kind: 'capture-guard'
      scope: 'self'
      piece: NonKingPiece
    }
  | {
      kind: 'restrict-piece'
      scope: 'opponent'
      piece: NonKingPiece
      restriction: 'move' | 'capture' | 'light' | 'dark' | 'center'
    }
  | {
      kind: 'grant-movement'
      scope: 'self'
      piece: NonKingPiece
      pattern:
        | 'sideways-noncapture'
        | 'orthogonal-step'
        | 'diagonal-step'
        | 'knight-leap'
    }
  | {
      kind: 'restrict-global'
      scope: 'opponent'
      restriction: 'castle' | 'double-step' | 'center'
    }
  | { kind: 'power'; scope: 'self' | 'opponent'; power: PowerId }

type CardBase = {
  id: string
  title: string
  points: number
  rules: string
  artPrompt: string
  artPath: string
}

export type CardDefinition = CardBase &
  (
    | { timing: 'instant'; effect: InstantEffect }
    | {
        timing: 'temporary' | 'continuous'
        effect: OngoingEffect
        ruleKey: string
        duration: 'until-owner-next-start' | 'until-retired'
      }
  )

export const CORE_CATALOG_VERSION = 'checkmate-chaos-cards-v1'
export const CATALOG_VERSION = 'checkmate-chaos-cards-v2'
export const DECK_SIZE = 15
export const DECK_POINTS = 30
export const COPY_LIMIT = 2

export const CORE_CARDS: readonly CardDefinition[] = [
  {
    id: 'switcheroo',
    title: 'Switcheroo',
    points: 3,
    rules: 'Swap two friendly non-king pieces.',
    timing: 'instant',
    effect: {
      kind: 'swap',
      pieces: ['any', 'any'],
    },
    artPrompt:
      'Two colorful chess courtiers trading places through a folded checkerboard doorway.',
    artPath: '/images/checkmate-chaos/cards/switcheroo.webp',
  },
  {
    id: 'pawn-parade',
    title: 'Pawn Parade',
    points: 2,
    rules: 'Slide a friendly pawn one square forward onto an empty square.',
    timing: 'instant',
    effect: {
      kind: 'shift',
      piece: 'p',
      direction: 'forward',
    },
    artPrompt: 'Two candy pawn soldiers crossing a striped parade bridge.',
    artPath: '/images/checkmate-chaos/cards/pawn-parade.webp',
  },
  {
    id: 'horse-trade',
    title: 'Horse Trade',
    points: 2,
    rules: 'Swap a friendly knight with a friendly pawn.',
    timing: 'instant',
    effect: {
      kind: 'swap',
      pieces: ['n', 'p'],
    },
    artPrompt:
      'A tiny pawn and a horse-headed knight exchange pedestals in a neon stable.',
    artPath: '/images/checkmate-chaos/cards/horse-trade.webp',
  },
  {
    id: 'bishop-bargain',
    title: 'Bishop Bargain',
    points: 2,
    rules: 'Swap a friendly bishop with a friendly pawn.',
    timing: 'instant',
    effect: {
      kind: 'swap',
      pieces: ['b', 'p'],
    },
    artPrompt:
      'A bishop and pawn exchange places in an illuminated cathedral aisle.',
    artPath: '/images/checkmate-chaos/cards/bishop-bargain.webp',
  },
  {
    id: 'rook-relay',
    title: 'Rook Relay',
    points: 3,
    rules: 'Swap a friendly rook with a friendly pawn.',
    timing: 'instant',
    effect: {
      kind: 'swap',
      pieces: ['r', 'p'],
    },
    artPrompt:
      'A mobile tower and a pawn trade platforms on a brass mechanical lift.',
    artPath: '/images/checkmate-chaos/cards/rook-relay.webp',
  },
  {
    id: 'court-dance',
    title: 'Court Dance',
    points: 2,
    rules: 'Swap a friendly knight with a friendly bishop.',
    timing: 'instant',
    effect: {
      kind: 'swap',
      pieces: ['n', 'b'],
    },
    artPrompt:
      'A knight and bishop execute an elegant mirrored dance across chess tiles.',
    artPath: '/images/checkmate-chaos/cards/court-dance.webp',
  },
  {
    id: 'change-of-plans',
    title: 'Change of Plans',
    points: 2,
    rules: 'Turn a friendly bishop into a knight.',
    timing: 'instant',
    effect: {
      kind: 'transform',
      from: 'b',
      to: 'n',
    },
    artPrompt:
      'A crystalline bishop unfolds into a whimsical horse-headed knight.',
    artPath: '/images/checkmate-chaos/cards/change-of-plans.webp',
  },
  {
    id: 'new-vocation',
    title: 'New Vocation',
    points: 2,
    rules: 'Turn a friendly knight into a bishop.',
    timing: 'instant',
    effect: {
      kind: 'transform',
      from: 'n',
      to: 'b',
    },
    artPrompt:
      'A horse-headed knight sheds its armor to become an iridescent bishop.',
    artPath: '/images/checkmate-chaos/cards/new-vocation.webp',
  },
  {
    id: 'tower-to-trot',
    title: 'Tower to Trot',
    points: 1,
    rules: 'Turn a friendly rook into a knight.',
    timing: 'instant',
    effect: {
      kind: 'transform',
      from: 'r',
      to: 'n',
    },
    artPrompt:
      'A stone rook sprouts a horse-shaped silhouette amid sparkling masonry.',
    artPath: '/images/checkmate-chaos/cards/tower-to-trot.webp',
  },
  {
    id: 'tower-to-temple',
    title: 'Tower to Temple',
    points: 1,
    rules: 'Turn a friendly rook into a bishop.',
    timing: 'instant',
    effect: {
      kind: 'transform',
      from: 'r',
      to: 'b',
    },
    artPrompt:
      'A miniature castle tower transforms into a luminous pointed cathedral piece.',
    artPath: '/images/checkmate-chaos/cards/tower-to-temple.webp',
  },
  {
    id: 'royal-disguise',
    title: 'Royal Disguise',
    points: 1,
    rules: 'Turn a friendly queen into a knight or bishop.',
    timing: 'instant',
    effect: {
      kind: 'transform',
      from: 'q',
      to: 'minor',
    },
    artPrompt:
      "A queen's cloak reveals two playful alternate chess-piece silhouettes.",
    artPath: '/images/checkmate-chaos/cards/royal-disguise.webp',
  },
  {
    id: 'reinforcement',
    title: 'Reinforcement',
    points: 2,
    rules: 'Place a friendly pawn on an empty square in your second rank.',
    timing: 'instant',
    effect: {
      kind: 'spawn',
      rank: 2,
    },
    artPrompt:
      'A new pawn marches out of a candy-colored barracks onto an empty tile.',
    artPath: '/images/checkmate-chaos/cards/reinforcement.webp',
  },
  {
    id: 'advance-party',
    title: 'Advance Party',
    points: 3,
    rules: 'Place a friendly pawn on an empty square in your third rank.',
    timing: 'instant',
    effect: {
      kind: 'spawn',
      rank: 3,
    },
    artPrompt:
      'A brave pawn scout materializes on a glowing forward chess tile.',
    artPath: '/images/checkmate-chaos/cards/advance-party.webp',
  },
  {
    id: 'forward-outpost',
    title: 'Forward Outpost',
    points: 4,
    rules: 'Place a friendly pawn on an empty square in your fourth rank.',
    timing: 'instant',
    effect: {
      kind: 'spawn',
      rank: 4,
    },
    artPrompt:
      'A neon pawn rises from a portable forward outpost on the central board.',
    artPath: '/images/checkmate-chaos/cards/forward-outpost.webp',
  },
  {
    id: 'side-step',
    title: 'Side Step',
    points: 2,
    rules: 'Slide a friendly pawn one square sideways onto an empty square.',
    timing: 'instant',
    effect: {
      kind: 'shift',
      piece: 'p',
      direction: 'sideways',
    },
    artPrompt:
      'A pawn hops sideways across a single bright tile with a ribbon of motion.',
    artPath: '/images/checkmate-chaos/cards/side-step.webp',
  },
  {
    id: 'backstep',
    title: 'Backstep',
    points: 2,
    rules: 'Slide a friendly pawn one square backward onto an empty square.',
    timing: 'instant',
    effect: {
      kind: 'shift',
      piece: 'p',
      direction: 'backward',
    },
    artPrompt: 'A pawn carefully steps backward over a mosaic chess tile.',
    artPath: '/images/checkmate-chaos/cards/backstep.webp',
  },
  {
    id: 'little-detour',
    title: 'Little Detour',
    points: 3,
    rules:
      'Slide a friendly knight or bishop one square diagonally onto an empty square.',
    timing: 'instant',
    effect: {
      kind: 'shift',
      piece: 'minor',
      direction: 'diagonal',
    },
    artPrompt:
      'A knight and bishop discover a luminous diagonal shortcut across the board.',
    artPath: '/images/checkmate-chaos/cards/little-detour.webp',
  },
  {
    id: 'clear-the-air',
    title: 'Clear the Air',
    points: 2,
    rules: 'Retire one opposing ongoing card effect.',
    timing: 'instant',
    effect: {
      kind: 'retire',
      controller: 'opponent',
    },
    artPrompt:
      'A gust of rainbow wind clears a glowing enchantment card from a chess arena.',
    artPath: '/images/checkmate-chaos/cards/clear-the-air.webp',
  },
  {
    id: 'pawn-garden',
    title: 'Pawn Garden',
    points: 4,
    rules:
      'After each of your moves, place a friendly pawn in an eligible empty square.',
    timing: 'continuous',
    effect: {
      kind: 'spawn-after-move',
      scope: 'self',
    },
    ruleKey: 'spawn-after-move',
    duration: 'until-retired',
    artPrompt:
      'A garden of chess pawns grows from sparkling checkerboard soil.',
    artPath: '/images/checkmate-chaos/cards/pawn-garden.webp',
  },
  {
    id: 'light-dark-repeat',
    title: 'Light, Dark, Repeat',
    points: 4,
    rules:
      'Your opponent must alternate destination square colors on their chess moves.',
    timing: 'continuous',
    effect: {
      kind: 'alternate-destination',
      scope: 'opponent',
    },
    ruleKey: 'alternate-destination',
    duration: 'until-retired',
    artPrompt:
      'An alternating trail of illuminated black and white tiles leads into a mysterious chess court.',
    artPath: '/images/checkmate-chaos/cards/light-dark-repeat.webp',
  },
  {
    id: 'rook-guard',
    title: 'Rook Guard',
    points: 3,
    rules: 'Your rooks cannot be captured until your next turn.',
    timing: 'temporary',
    effect: {
      kind: 'capture-guard',
      scope: 'self',
      piece: 'r',
    },
    ruleKey: 'capture-guard:r',
    duration: 'until-owner-next-start',
    artPrompt: 'A stone rook stands within a translucent stained-glass shield.',
    artPath: '/images/checkmate-chaos/cards/rook-guard.webp',
  },
  {
    id: 'bishop-guard',
    title: 'Bishop Guard',
    points: 2,
    rules: 'Your bishops cannot be captured until your next turn.',
    timing: 'temporary',
    effect: {
      kind: 'capture-guard',
      scope: 'self',
      piece: 'b',
    },
    ruleKey: 'capture-guard:b',
    duration: 'until-owner-next-start',
    artPrompt: 'Two ornate bishops shelter beneath a radiant protective arch.',
    artPath: '/images/checkmate-chaos/cards/bishop-guard.webp',
  },
  {
    id: 'knight-guard',
    title: 'Knight Guard',
    points: 2,
    rules: 'Your knights cannot be captured until your next turn.',
    timing: 'temporary',
    effect: {
      kind: 'capture-guard',
      scope: 'self',
      piece: 'n',
    },
    ruleKey: 'capture-guard:n',
    duration: 'until-owner-next-start',
    artPrompt:
      'A pair of horse-headed chess knights wear glowing protective armor.',
    artPath: '/images/checkmate-chaos/cards/knight-guard.webp',
  },
  {
    id: 'pawn-guard',
    title: 'Pawn Guard',
    points: 2,
    rules: 'Your pawns cannot be captured until your next turn.',
    timing: 'temporary',
    effect: {
      kind: 'capture-guard',
      scope: 'self',
      piece: 'p',
    },
    ruleKey: 'capture-guard:p',
    duration: 'until-owner-next-start',
    artPrompt:
      'A row of small pawn soldiers shelters behind a brilliant shield wall.',
    artPath: '/images/checkmate-chaos/cards/pawn-guard.webp',
  },
]

export const CARDS: readonly CardDefinition[] = [
  ...CORE_CARDS,
  ...EXPANSION_CARDS,
]

const cardIndex = new Map(CARDS.map((card) => [card.id, card]))

export function cardById(id: string): CardDefinition | undefined {
  return cardIndex.get(id)
}

export function deckCost(ids: readonly string[]): number | null {
  let total = 0
  for (const id of ids) {
    const card = cardById(id)
    if (!card) return null
    total += card.points
  }
  return total
}

export const DECK_FORMATS = {
  standard: { size: DECK_SIZE, points: DECK_POINTS, copies: COPY_LIMIT },
  compact: { size: 12, points: 24, copies: 1 },
} as const

export type DeckFormat = keyof typeof DECK_FORMATS

export function isLegalDeck(
  ids: readonly string[],
  format: DeckFormat = 'standard',
): boolean {
  if (!Object.hasOwn(DECK_FORMATS, format)) return false
  const limits = DECK_FORMATS[format]
  if (ids.length !== limits.size) return false
  const cost = deckCost(ids)
  if (cost === null || cost > limits.points) return false
  const counts = new Map<string, number>()
  for (const id of ids) {
    const count = (counts.get(id) ?? 0) + 1
    if (count > limits.copies) return false
    counts.set(id, count)
  }
  return true
}

export const STARTER_DECKS = [
  {
    id: 'court-tricks',
    title: 'Court Tricks',
    cards: [
      'pawn-parade',
      'horse-trade',
      'bishop-bargain',
      'court-dance',
      'change-of-plans',
      'new-vocation',
      'tower-to-trot',
      'tower-to-temple',
      'royal-disguise',
      'reinforcement',
      'side-step',
      'backstep',
      'clear-the-air',
      'bishop-guard',
      'knight-guard',
    ],
  },
  {
    id: 'pawn-patrol',
    title: 'Pawn Patrol',
    cards: [
      'pawn-parade',
      'pawn-parade',
      'horse-trade',
      'bishop-bargain',
      'tower-to-trot',
      'tower-to-temple',
      'royal-disguise',
      'reinforcement',
      'reinforcement',
      'advance-party',
      'side-step',
      'backstep',
      'clear-the-air',
      'pawn-guard',
      'pawn-garden',
    ],
  },
] as const

export const DRAFT_POOL = [
  ...CORE_CARDS.map((card) => card.id),
  'pawn-parade',
  'horse-trade',
  'bishop-bargain',
  'reinforcement',
  'tower-to-trot',
  'clear-the-air',
]
