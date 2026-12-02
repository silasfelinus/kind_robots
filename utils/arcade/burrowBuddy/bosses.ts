// Season Grumps have their own authored arenas, entered only after garden 6/12.
import { COLS, ROWS, parseGarden } from './gardens'
import type { GardenPlan } from './gardens'

export type SeasonBossKind =
  'thimble' | 'kettle' | 'tangle' | 'glacier' | 'wiggleworth'
export type SeasonBoss = {
  kind: SeasonBossKind
  phase: 1 | 2 | 3
  hp: number
  ticks: number
  x: number
  y: number
  lastPuff: number
  steamRow: number
  strikeCol: number
}

export const BOSS_NAMES = {
  thimble: 'QUEEN THIMBLE',
  kettle: 'OLD KETTLE',
  tangle: 'THE TANGLE',
  glacier: 'GRANDMOTHER GLACIER',
  wiggleworth: 'WIGGLEWORTH',
} as const

export const BOSS_HINTS = {
  thimble: [
    'PUFF WHEN SHE SURFACES',
    'CLEAR THE GRUBLETS',
    'DROP A SLUMP ON HER',
  ],
  kettle: [
    'DODGE THE STEAM ROW',
    'DROP TURNIPS ON PLATES',
    'DODGE THEN PUFF FROM BELOW',
  ],
  tangle: [
    'DROP SLUMPS ON THE TENDRILS',
    'DIG WATER TO THE HEART',
    'CLEAR THE BLOOM GRUMPS',
  ],
  glacier: [
    'THAW THE ICE AND PUFF',
    'DODGE ICICLES AND PUFF',
    'SLUMP THE ROLLING ICE BALL',
  ],
  wiggleworth: [
    'PUFF EACH GLOWING RING',
    'CLEAR THE FOUR SEASONS',
    'SING WITH LULLABY BUBBLES',
  ],
} as const

export function bossForGarden(level: number): SeasonBossKind | null {
  return (
    (
      {
        6: 'thimble',
        12: 'kettle',
        18: 'tangle',
        24: 'glacier',
        25: 'wiggleworth',
      } as const
    )[level as 6 | 12 | 18 | 24 | 25] ?? null
  )
}

export function newSeasonBoss(kind: SeasonBossKind): SeasonBoss {
  return {
    kind,
    phase: 1,
    hp: kind === 'thimble' ? 12 : kind === 'tangle' ? 2 : 6,
    ticks: 0,
    x: kind === 'tangle' ? 4 : kind === 'wiggleworth' ? 2 : 8,
    y: 7,
    lastPuff: 0,
    steamRow: 7,
    strikeCol: 8,
  }
}

/** Warning, attack and recovery have deliberately generous readable windows. */
export function queenSurfaced(b: SeasonBoss): boolean {
  return b.phase === 2 || b.ticks % 240 >= 48
}

export function kettleSteam(b: SeasonBoss): 'quiet' | 'warn' | 'active' {
  const tick = b.ticks % 180
  return tick < 65 ? 'warn' : tick < 100 ? 'active' : 'quiet'
}

export function kettleCharge(b: SeasonBoss): 'warn' | 'charge' | 'stunned' {
  const tick = b.ticks % 240
  return tick < 65 ? 'warn' : tick < 100 ? 'charge' : 'stunned'
}

export function bossArena(kind: SeasonBossKind): GardenPlan {
  const rows = Array.from({ length: ROWS - 1 }, () =>
    Array<string>(COLS).fill('.'),
  )
  const set = (x: number, y: number, ch: string) => {
    rows[y - 1]![x] = ch
  }
  // A broad chamber and side exits let Buddy dodge row attacks, approach
  // from below, or dig upward to release the overhead soil and turnips.
  for (const y of [6, 7, 8, 9, 10])
    for (let x = 1; x < COLS - 1; x++) set(x, y, '#')
  for (let y = 1; y <= 10; y++) {
    set(1, y, '#')
    set(14, y, '#')
  }
  set(8, 10, '@')
  if (kind === 'thimble' || kind === 'glacier') {
    for (const y of [3, 4]) for (const x of [7, 8, 9]) set(x, y, '1')
  } else if (kind === 'tangle') {
    for (const y of [3, 4]) {
      for (const x of [3, 4, 5]) set(x, y, '1')
      for (const x of [10, 11, 12]) set(x, y, '2')
    }
    set(8, 2, '#')
  } else if (kind === 'wiggleworth') {
    set(4, 3, 'T')
    set(11, 3, 'T')
    set(3, 2, '#')
  } else {
    set(4, 3, 'T')
    set(11, 3, 'T')
  }
  return parseGarden({
    id: kind + '-arena',
    name: BOSS_NAMES[kind],
    season: {
      thimble: 'spring',
      kettle: 'summer',
      tangle: 'autumn',
      glacier: 'winter',
      wiggleworth: 'autumn',
    }[kind] as GardenPlan['season'],
    springs:
      kind === 'tangle'
        ? [{ x: 8, y: 2 }]
        : kind === 'wiggleworth'
          ? [{ x: 3, y: 2 }]
          : [],
    clay: kind === 'wiggleworth' ? [{ x: 1, y: 2, width: 3, height: 8 }] : [],
    dark: kind === 'wiggleworth' ? [{ x: 11, y: 6, width: 4, height: 5 }] : [],
    frost:
      kind === 'glacier'
        ? [{ x: 2, y: 2, width: 12, height: 4 }]
        : kind === 'wiggleworth'
          ? [{ x: 11, y: 2, width: 4, height: 4 }]
          : [],
    icicles:
      kind === 'glacier'
        ? [
            { x: 4, y: 6 },
            { x: 11, y: 6 },
          ]
        : [],
    par: 180,
    escapeAfter: 1_000_000,
    rows: rows.map((row) => row.join('')),
  })
}
