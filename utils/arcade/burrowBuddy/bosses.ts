// Season Grumps have their own authored arenas, entered only after garden 6/12.
import { COLS, ROWS, parseGarden } from './gardens'
import type { GardenPlan } from './gardens'

export type SeasonBossKind = 'thimble' | 'kettle'
export type SeasonBoss = {
  kind: SeasonBossKind
  phase: 1 | 2 | 3
  hp: number
  ticks: number
  x: number
  y: number
  lastPuff: number
  steamRow: number
}

export const BOSS_NAMES = {
  thimble: 'QUEEN THIMBLE',
  kettle: 'OLD KETTLE',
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
} as const

export function bossForGarden(level: number): SeasonBossKind | null {
  return level === 6 ? 'thimble' : level === 12 ? 'kettle' : null
}

export function newSeasonBoss(kind: SeasonBossKind): SeasonBoss {
  return {
    kind,
    phase: 1,
    hp: kind === 'thimble' ? 12 : 6,
    ticks: 0,
    x: 8,
    y: 7,
    lastPuff: 0,
    steamRow: 7,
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
  if (kind === 'thimble') {
    for (const y of [3, 4])
      for (const x of [7, 8, 9]) set(x, y, '1')
  } else {
    set(4, 3, 'T')
    set(11, 3, 'T')
  }
  return parseGarden({
    id: kind + '-arena',
    name: BOSS_NAMES[kind],
    season: kind === 'thimble' ? 'spring' : 'summer',
    par: 180,
    escapeAfter: 1_000_000,
    rows: rows.map((row) => row.join('')),
  })
}
