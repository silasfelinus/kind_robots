import { MAX_SAVE_BYTES, serializedSaveBytes } from '../saves'

export const PATCHES_PER_SEASON = 6
export const SEASON_NAMES = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'] as const
export const SHED_ITEMS = [
  { id: 'buddy', label: 'EXTRA BUDDY', cost: 3, detail: 'ONE SPARE LIFE' },
  { id: 'tool', label: 'LONG PUFF', cost: 3, detail: 'START WITH LONG REACH' },
  { id: 'turnip', label: 'EXTRA TURNIP', cost: 2, detail: 'NEXT GARDEN ONLY' },
  { id: 'dig', label: 'DIGGING GLOVES', cost: 4, detail: 'FASTER DIGGING' },
  {
    id: 'hint',
    label: 'GOLDEN SEED MAP',
    cost: 2,
    detail: 'MARK SPECIAL PATCH',
  },
] as const
export type ShedItem = (typeof SHED_ITEMS)[number]['id']

export type BurrowSave = {
  v: 1
  garden: number
  score: number
  lives: number
  seeds: number
  gloves: number
  tool: boolean
  turnip: boolean
  hint: boolean
  shed: boolean
  golden?: number
  year?: number
  ending?: 'normal' | 'true'
  records?: BurrowRecords
}

export type BurrowRecords = {
  medals: number[]
  times: number[]
  cleared: number
}

export function readBurrowRecords(
  raw: unknown,
  legacyCleared = 0,
): BurrowRecords {
  const r =
    raw && typeof raw === 'object' ? (raw as Partial<BurrowRecords>) : {}
  const values = (input: unknown, max: number) =>
    Array.from({ length: 24 }, (_, i) => {
      const n = Array.isArray(input) ? input[i] : 0
      return typeof n === 'number' &&
        Number.isSafeInteger(n) &&
        n >= 0 &&
        n <= max
        ? n
        : 0
    })
  const cleared =
    typeof r.cleared === 'number' &&
    Number.isInteger(r.cleared) &&
    r.cleared >= 0 &&
    r.cleared <= 24
      ? r.cleared
      : 0
  return {
    medals: values(r.medals, 7),
    times: values(r.times, 60 * 60 * 90),
    cleared: Math.max(cleared, legacyCleared),
  }
}

export function seasonIndex(garden: number) {
  return Math.min(3, Math.floor((garden - 1) / PATCHES_PER_SEASON))
}

export function isSeasonStart(garden: number) {
  return garden >= 1 && garden <= 25 && (garden - 1) % PATCHES_PER_SEASON === 0
}

export function shedPrice(item: ShedItem, garden: number) {
  return (
    SHED_ITEMS.find((entry) => entry.id === item)!.cost + seasonIndex(garden)
  )
}

export function readBurrowSave(raw: unknown): BurrowSave | null {
  const bytes = serializedSaveBytes(raw)
  if (
    !raw ||
    typeof raw !== 'object' ||
    Array.isArray(raw) ||
    bytes === null ||
    bytes > MAX_SAVE_BYTES
  )
    return null
  const v = raw as Partial<BurrowSave>
  const integer = (value: unknown, min: number, max: number): value is number =>
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  if (
    v.v !== 1 ||
    !integer(v.garden, 1, 25) ||
    !isSeasonStart(v.garden) ||
    !integer(v.score, 0, 5_000_000) ||
    !integer(v.lives, 1, 99) ||
    !integer(v.seeds, 0, 999) ||
    !integer(v.gloves, 0, 3) ||
    typeof v.tool !== 'boolean' ||
    typeof v.turnip !== 'boolean' ||
    typeof v.hint !== 'boolean' ||
    typeof v.shed !== 'boolean' ||
    (v.shed && v.garden === 1)
  )
    return null
  if (v.golden !== undefined && !integer(v.golden, 0, 15)) return null
  if (v.year !== undefined && !integer(v.year, 1, 2)) return null
  if (v.ending !== undefined && v.ending !== 'normal' && v.ending !== 'true')
    return null
  return {
    v: 1,
    garden: v.garden,
    score: v.score,
    lives: v.lives,
    seeds: v.seeds,
    gloves: v.gloves,
    tool: v.tool,
    turnip: v.turnip,
    hint: v.hint,
    shed: v.shed,
    ...(v.golden !== undefined ? { golden: v.golden } : {}),
    ...(v.year !== undefined ? { year: v.year } : {}),
    ...(v.ending !== undefined ? { ending: v.ending } : {}),
  }
}
