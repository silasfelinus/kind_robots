import type { CompanionId } from './party'

/**
 * The player's run profile (Silas, 2026-12-08 PT): a difficulty, Rowan's
 * keepsakes chosen at character creation, companion experience and the
 * New Game+ cycle. Rowan stays Rowan; creation chooses what he carried
 * through the mirror, never a new name or look.
 */
export type MemoryDifficulty = 'gentle' | 'fair' | 'cruel'
export type MemoryKeepsake = 'notebook' | 'cardigan' | 'thermos'

export const MEMORY_DIFFICULTIES: Record<
  MemoryDifficulty,
  { title: string; detail: string; art: string }
> = {
  gentle: {
    title: 'Lantern Path',
    detail: 'Foes have a fifth less health.',
    art: '/memory-dungeon/difficulty/gentle.webp',
  },
  fair: {
    title: 'Crossroads',
    detail: 'The game as written.',
    art: '/memory-dungeon/difficulty/fair.webp',
  },
  cruel: {
    title: 'Red Moon',
    detail: 'Foes have more health, so every slip of memory costs more.',
    art: '/memory-dungeon/difficulty/cruel.webp',
  },
}

export const MEMORY_KEEPSAKES: Record<
  MemoryKeepsake,
  { title: string; detail: string; art: string }
> = {
  notebook: {
    title: 'Field notebook',
    detail: 'Rowan writes everything down. +1 focus in every fight.',
    art: '/memory-dungeon/keepsakes/notebook.webp',
  },
  cardigan: {
    title: 'Grey cardigan',
    detail: 'Start every fight with 1 guard raised.',
    art: '/memory-dungeon/keepsakes/cardigan.webp',
  },
  thermos: {
    title: 'Coffee thermos',
    detail: 'Still warm, somehow. +1 health in every fight.',
    art: '/memory-dungeon/keepsakes/thermos.webp',
  },
}

export const MEMORY_DIFFICULTY_IDS = Object.keys(
  MEMORY_DIFFICULTIES,
) as MemoryDifficulty[]
export const MEMORY_KEEPSAKE_IDS = Object.keys(
  MEMORY_KEEPSAKES,
) as MemoryKeepsake[]

/** Keepsakes Rowan may carry: one, and one more for each New Game+ cycle (max all three). */
export function keepsakeSlots(cycle: number): number {
  return Math.min(MEMORY_KEEPSAKE_IDS.length, 1 + Math.max(0, cycle))
}

/* ---------------------------- companion levels ---------------------------- */

export const COMPANION_MAX_LEVEL = 5
/** Total experience needed to reach each level, index = level - 1. */
export const COMPANION_LEVEL_XP = [0, 2, 5, 9, 14] as const

export const COMPANION_PERKS: Record<number, string> = {
  2: '+1 health in fights',
  3: '+1 focus in fights',
  4: '+1 more health in fights',
  5: 'Start fights with 1 guard raised',
}

export function companionLevel(xp: number): number {
  let level = 1
  for (let i = 1; i < COMPANION_LEVEL_XP.length; i++)
    if (xp >= COMPANION_LEVEL_XP[i]!) level = i + 1
  return level
}

/** Experience still needed for the next level, or null at the cap. */
export function companionXpToNext(xp: number): {
  into: number
  span: number
} | null {
  const level = companionLevel(xp)
  if (level >= COMPANION_MAX_LEVEL) return null
  const floor = COMPANION_LEVEL_XP[level - 1]!
  const next = COMPANION_LEVEL_XP[level]!
  return { into: xp - floor, span: next - floor }
}

/* ------------------------------- fight tuning ------------------------------ */

/** What tuned a fight; saved beside the fight so a later settings change never breaks a reload. */
export type CombatTuning = {
  difficulty: MemoryDifficulty
  keepsakes: MemoryKeepsake[]
  companionLevel: number
}

export const NEUTRAL_TUNING: CombatTuning = {
  difficulty: 'fair',
  keepsakes: [],
  companionLevel: 1,
}

export type FightBase = {
  enemy: { name: string; hp: number; attack: number; every: number }
  playerHp: number
  focus: number
}
export type TunedFight = FightBase & { guard: number }

