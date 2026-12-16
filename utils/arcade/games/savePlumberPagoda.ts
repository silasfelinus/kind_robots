import type { StageDef } from './savePlumberLevels'

export const PAGODA_TIER_WIDTH = 40
export const PAGODA_TIERS = [21, 19, 17, 15, 13].map((floor, index) => ({
  from: index * PAGODA_TIER_WIDTH,
  floor,
  vent: index * PAGODA_TIER_WIDTH + 16,
}))

export const PAGODA_CHECKPOINT = PAGODA_TIERS[2]!.from + 7
export const PAGODA_EAVES = {
  lower: { from: 143, to: 148, row: 13 },
  upper: { from: 148, to: 154, row: 11 },
  gear: 151,
}
export const PAGODA_APPROACH_END = 195
export const PAGODA_BELL_LOFT = {
  ladder: 181,
  floor: 7,
  from: 179,
  to: 188,
  roof: 3,
  heart: 180,
  tokens: [182, 184, 186],
}

// Wildwater, "Steeping": a Wild Tap on the third tier past its kettle vent.
// Turned, the keep fills with rising tea over the open bay before the fourth
// tier's wall, and the floating cups become boats that carry her up to the
// Pearl, far above any ordinary jump from the tier.
export const PAGODA_STEEPING = {
  tap: { col: 102, row: 17 },
  pearl: { col: 113, row: 4 },
  tea: { from: 104, to: 118, top: 5, bottom: 16, rise: 240 },
  cups: [
    { col: 105, width: 3 },
    { col: 112, width: 3 },
  ],
}

function pagodaCell(col: number, row: number): string {
  const tier = PAGODA_TIERS[Math.floor(col / PAGODA_TIER_WIDTH)]!
  if (row >= tier.floor) return '#'
  if (row === tier.floor - 1) {
    if (col === 2) return '@'
    if (col === tier.vent) return '^'
    if (col === PAGODA_CHECKPOINT) return 'K'
    if (col === PAGODA_APPROACH_END) return 'G'
    if (col % 8 === 0) return 'o'
  }
  const loft = PAGODA_BELL_LOFT
  if (col === loft.ladder && row >= loft.floor && row < tier.floor) return '|'
  if (row === loft.floor && col >= loft.from && col <= loft.to) return '='
  if (row === loft.roof && col >= loft.from - 1 && col <= loft.to + 1)
    return 'B'
  if (row === loft.floor - 1) {
    if (col === loft.heart) return '+'
    if (loft.tokens.includes(col)) return 'o'
  }
  for (const ledge of [PAGODA_EAVES.lower, PAGODA_EAVES.upper]) {
    if (row === ledge.row && col >= ledge.from && col <= ledge.to) return '='
  }
  if (row === PAGODA_EAVES.upper.row - 1 && col === PAGODA_EAVES.gear)
    return '*'
  return '.'
}

// Isolated approach slice. The temporary finish is not registered on the
// campaign map: the fortress must still end with Sir Steepwell and his Test.
export const PAGODA_APPROACH: StageDef = {
  code: '7-f',
  name: 'Pagoda Keep',
  wildwater: {
    name: 'Steeping',
    tap: PAGODA_STEEPING.tap,
    pearl: PAGODA_STEEPING.pearl,
    steps: [],
    steeping: { ...PAGODA_STEEPING.tea, cups: PAGODA_STEEPING.cups },
  },
  rows: Array.from({ length: 24 }, (_, row) =>
    Array.from({ length: PAGODA_TIERS.length * PAGODA_TIER_WIDTH }, (_, col) =>
      pagodaCell(col, row),
    ).join(''),
  ),
}

// The encounter fixture extends the tested approach. It remains off the
// map until campaign registration and connected victory/timing land.
export const STEEPWELL_ARENA = {
  gate: 202,
  boss: 224,
  floor: 13,
  end: 244,
  boil: [210, 218, 226, 234],
}

// Test, "steam-timed tiers": beaten, Sir Steepwell opens the arena's east
// wall onto four rising tiers, each with its own kettle vent on the tread.
// The top tier pairs two kettles whose shared quiet spell is the only way
// across. Vent phases follow their columns, so each tier is a new beat.
export const PAGODA_STEAM_TEST = {
  tiers: [
    { from: 244, to: 253, floor: 13, vents: [249] },
    { from: 254, to: 263, floor: 12, vents: [259] },
    { from: 264, to: 273, floor: 11, vents: [269] },
    { from: 274, to: 291, floor: 10, vents: [278, 282] },
  ],
  tokens: [246, 256, 266, 286],
  goal: 288,
  end: 292,
}

function steamTestCell(col: number, row: number): string {
  const test = PAGODA_STEAM_TEST
  const top = test.tiers[test.tiers.length - 1]!
  if (col === test.end - 1) return row < top.floor ? 'B' : '#'
  const tier = test.tiers.find((t) => col >= t.from && col <= t.to)!
  if (row >= tier.floor) return '#'
  if (row === tier.floor - 1) {
    if (tier.vents.includes(col)) return '^'
    if (col === test.goal) return 'G'
    if (test.tokens.includes(col)) return 'o'
  }
  return '.'
}

export const PAGODA_STEEPWELL: StageDef = {
  ...PAGODA_APPROACH,
  rows: PAGODA_APPROACH.rows.map((line, row) => {
    const arena = STEEPWELL_ARENA
    const extension = Array.from(
      { length: arena.end - PAGODA_TIERS.length * PAGODA_TIER_WIDTH },
      (_, index) => {
        const col = PAGODA_TIERS.length * PAGODA_TIER_WIDTH + index
        if (row >= arena.floor) return '#'
        if (row === arena.floor - 1) {
          if (col === arena.gate) return 'X'
          if (col === arena.boss) return 'M'
        }
        if (col === arena.end - 1 && row < arena.floor) return 'B'
        return '.'
      },
    ).join('')
    const test = Array.from(
      { length: PAGODA_STEAM_TEST.end - arena.end },
      (_, index) => steamTestCell(arena.end + index, row),
    ).join('')
    return line.replace('G', '.') + extension + test
  }),
}
