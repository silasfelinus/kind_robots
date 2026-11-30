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
export type RepairSave = {
  v: 1
  city: number
  score: number
  lives: number
  charge: number
  letters: number
  upgrades: Upgrade[]
  postcards: Record<string, 1 | 2>
  wanda: boolean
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
  for (const t of REPAIR_TOWNS) {
    const n = s.postcards?.[t.id]
    if (n === 1 || n === 2) postcards[t.id] = n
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
    wanda: s.wanda === true && s.city >= 6,
  }
}
export type BossName = 'wanda' | 'sulk'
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
    goal: kind === 'wanda' ? 6 : 5,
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
  b.goal = b.kind === 'wanda' ? (b.phase === 2 ? 4 : 3) : b.phase === 2 ? 5 : 6
  return false
}
export const BOSS_LABELS = {
  wanda: [
    'REPAIR BEHIND THE BALL',
    'FIX THE CRANE CAB',
    'CLIMB THE ARM TO THE CONTROLS',
  ],
  sulk: [
    'REPAIR THE RAIN DAMAGE',
    'FIX AFTER LIGHTNING AND GUSTS',
    'FIX RAINBOW GLASS IN ORDER',
  ],
} as const