/** The one place a fight's numbers change; start and restore both use it. */
export function tuneFight(base: FightBase, tuning: CombatTuning): TunedFight {
  const { attack, every } = base.enemy
  let hp = base.enemy.hp
  let playerHp = base.playerHp
  let focus = base.focus
  let guard = 0
  if (tuning.difficulty === 'gentle') {
    hp = Math.max(1, Math.round(hp * 0.8))
  } else if (tuning.difficulty === 'cruel') {
    hp += Math.ceil(hp * 0.15)
  }
  const keep = new Set(tuning.keepsakes)
  if (keep.has('notebook')) focus += 1
  if (keep.has('thermos')) playerHp += 1
  if (keep.has('cardigan')) guard += 1
  const level = tuning.companionLevel
  if (level >= 2) playerHp += 1
  if (level >= 3) focus += 1
  if (level >= 4) playerHp += 1
  if (level >= 5) guard += 1
  // Guard banks at most one, however many sources raise it.
  guard = Math.min(1, guard)
  return {
    enemy: { name: base.enemy.name, hp, attack, every },
    playerHp,
    focus,
    guard,
  }
}

/** A saved tuning, validated; absent means the neutral tuning of older saves. */
export function restoreTuning(raw: unknown): CombatTuning | null {
  if (raw === undefined) return { ...NEUTRAL_TUNING, keepsakes: [] }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const t = raw as Partial<CombatTuning>
  if (!MEMORY_DIFFICULTY_IDS.includes(t.difficulty as MemoryDifficulty))
    return null
  if (
    !Array.isArray(t.keepsakes) ||
    t.keepsakes.length > MEMORY_KEEPSAKE_IDS.length ||
    new Set(t.keepsakes).size !== t.keepsakes.length ||
    !t.keepsakes.every((k) => MEMORY_KEEPSAKE_IDS.includes(k))
  )
    return null
  if (
    !Number.isInteger(t.companionLevel) ||
    (t.companionLevel as number) < 1 ||
    (t.companionLevel as number) > COMPANION_MAX_LEVEL
  )
    return null
  return {
    difficulty: t.difficulty as MemoryDifficulty,
    keepsakes: [...(t.keepsakes as MemoryKeepsake[])],
    companionLevel: t.companionLevel as number,
  }
}

/* --------------------------------- profile -------------------------------- */

export const MEMORY_PROFILE_KEY = 'memory-dungeon-profile-v1'

export type MemoryProfile = {
  version: 1
  /** Character creation finished for the current run. */
  created: boolean
  difficulty: MemoryDifficulty
  keepsakes: MemoryKeepsake[]
  /** New Game+ cycles begun; 0 is the first run. */
  cycle: number
  /** Companion experience, kept across New Game+. */
  companions: Partial<Record<CompanionId, number>>
}

const COMPANION_IDS: readonly CompanionId[] = [
  'pip',
  'knight',
  'vesper',
  'scylla',
  'char',
  'oren',
]

export function newProfile(): MemoryProfile {
  return {
    version: 1,
    created: false,
    difficulty: 'fair',
    keepsakes: [],
    cycle: 0,
    companions: {},
  }
}

export function restoreProfile(raw: unknown): MemoryProfile {
  const fresh = newProfile()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fresh
  const p = raw as Partial<MemoryProfile>
  if (p.version !== 1) return fresh
  const cycle =
    Number.isInteger(p.cycle) && (p.cycle as number) >= 0
      ? Math.min(99, p.cycle as number)
      : 0
  const keepsakes = Array.isArray(p.keepsakes)
    ? [...new Set(p.keepsakes)]
        .filter((k): k is MemoryKeepsake => MEMORY_KEEPSAKE_IDS.includes(k))
        .slice(0, keepsakeSlots(cycle))
    : []
  const companions: MemoryProfile['companions'] = {}
  if (p.companions && typeof p.companions === 'object')
    for (const id of COMPANION_IDS) {
      const xp = (p.companions as Record<string, unknown>)[id]
      if (Number.isInteger(xp) && (xp as number) > 0)
        companions[id] = Math.min(999, xp as number)
    }
  return {
    version: 1,
    created: p.created === true,
    difficulty: MEMORY_DIFFICULTY_IDS.includes(p.difficulty as MemoryDifficulty)
      ? (p.difficulty as MemoryDifficulty)
      : 'fair',
    keepsakes,
    cycle,
    companions,
  }
}

export function profileTuning(
  profile: MemoryProfile,
  companion: CompanionId | null,
): CombatTuning {
  return {
    difficulty: profile.difficulty,
    keepsakes: [...profile.keepsakes],
    companionLevel: companion
      ? companionLevel(profile.companions[companion] ?? 0)
      : 1,
  }
}
