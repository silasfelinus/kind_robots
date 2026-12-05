import type { InstantTargets } from './boardEffects'
import type { Move } from './chess'

export type CardPuzzle = {
  id: string
  world: string
  title: string
  prompt: string
  fen: string
  cardId: string
  targets: InstantTargets
  witness: Move
  captureSquare: number
}

export const CARD_PUZZLES: readonly CardPuzzle[] = [
  {
    id: 'taffy-horse-trade',
    world: 'sugarbomb-kingdom',
    title: 'Taffy Horse Trade',
    prompt: 'Trade places with a pawn, then capture the licorice rook.',
    fen: '7k/8/8/8/8/1N3r2/3P4/4K3 w - - 0 1',
    cardId: 'horse-trade',
    targets: { squares: [81, 99] },
    witness: { from: 99, to: 85 },
    captureSquare: 85,
  },
  {
    id: 'sugar-glass-shapeshifter',
    world: 'sugarbomb-kingdom',
    title: 'Sugar Glass Shapeshifter',
    prompt: 'Change your bishop into a knight and take the exposed tower.',
    fen: '6k1/8/8/5r2/3B4/8/8/4K3 w - - 0 1',
    cardId: 'change-of-plans',
    targets: { squares: [67] },
    witness: { from: 67, to: 53 },
    captureSquare: 53,
  },
  {
    id: 'ember-parade',
    world: 'ashen-checkmate',
    title: 'Ember Parade',
    prompt: 'Advance a pawn with a card, then take the iron tower diagonally.',
    fen: '7k/8/3r4/8/4P3/8/8/K7 w - - 0 1',
    cardId: 'pawn-parade',
    targets: { squares: [68, 52] },
    witness: { from: 52, to: 35 },
    captureSquare: 35,
  },
  {
    id: 'foundry-ambush',
    world: 'ashen-checkmate',
    title: 'Foundry Ambush',
    prompt:
      'Sacrifice a pawn to forge a rook from your knight, then take the enemy rook.',
    fen: '7k/8/2r5/8/8/2N5/P7/4K3 w - - 0 1',
    cardId: 'knight-foundry',
    targets: { squares: [82, 96] },
    witness: { from: 82, to: 34 },
    captureSquare: 34,
  },
  {
    id: 'neon-mirror',
    world: 'jackpot-apocalypse',
    title: 'Neon Mirror',
    prompt: 'Send your rook through the looking glass and capture its rival.',
    fen: '7k/8/6r1/8/8/8/1R6/K7 w - - 0 1',
    cardId: 'rook-looking-glass',
    targets: { squares: [97, 102] },
    witness: { from: 102, to: 38 },
    captureSquare: 38,
  },
  {
    id: 'midnight-recruit',
    world: 'jackpot-apocalypse',
    title: 'Midnight Recruit',
    prompt:
      'Playing Black, recruit a pawn and use its ordinary capture to take the white rook.',
    fen: '7k/8/4R3/8/8/8/8/K7 b - - 0 1',
    cardId: 'reinforcement',
    targets: { squares: [21] },
    witness: { from: 21, to: 36 },
    captureSquare: 36,
  },
]

export type EndingOutcome = 'victory' | 'objective' | 'retry' | 'defeat'

type EndingPlate = {
  world: string
  outcome: EndingOutcome
  path: string
  prompt: string
}

const plates: readonly [string, EndingOutcome, string][] = [
  [
    'sugarbomb-kingdom',
    'victory',
    'Candy citizens pass a luminous sugar crown from hand to hand beneath a restored peppermint palace, confetti and warm sunrise.',
  ],
  [
    'sugarbomb-kingdom',
    'objective',
    'A brave little pawn receives a medal at a festive candy court, with a crowned monarch watching respectfully from the far end of the table.',
  ],
  [
    'sugarbomb-kingdom',
    'retry',
    'A tiny rebel saves a slice of rainbow cake on a checkerboard table at dusk, an empty chair inviting the champion back.',
  ],
  [
    'sugarbomb-kingdom',
    'defeat',
    'A licorice palace gate closes under purple clouds while a small pawn slips a golden key beneath a striped welcome mat.',
  ],
  [
    'ashen-checkmate',
    'victory',
    'The great iron sentinel lays its hammer on ancient chess tiles and plants green seedlings inside a sunlit ruined cathedral.',
  ],
  [
    'ashen-checkmate',
    'objective',
    'A furnace choir gathers around the triumphant little pawn at the open ash gate, candles glowing in solemn celebration.',
  ],
  [
    'ashen-checkmate',
    'retry',
    'A traveler carries a single warm ember in a lantern through drifting ash, toward the silhouette of a distant cathedral.',
  ],
  [
    'ashen-checkmate',
    'defeat',
    'Ash drifts across a deserted chess courtyard beneath a bell tower; one tiny candle remains alive in a window.',
  ],
  [
    'jackpot-apocalypse',
    'victory',
    'A restored neon city plaza with friends playing chess beneath brilliant public lights, joyful night sky, no casino branding.',
  ],
  [
    'jackpot-apocalypse',
    'objective',
    'Several colorful city blocks glow again as a chess pawn repairs a generator, surrounded by grateful residents.',
  ],
  [
    'jackpot-apocalypse',
    'retry',
    'A hopeful pawn repairs a flickering neon sign beside an empty checkerboard bench, violet blue night and one bright green spark.',
  ],
  [
    'jackpot-apocalypse',
    'defeat',
    'Dark futuristic streets with a dormant generator and little glowing lights in apartment windows, melancholy but hopeful.',
  ],
]

export const ENDING_PLATES: readonly EndingPlate[] = plates.map(
  ([world, outcome, prompt]) => ({
    world,
    outcome,
    path: '/images/checkmate-chaos/endings/' + world + '-' + outcome + '.webp',
    prompt:
      prompt +
      ' Original painted fantasy board-game illustration, landscape composition, no letters, logos, card borders or watermarks.',
  }),
)

export function endingPlate(
  world: string,
  outcome: EndingOutcome,
): EndingPlate {
  const plate = ENDING_PLATES.find(
    (item) => item.world === world && item.outcome === outcome,
  )
  if (!plate) throw new Error('Unknown campaign ending')
  return plate
}
