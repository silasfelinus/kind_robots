import { OUTPOSTS, SECTION_COUNT } from './course'

export const POD_TYPES = [
  'turret',
  'shield',
  'spring',
  'lamp',
  'magnet',
] as const
export type PodKind = (typeof POD_TYPES)[number]
export type Pod = { kind: PodKind; cargo: boolean }
export type TrailPoint = { x: number; alt: number }
export const POD_LIMIT = 3
export const POD_SPACING = 19
export const POD_COST = 3
export const ROVER_COST = 5
export const GARAGE_ITEMS = [
  'TURRET POD',
  'SHIELD POD',
  'SPRING POD',
  'LAMP POD',
  'MAGNET POD',
  'SPARE ROVER',
  'WIDE TYRES',
  'PAINT JOB',
  'ROUTE SCOUT',
  'DEPART',
  'RIDGE ROAD',
  'CANYON ROAD',
] as const

export function resetTrail(x: number): TrailPoint[] {
  return [
    { x: x - POD_SPACING * POD_LIMIT, alt: 0 },
    { x, alt: 0 },
  ]
}

export function recordTrail(trail: TrailPoint[], point: TrailPoint): void {
  const last = trail[trail.length - 1]
  if (last && point.x <= last.x) return
  trail.push(point)
  const oldest = point.x - POD_SPACING * POD_LIMIT - 4
  while (trail.length > 2 && trail[1]!.x < oldest) trail.shift()
}

export function podPosition(
  trail: readonly TrailPoint[],
  roverX: number,
  index: number,
): TrailPoint {
  const x = roverX - POD_SPACING * (index + 1)
  const after = trail.findIndex((p) => p.x >= x)
  if (after <= 0) return { x, alt: trail[0]?.alt ?? 0 }
  const a = trail[after - 1]!
  const b = trail[after]!
  return { x, alt: a.alt + ((x - a.x) / (b.x - a.x)) * (b.alt - a.alt) }
}

export type RallySave = {
  v: 1
  section: number
  score: number
  lives: number
  goodwill: number
  garage: boolean
  tyres: boolean
  paint: number
  scout: boolean
  pods: Pod[]
  route?: 'ridge' | 'canyon'
  gems?: number[]
  rallyCleared?: boolean
  usedTandem?: boolean
  championship?: boolean
  championshipCleared?: boolean
  trueEnding?: boolean
  splits?: Record<string, number>
  stamps?: Record<string, number>
}

const integer = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max

export function readRallySave(raw: unknown): RallySave | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<RallySave>
  if (
    s.v !== 1 ||
    !integer(s.section, 1, SECTION_COUNT) ||
    (s.section !== 1 && !OUTPOSTS.includes(s.section - 2)) ||
    !integer(s.score, 0, 2_000_000) ||
    !integer(s.lives, 1, 99) ||
    !integer(s.goodwill, 0, 999) ||
    !Array.isArray(s.pods) ||
    s.pods.length > POD_LIMIT ||
    s.pods.some(
      (p) => !p || !POD_TYPES.includes(p.kind) || typeof p.cargo !== 'boolean',
    )
  )
    return null
  const splits: Record<string, number> = {}
  const stamps: Record<string, number> = {}
  for (const course of ['rally', 'championship', 'time']) {
    for (let section = 1; section <= SECTION_COUNT; section++) {
      const key = course + ':' + section
      const ticks = s.splits?.[key]
      const stamp = s.stamps?.[key]
      if (integer(ticks, 1, 360000)) splits[key] = ticks
      if (integer(stamp, 1, 7)) stamps[key] = stamp
    }
  }
  return {
    v: 1,
    section: s.section,
    score: s.score,
    lives: s.lives,
    goodwill: s.goodwill,
    garage: s.garage === true && s.section > 1,
    tyres: s.tyres === true,
    paint: integer(s.paint, 0, 2) ? s.paint : 0,
    scout: s.scout === true,
    pods: s.pods.map((p) => ({ kind: p.kind, cargo: p.cargo })),
    ...(s.route === 'ridge' || s.route === 'canyon' ? { route: s.route } : {}),
    ...(Array.isArray(s.gems)
      ? { gems: [...new Set(s.gems.filter((n) => integer(n, 1, 25)))] }
      : {}),
    ...(s.rallyCleared === true ? { rallyCleared: true } : {}),
    ...(s.usedTandem === true ? { usedTandem: true } : {}),
    ...(s.rallyCleared === true && s.championship === true
      ? { championship: true }
      : {}),
    ...(s.rallyCleared === true && s.championshipCleared === true
      ? { championshipCleared: true }
      : {}),
    ...(s.rallyCleared === true &&
    s.championshipCleared === true &&
    s.trueEnding === true &&
    Array.isArray(s.gems) &&
    new Set(s.gems.filter((n) => integer(n, 1, 25))).size === 25
      ? { trueEnding: true }
      : {}),
    ...(Object.keys(splits).length ? { splits } : {}),
    ...(Object.keys(stamps).length ? { stamps } : {}),
  }
}
