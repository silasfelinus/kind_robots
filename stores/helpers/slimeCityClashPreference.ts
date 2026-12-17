/** Device-only display preference. Never store account progression here. */
const MOTION_KEY = 'kr-slime-city-reduced-motion-v1'
const CPU_FOE_KEY = 'kr-slime-city-cpu-foe-v1'

/** The CPU deck this device last chose to fight in VS ('random' if none). */
export function readCpuFoePreference(): string {
  if (typeof window === 'undefined') return 'random'
  try {
    const value = window.localStorage.getItem(CPU_FOE_KEY)
    return value && value.length <= 96 ? value : 'random'
  } catch {
    return 'random'
  }
}

export function writeCpuFoePreference(id: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(CPU_FOE_KEY, id)
  } catch {
    // Storage can be disabled; the in-memory choice still works.
  }
}

export function readReducedMotionPreference(): boolean | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(MOTION_KEY)
    return value === 'on' ? true : value === 'off' ? false : null
  } catch {
    return null
  }
}

export function writeReducedMotionPreference(on: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(MOTION_KEY, on ? 'on' : 'off')
  } catch {
    // Storage can be disabled; the in-memory choice still works.
  }
}

const TEXT_KEY = 'kr-slime-city-large-text-v1'

export function readLargeTextPreference(): boolean | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(TEXT_KEY)
    return value === 'on' ? true : value === 'off' ? false : null
  } catch {
    return null
  }
}

export function writeLargeTextPreference(on: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(TEXT_KEY, on ? 'on' : 'off')
  } catch {
    // Storage can be disabled; the in-memory choice still works.
  }
}

const COMBAT_KEY = 'kr-slime-city-large-combat-numbers-v1'

export function readLargeCombatNumbersPreference(): boolean | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(COMBAT_KEY)
    return value === 'on' ? true : value === 'off' ? false : null
  } catch {
    return null
  }
}

export function writeLargeCombatNumbersPreference(on: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(COMBAT_KEY, on ? 'on' : 'off')
  } catch {
    // Storage can be disabled; the in-memory choice still works.
  }
}

const CONTRAST_KEY = 'kr-slime-city-high-contrast-v1'

export function readHighContrastPreference(): boolean | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(CONTRAST_KEY)
    return value === 'on' ? true : value === 'off' ? false : null
  } catch {
    return null
  }
}

export function writeHighContrastPreference(on: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(CONTRAST_KEY, on ? 'on' : 'off')
  } catch {
    // Storage can be disabled; the in-memory choice still works.
  }
}

const SPEED_KEY = 'kr-slime-city-clash-speed-v1'
/** How long the automatic Clash beats (rival plays, alley strikes) linger. */
export type ClashSpeed = 'relaxed' | 'normal' | 'quick'
export const CLASH_SPEEDS: readonly ClashSpeed[] = [
  'relaxed',
  'normal',
  'quick',
]
/** Delay multiplier per speed; reduced motion caps it at the quick pace. */
export const CLASH_SPEED_PACE: Record<ClashSpeed, number> = {
  relaxed: 1.6,
  normal: 1,
  quick: 0.4,
}

export function readClashSpeedPreference(): ClashSpeed | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(SPEED_KEY)
    return value === 'relaxed' || value === 'normal' || value === 'quick'
      ? value
      : null
  } catch {
    return null
  }
}

export function writeClashSpeedPreference(speed: ClashSpeed): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SPEED_KEY, speed)
  } catch {
    // Storage can be disabled; the in-memory choice still works.
  }
}

const SHOW_PAID_KEY = 'kr-slime-city-show-paid-bounties-v1'

/** Slime Board: paid bounties stay hidden unless this device asked for them. */
export function readShowPaidPreference(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(SHOW_PAID_KEY) === 'on'
  } catch {
    return false
  }
}

export function writeShowPaidPreference(on: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SHOW_PAID_KEY, on ? 'on' : 'off')
  } catch {
    // Storage can be disabled; the in-memory choice still works.
  }
}

const AUTO_POWER_KEY = 'kr-slime-city-auto-power-v1'

/** Crews whose power this device fires by itself once OVERCHARGED. */
export function readAutoPowerPreference(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const value: unknown = JSON.parse(
      window.localStorage.getItem(AUTO_POWER_KEY) ?? '[]',
    )
    return Array.isArray(value)
      ? value.filter((team): team is string => typeof team === 'string')
      : []
  } catch {
    return []
  }
}

export function writeAutoPowerPreference(teams: string[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(AUTO_POWER_KEY, JSON.stringify(teams))
  } catch {
    // Storage can be disabled; the in-memory choice still works.
  }
}
