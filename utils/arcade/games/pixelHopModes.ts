// Final Pixel Hop depth pass: deterministic bonus puzzles, Paint War and medals.
import {
  cellKey,
  islandBoard,
  ringBoard,
  type HopBoard,
} from './pixelHopBoards'
import type { Picture } from './pixelHopPlanets'

export const HOP_MASTERY = [
  {
    id: 'clean-hop',
    title: 'Clean Hopper',
    hint: 'Clear a campaign round without a fall or hit',
  },
  {
    id: 'stripe-triple',
    title: 'Triple Stripe',
    hint: 'Earn three distinct row stripes in a round',
  },
  {
    id: 'swift-hop',
    title: 'Speed Painter',
    hint: 'Clear a campaign round under par',
  },
  {
    id: 'golden-brushes',
    title: 'Six Golden Brushes',
    hint: 'Earn every golden brush',
  },
  {
    id: 'painted-planets',
    title: 'Painted Planets',
    hint: 'Calm all six planetary bosses',
  },
  {
    id: 'blank-canvas',
    title: 'The Whole Crew',
    hint: 'Finish the secret planet',
    secret: true,
  },
  {
    id: 'high-five',
    title: 'High Five',
    hint: 'Land together with Pep in co-op',
  },
  {
    id: 'paint-war',
    title: 'Colour Champion',
    hint: 'Win a Paint War outright',
  },
  {
    id: 'puzzle-gallery',
    title: 'Master Artist',
    hint: 'Finish all thirty Picture Puzzles',
  },
  {
    id: 'endless-hopper',
    title: 'Endless Hopper',
    hint: 'Clear 20 Endless Pyramid rounds',
  },
] as const

export const HOP_MEDALS = { clean: 1, combo: 2, swift: 4 } as const
export const WAR_COLORS = ['#fb923c', '#22d3ee', '#e879f9', '#a3e635'] as const
export const WAR_TICKS = 90 * 60
export const WAR_STUN = 60

// Six sets of five hand-authored 5x5 pixel pictures. The square is tilted onto
// the hop lattice; the three paint pots occupy its corners. No RNG or foes.
const ART: readonly (readonly [
  string,
  string,
  string,
  string,
  string,
  string,
])[] = [
  ['SUN', '11211', '12121', '23332', '12121', '11211'],
  ['CANDY', '11211', '12221', '23132', '12221', '11211'],
  ['KITE', '11311', '13231', '32123', '11311', '11211'],
  ['SMILE', '22222', '21312', '21112', '23132', '22322'],
  ['CUPCAKE', '11111', '11311', '13331', '22222', '12221'],
  ['BLOSSOM', '11211', '12321', '23232', '12321', '11211'],
  ['LEAF', '11333', '13223', '32231', '32311', '31111'],
  ['RING', '11211', '12321', '23132', '12321', '11211'],
  ['LADYBUG', '11311', '13331', '32323', '33333', '11311'],
  ['SPROUT', '21112', '22122', '12321', '11311', '11311'],
  ['SNOW', '31113', '13231', '12321', '13231', '31113'],
  ['MITTEN', '11111', '12331', '13331', '23331', '12221'],
  ['COMET', '31111', '23111', '12311', '11231', '11323'],
  ['ICE CROWN', '31313', '33333', '12321', '12221', '11111'],
  ['PENGUIN', '11311', '13331', '32123', '32123', '12221'],
  ['GEAR', '12321', '23332', '33133', '23332', '12321'],
  ['CLOCK', '13331', '31213', '31123', '31113', '13331'],
  ['KEY', '13331', '13131', '13331', '11311', '11322'],
  ['ROBOT', '11311', '33333', '32123', '33333', '13131'],
  ['SPRING', '33331', '11131', '13331', '13111', '13333'],
  ['BUBBLE', '13331', '32113', '31113', '31113', '13331'],
  ['JELLY', '11311', '13331', '33333', '31313', '21212'],
  ['SEAHORSE', '11331', '13321', '11311', '13311', '13111'],
  ['FISH', '11113', '13323', '33233', '13323', '11113'],
  ['SHELL', '11311', '13231', '32123', '32323', '13331'],
  ['HEART', '13131', '33333', '33333', '13331', '11311'],
  ['STAR', '11311', '13331', '33333', '13131', '31113'],
  ['CAT', '31113', '33333', '32323', '33133', '13331'],
  ['RAINBOW', '13331', '32223', '32123', '32123', '11111'],
  ['PIP AND PEP', '13121', '33322', '31321', '33322', '13121'],
]
const PALETTES = [
  ['#4c2a99', '#f472b6', '#fde047'],
  ['#315e43', '#facc15', '#f472b6'],
  ['#304c88', '#67e8f9', '#e0f2fe'],
  ['#52342f', '#67e8f9', '#fbbf24'],
  ['#433575', '#f9a8d4', '#67e8f9'],
  ['#532675', '#fde047', '#f472b6'],
] as const

