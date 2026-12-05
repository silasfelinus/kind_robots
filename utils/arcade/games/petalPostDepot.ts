import { GRAND_DAY, deliveryDay, deliveryStreet } from './petalPostPrimrose'

export const DEPOT_ITEMS = [
  'satchel',
  'bell',
  'cape',
  'wheels',
  'basket',
  'paint',
] as const
export type DepotItem = (typeof DEPOT_ITEMS)[number]
export type Depot = Record<DepotItem, number>
export const DEPOT_NAMES: Record<DepotItem, string> = {
  satchel: 'BIGGER SATCHEL',
  bell: 'PUPPY BELL',
  cape: 'RAIN CAPE',
  wheels: 'SPRINGY WHEELS',
  basket: 'REFILL BASKET',
  paint: 'PAINT JOB',
}
export const DEPOT_COSTS: Record<DepotItem, readonly number[]> = {
  satchel: [225, 450],
  bell: [225],
  cape: [300],
  wheels: [375],
  basket: [300],
  paint: [150, 150],
}

export function emptyDepot(): Depot {
  return { satchel: 0, bell: 0, cape: 0, wheels: 0, basket: 0, paint: 0 }
}

export function depotPrice(depot: Depot, item: DepotItem): number | null {
  return DEPOT_COSTS[item][depot[item]] ?? null
}

export function satchelCapacity(depot: Depot): number {
  return depot.satchel === 2 ? 15 : depot.satchel === 1 ? 12 : 10
}

export const PERFECT_ROUND = 1
export const ALL_REQUESTS = 2
export const NO_TUMBLES = 4
export const GOLDEN_COURSE = 8

export function dayStamps(
  missed: number,
  requests: number,
  met: number,
  tumbles: number,
  golden: boolean,
): number {
  return (
    (missed === 0 ? PERFECT_ROUND : 0) |
    (requests > 0 && met === requests ? ALL_REQUESTS : 0) |
    (tumbles === 0 ? NO_TUMBLES : 0) |
    (golden ? GOLDEN_COURSE : 0)
  )
}

export type SavedHome = { subscriber: boolean; bloom: number; gifts: number }
type Home = SavedHome
export type PetalDifficulty = 'gentle' | 'brisk' | 'busy'
export type PetalSave = {
  v: 1
  day: number
  score: number
  lives: number
  wallet: number
  depot: Depot
  homes: Home[]
  stamps: Record<string, number>
  continued: boolean
  valley?: SavedHome[][]
  cleared?: 'normal' | 'true'
  difficulty?: PetalDifficulty
}
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= min &&
  value <= max

export function isCheckpoint(day: number): boolean {
  return !!deliveryDay(day) && (day % 7 === 1 || day % 7 === 0)
}

export function readPetalSave(raw: unknown): PetalSave | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  if (r.v !== 1 || !integer(r.day, 1, GRAND_DAY) || !isCheckpoint(r.day))
    return null
  if (!integer(r.score, 0, 9_999_999) || !integer(r.lives, 1, 99)) return null
  const day = r.day
  if (!Array.isArray(r.homes) || r.homes.length !== deliveryStreet(day).length)
    return null
  const homes: Home[] = []
  for (const rawHome of r.homes) {
    if (!rawHome || typeof rawHome !== 'object') return null
    const h = rawHome as Record<string, unknown>
    if (
      typeof h.subscriber !== 'boolean' ||
      !integer(h.bloom, 0, 3) ||
      !integer(h.gifts, 0, 2)
    )
      return null
    if (h.subscriber !== h.bloom > 0) return null
    homes.push({ subscriber: h.subscriber, bloom: h.bloom, gifts: h.gifts })
  }
  const depot = emptyDepot()
  const upgrades = r.depot
  if (upgrades && typeof upgrades === 'object' && !Array.isArray(upgrades)) {
    for (const item of DEPOT_ITEMS) {
      const value = (upgrades as Record<string, unknown>)[item]
      if (integer(value, 0, DEPOT_COSTS[item].length)) depot[item] = value
    }
  }
  const stamps: Record<string, number> = {}
  const earned = r.stamps
  if (earned && typeof earned === 'object' && !Array.isArray(earned)) {
    for (let d = 1; d <= 28; d++) {
      const value = (earned as Record<string, unknown>)[String(d)]
      if (integer(value, 1, 15)) stamps[String(d)] = value
    }
  }
  const valley: SavedHome[][] = Array.from({ length: 4 }, (_, district) => {
    const row = Array.isArray(r.valley) ? r.valley[district] : undefined
    if (
      !Array.isArray(row) ||
      row.length !== deliveryStreet((district + 1) * 7).length
    )
      return []
    const valid = row.every(
      (h) =>
        h &&
        typeof h === 'object' &&
        typeof h.subscriber === 'boolean' &&
        integer(h.bloom, 0, 3) &&
        integer(h.gifts, 0, 2) &&
        h.subscriber === h.bloom > 0,
    )
    return valid
      ? row.map(({ subscriber, bloom, gifts }) => ({
          subscriber,
          bloom,
          gifts,
        }))
      : []
  })
  return {
    v: 1,
    day,
    score: r.score,
    lives: r.lives,
    wallet: integer(r.wallet, 0, 999_999) ? r.wallet : 0,
    depot,
    homes,
    stamps,
    continued: r.continued === true,
    difficulty:
      r.difficulty === 'gentle' || r.difficulty === 'busy'
        ? r.difficulty
        : 'brisk',
    valley,
    ...(r.cleared === 'normal' || r.cleared === 'true'
      ? { cleared: r.cleared }
      : {}),
  }
}
