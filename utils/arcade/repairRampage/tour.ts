import { REPAIR_TOWNS } from './towns'
export const TOWN_HALL = [
  { id: 'battery', label: 'BIGGER BATTERY', cost: 4, desc: '20 EXTRA CHARGE' },
  {
    id: 'climb',
    label: 'QUICK CLIMB',
    cost: 3,
    desc: 'TWO FEWER TICKS PER STEP',
  },
  { id: 'chain', label: 'CHAIN TIMER', cost: 3, desc: 'ONE EXTRA SECOND' },
  { id: 'tool', label: 'TOOLBOX', cost: 2, desc: 'START WITH A WRENCH' },
  {
    id: 'hint',
    label: 'POSTCARD HINT',
    cost: 1,
    desc: 'SHOW PERFECT FIX RULE',
  },
] as const
export type Upgrade = (typeof TOWN_HALL)[number]['id']
export const TOWN_MEDALS = [
  { bit: 1, label: 'ALL STANDING' },
  { bit: 2, label: 'LONG CHAIN' },
  { bit: 4, label: 'UNDER PAR' },
] as const
const ALL_MEDALS = TOWN_MEDALS.reduce((mask, medal) => mask | medal.bit, 0)

export function townMedals(
  allStanding: boolean,
  chain: number,
  underPar: boolean,
) {
  return (
    (allStanding ? TOWN_MEDALS[0].bit : 0) |
    (chain >= 5 ? TOWN_MEDALS[1].bit : 0) |
    (underPar ? TOWN_MEDALS[2].bit : 0)
  )
}

export type RepairSave = {
  v: 1
  city: number
  score: number
  lives: number
  charge: number
  letters: number
  upgrades: Upgrade[]
  postcards: Record<string, 1 | 2>
  medals?: Record<string, number>
  trialBest?: Record<string, number>
  wanda: boolean
  tourCleared?: boolean
  trueEnding?: boolean
  encore?: boolean
  ironjaw?: boolean
}
const int = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
export function readRepairSave(raw: unknown): RepairSave | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<RepairSave>
  if (
    s.v !== 1 ||
    !int(s.city, 1, 21) ||
    (s.city - 1) % 5 !== 0 ||
    !int(s.score, 0, 10_000_000) ||
    !int(s.lives, 1, 99) ||
    !int(s.charge, 1, 120) ||
    !int(s.letters, 0, 999)
  )
    return null
  const upgrades = Array.isArray(s.upgrades)
    ? TOWN_HALL.filter((u) => s.upgrades!.includes(u.id)).map((u) => u.id)
    : []
  const postcards: RepairSave['postcards'] = {}
  const medals: NonNullable<RepairSave['medals']> = {}
  const trialBest: Record<string, number> = {}
  for (const t of REPAIR_TOWNS) {
    const n = s.postcards?.[t.id]
    if (n === 1 || n === 2) postcards[t.id] = n
    const mask = s.medals?.[t.id]
    if (int(mask, 1, ALL_MEDALS)) medals[t.id] = mask
    const best = s.trialBest?.[t.id]
    if (int(best, 1, 360000)) trialBest[t.id] = best
  }
  return {
    v: 1,
    city: s.city,
    score: s.score,
    lives: s.lives,
    charge: Math.min(s.charge, upgrades.includes('battery') ? 120 : 100),
    letters: s.letters,
    upgrades,
    postcards,
    ...(Object.keys(medals).length ? { medals } : {}),
    ...(Object.keys(trialBest).length ? { trialBest } : {}),
    wanda: s.wanda === true && s.city >= 6,
    ...(s.tourCleared === true ? { tourCleared: true } : {}),
    ...(s.tourCleared === true &&
    s.trueEnding === true &&
    REPAIR_TOWNS.every((t) => postcards[t.id] === 2)
      ? { trueEnding: true }
      : {}),
    ...(s.tourCleared === true && s.encore === true ? { encore: true } : {}),
    ...(s.ironjaw === true && s.city >= 21 ? { ironjaw: true } : {}),
  }
}
export type BossName = 'wanda' | 'sulk' | 'blimp' | 'ironjaw' | 'storm'
export const BOSS_NAMES: Record<BossName, string> = {
  wanda: 'WRECKING WANDA',
  sulk: 'STORM CLOUD SULK',
  blimp: 'THE BIG BLIMP',
  ironjaw: 'OLD IRONJAW',
  storm: 'THE STORM ITSELF',
}
export function bossForTown(city: number): BossName | null {
  return (
    (['wanda', 'sulk', 'blimp', 'ironjaw', 'storm'] as const)[
      city % 5 === 0 ? (((city - 1) % 25) + 1) / 5 - 1 : -1
    ] ?? null
  )
}
const GOALS: Record<BossName, readonly [number, number, number]> = {
  wanda: [6, 4, 3],
  sulk: [5, 5, 6],
  blimp: [5, 5, 4],
  ironjaw: [6, 4, 5],
  storm: [6, 5, 3],
}
export type BossState = {
  kind: BossName
  phase: 1 | 2 | 3
  tick: number
  goal: number
  progress: number
  target: number
  warn: number
}
export function newStormBoss(kind: BossName): BossState {
  return {
    kind,
    phase: 1,
    tick: 0,
    goal: GOALS[kind][0],
    progress: 0,
    target: 0,
    warn: 0,
  }
}
export function nextBossPhase(b: BossState): boolean {
  if (b.progress < b.goal) return false
  if (b.phase === 3) return true
  b.phase = (b.phase + 1) as 2 | 3
  b.tick = 0
  b.progress = 0
  b.warn = 0
  b.goal = GOALS[b.kind][b.phase - 1]!
  return false
}
export const BOSS_LABELS = {
  wanda: [
    'REPAIR BEHIND THE BALL',
    'FIX THE CRANE CAB',
    'CLIMB THE ARM TO THE CONTROLS',
  ],
  blimp: [
    'REPAIR THROUGH DRONE WAVES',
    'DODGE THE ROW FLASHES',
    'RIDE UP AND PATCH GAS BAGS',
  ],
  ironjaw: [
    'CLIMB BETWEEN STOMPS',
    'REPAIR THE ARM JOINTS',
    'RELIGHT THE CHEST CORE',
  ],
  storm: [
    'REPAIR THROUGH THE WEATHER',
    'AVOID THE LIGHTNING MARK',
    'LIGHT EVERY ROOFTOP',
  ],
  sulk: [
    'REPAIR THE RAIN DAMAGE',
    'FIX AFTER LIGHTNING AND GUSTS',
    'FIX RAINBOW GLASS IN ORDER',
  ],
} as const