export const HOP_PUZZLES = ART.map(([name, ...rows], index) => {
  const planet = Math.floor(index / 5)
  const id = 'puzzle-' + (index + 1)
  const board: HopBoard = ringBoard(5, 2)
  // Fill the missing centre of the square ring; the resulting 25 cells
  // are connected and fit the existing nine-row cabinet geometry.
  board.cells.push({ r: 4, c: 2 })
  board.cells.sort((a, b) => a.r - b.r || a.c - b.c)
  board.id = id
  board.discCells = []
  board.target = {}
  board.pots = { '0,0': 1, '4,0': 2, '4,4': 3 }
  for (const cell of board.cells) {
    const key = cellKey(cell.r, cell.c)
    if (!board.pots[key])
      board.target[key] = Number(rows[cell.r - cell.c]![cell.c])
  }
  const picture: Picture = { id, name, palette: PALETTES[planet]! }
  return { planet, board, picture }
})

export function puzzleUnlocked(index: number, reachedPlanet: number) {
  return (
    index >= 0 &&
    index < HOP_PUZZLES.length &&
    HOP_PUZZLES[index]!.planet <= reachedPlanet
  )
}

export function warBoard(index: number): HopBoard {
  return index === 1
    ? { ...islandBoard('war-islands'), special: {} }
    : { ...ringBoard(5, 2), discCells: [] }
}

export function warSpawn(board: HopBoard, seat: number) {
  const sorted = [...board.cells].sort((a, b) => a.r - b.r || a.c - b.c)
  const extrema = [
    sorted[0]!,
    [...sorted].sort((a, b) => b.c - b.r / 2 - (a.c - a.r / 2))[0]!,
    sorted[sorted.length - 1]!,
    [...sorted].sort((a, b) => a.c - a.r / 2 - (b.c - b.r / 2))[0]!,
  ]
  const selected: typeof sorted = []
  for (const candidate of extrema) {
    if (!selected.includes(candidate)) selected.push(candidate)
  }
  while (selected.length < 4) {
    const remaining = sorted.filter((cell) => !selected.includes(cell))
    const separation = (cell: (typeof sorted)[number]) =>
      Math.min(
        ...selected.map(
          (other) => Math.abs(cell.r - other.r) + Math.abs(cell.c - other.c),
        ),
      )
    remaining.sort((a, b) => separation(b) - separation(a))
    selected.push(remaining[0]!)
  }
  return selected[seat % 4]!
}

export function warCounts(
  owners: ReadonlyMap<string, number>,
  seats: number,
): number[] {
  const counts = Array.from({ length: seats }, () => 0)
  for (const owner of owners.values())
    if (owner >= 0 && owner < seats) counts[owner] = counts[owner]! + 1
  return counts
}

export function warWinners(counts: readonly number[]): number[] {
  const most = Math.max(...counts)
  return counts.flatMap((count, i) => (count === most ? [i] : []))
}
