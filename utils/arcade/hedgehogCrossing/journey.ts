import type { LaneSpec } from './lanes'
export const BIG_START = 36
export const BIG_CHECKPOINTS = [36, 24, 12] as const
export const BIG_TIME = 60 * 55
export const HEDGE_MODES = [
  'journey',
  'endless',
  'daily',
  'classic',
  'coop',
] as const
export type HedgeMode = (typeof HEDGE_MODES)[number]
export function hedgeDailySeed(day: string): number {
  let seed = 2166136261
  for (const ch of day) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619)
  return seed >>> 0
}
export type HedgeMedals = Record<string, number>
export function crossingMedals(
  fullParade: boolean,
  bumps: number,
  ticks: number,
  par: number,
) {
  return (fullParade ? 1 : 0) | (bumps === 0 ? 2 : 0) | (ticks <= par ? 4 : 0)
}
export type BigKind = 'ring' | 'fair' | 'bridge' | 'harvest' | 'thaw' | 'flood'
const road = (
  row: number,
  kind: LaneSpec['kind'],
  speed: number,
  count = 3,
): LaneSpec => ({
  row,
  kind,
  len: kind === 'bus' ? 2 : 1,
  count,
  speed,
  dir: row % 2 ? 1 : -1,
  ramp: row % 3 === 0 ? 'gold' : row % 3 === 1 ? 'pink' : 'sky',
})
const ride = (
  row: number,
  kind: LaneSpec['kind'],
  speed: number,
): LaneSpec => ({
  row,
  kind,
  len: 4,
  count: 3,
  speed,
  dir: row % 2 ? 1 : -1,
  ramp: 'earth',
})
export const BIG_CROSSINGS = {
  ring: {
    title: 'THE RING ROAD',
    lanes: [
      ...Array.from({ length: 10 }, (_, i) =>
        road(
          35 - i,
          (['car', 'tractor', 'bus', 'racer'] as const)[i % 4]!,
          0.7 + (i % 4) * 0.15,
          i % 4 === 3 ? 2 : 3,
        ),
      ),
      road(22, 'car', 0.8),
      road(21, 'car', 0.8),
      road(20, 'bus', 0.8, 2),
      road(19, 'car', 0.8),
      ride(15, 'log', 0.5),
      ride(14, 'turtles', 0.45),
      ride(13, 'log', 0.65),
      road(10, 'tractor', 0.6),
      road(9, 'car', 0.7),
      ride(5, 'log', 0.6),
      ride(4, 'turtles', 0.5),
      ride(3, 'log', 0.75),
    ],
  },
  fair: {
    title: 'THE FAIR',
    lanes: [
      road(35, 'shopper', 0.6, 4),
      road(34, 'barrel', 0.9),
      road(33, 'shopper', 0.6, 4),
      road(31, 'car', 1.1, 4),
      road(30, 'racer', 1.3, 3),
      road(29, 'car', 0.9, 4),
      ride(26, 'crate', 0.55),
      ride(25, 'crate', 0.55),
      ride(23, 'crate', 0.65),
      ride(22, 'crate', 0.65),
      ride(21, 'crate', 0.65),
      ride(20, 'crate', 0.65),
      road(17, 'barrel', 0.9),
      road(16, 'shopper', 0.6, 4),
      ride(14, 'crate', 0.55),
      ride(13, 'crate', 0.55),
      road(10, 'racer', 1.2, 3),
      road(9, 'car', 0.9),
      road(8, 'racer', 1.2, 3),
      ride(5, 'crate', 0.6),
      ride(4, 'crate', 0.6),
      ride(3, 'crate', 0.6),
    ],
  },
  bridge: {
    title: 'THE SWING BRIDGE',
    lanes: [
      ...Array.from({ length: 10 }, (_, i) =>
        road(35 - i, i % 3 === 0 ? 'train' : 'car', 0.5, 2),
      ),
      ...[23, 22, 21, 20, 19, 17, 16, 15, 14, 13, 10, 9, 8, 7, 5, 4, 3].map(
        (row) =>
          ride(row, row % 3 === 0 ? 'lock' : 'barge', row % 3 === 0 ? 0 : 0.4),
      ),
    ],
  },
  harvest: {
    title: 'THE HARVEST',
    lanes: [
      ...Array.from({ length: 10 }, (_, i) =>
        road(35 - i, i % 2 ? 'combine' : 'sprinkler', 0.4, 2),
      ),
      ...[23, 22, 21, 20, 19, 17, 16, 15, 14, 13].map((row) =>
        road(row, 'combine', 0.4, 2),
      ),
      ...[10, 9, 8, 7, 5, 4, 3].map((row) =>
        ride(row, row % 2 ? 'sheep' : 'ducks', 0.45),
      ),
    ],
  },
  thaw: {
    title: 'THE THAW',
    lanes: [
      ...Array.from({ length: 10 }, (_, i) =>
        road(35 - i, i % 2 ? 'plough' : 'skater', 0.45, 2),
      ),
      ...[23, 22, 21, 20, 19, 17, 16, 15, 14, 13, 10, 9, 8, 7, 5, 4, 3].map(
        (row) => ride(row, row % 2 ? 'floe' : 'ice', row % 2 ? 0.3 : 0),
      ),
    ],
  },
  flood: {
    title: 'THE FLOOD',
    lanes: [
      ...Array.from({ length: 10 }, (_, i) =>
        road(35 - i, i % 3 ? 'car' : 'branch', 0.4, 2),
      ),
      ...[23, 22, 21, 20, 19, 17, 16, 15, 14, 13, 10, 9, 8, 7, 5, 4, 3].map(
        (row) =>
          ride(row, row % 3 === 0 ? 'rope' : 'rapids', row % 3 === 0 ? 0 : 0.6),
      ),
    ],
  },
} satisfies Record<BigKind, { title: string; lanes: LaneSpec[] }>
// No production state mutation: a compact, versioned region-start resume record.
export const PANTRY = [
  { id: 'spare', name: 'SPARE HEDGEHOG', price: 4 },
  { id: 'time', name: '+5 SECONDS', price: 3 },
  { id: 'dash', name: 'EXTRA DASH', price: 4 },
  { id: 'lantern', name: 'LANTERN', price: 5 },
  { id: 'sniffer', name: 'SNIFFER', price: 3 },
] as const
export type PantryItem = (typeof PANTRY)[number]['id']
export type Pantry = Record<PantryItem, number>
export const emptyPantry = (): Pantry => ({
  spare: 0,
  time: 0,
  dash: 0,
  lantern: 0,
  sniffer: 0,
})
export type HedgeSave = {
  v: 1
  level: number
  score: number
  lives: number
  acorns: number
  pantry: Pantry
  continued: boolean
  golden: number[]
  cleared?: 'normal' | 'true'
  spring?: boolean
  medals?: HedgeMedals
}
export function readHedgeSave(raw: unknown): HedgeSave | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const v = raw as Record<string, unknown>
  const integer = (x: unknown, min: number, max: number): x is number =>
    typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max
  if (
    v.v !== 1 ||
    !integer(v.level, 1, 36) ||
    ((v.level - 1) % 5 !== 0 && v.level !== 32) ||
    !integer(v.score, 0, 9999999) ||
    !integer(v.lives, 1, 99) ||
    !integer(v.acorns, 0, 999)
  )
    return null
  const pantry = emptyPantry()
  if (v.pantry && typeof v.pantry === 'object')
    for (const item of PANTRY) {
      const value = (v.pantry as Record<string, unknown>)[item.id]
      if (integer(value, 0, item.id === 'time' ? 3 : 1)) pantry[item.id] = value
    }
  const golden = Array.isArray(v.golden)
    ? [...new Set(v.golden.filter((n): n is number => integer(n, 1, 6)))]
    : []
  return {
    v: 1,
    level: v.level,
    score: v.score,
    lives: v.lives,
    acorns: v.acorns,
    pantry,
    continued: v.continued === true,
    golden,
    ...(v.cleared === 'normal' || v.cleared === 'true'
      ? { cleared: v.cleared }
      : {}),
    medals: Object.fromEntries(
      Object.entries(
        v.medals && typeof v.medals === 'object' ? v.medals : {},
      ).filter(
        ([key, value]) => /^[1-9][0-9]?$/.test(key) && integer(value, 1, 7),
      ),
    ) as HedgeMedals,
    spring:
      v.spring === true && (v.cleared === 'normal' || v.cleared === 'true'),
  }
}

// Independent, time-addressable fixtures shared by physics, forecast and drawing.
export function ringTraffic(tick: number) {
  return Array.from({ length: 4 }, (_, i) => {
    const angle = tick * 0.015 + (i * Math.PI) / 2
    return {
      x: 140 + 100 * Math.cos(angle),
      row: 20.5 + 1.45 * Math.sin(angle),
      angle,
    }
  })
}
export function carouselSeats(row: number, tick: number) {
  return Array.from({ length: 3 }, (_, i) => {
    const angle =
      tick * (row % 2 ? 0.014 : -0.014) + (i * Math.PI * 2) / 3 + row * 0.4
    return { x: 140 + 105 * Math.cos(angle), angle }
  })
}
export function bumperTraffic(row: number, tick: number) {
  return Array.from({ length: 3 }, (_, i) => {
    const angle =
      tick * (0.013 + (row % 3) * 0.003) + (i * Math.PI * 2) / 3 + row
    return { x: 140 + 114 * Math.sin(angle), angle }
  })
}
