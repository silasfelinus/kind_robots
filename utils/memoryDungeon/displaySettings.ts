/**
 * Memory Dungeon reading and comfort settings (main-game standard, conductor
 * memory-dungeon/t-068 settings gap). Saved per browser, apart from the
 * expedition, so changing them never touches progress or checkpoints.
 */
export const MEMORY_DISPLAY_KEY = 'kr-memory-dungeon-display-v1'

export const MEMORY_TEXT_SIZES = [
  { id: 'normal', label: 'Standard' },
  { id: 'large', label: 'Large' },
  { id: 'larger', label: 'Largest' },
] as const

export type MemoryTextSize = (typeof MEMORY_TEXT_SIZES)[number]['id']

export const MEMORY_READING_PACES = [
  { id: 'manual', label: 'Manual', wordsPerMinute: 0 },
  { id: 'slow', label: 'Relaxed', wordsPerMinute: 150 },
  { id: 'normal', label: 'Steady', wordsPerMinute: 230 },
  { id: 'fast', label: 'Quick', wordsPerMinute: 320 },
] as const

export type MemoryReadingPace = (typeof MEMORY_READING_PACES)[number]['id']

/** Time to read a complete illustrated opening panel, never a typing effect.
 * Manual mode has no timer. A minimum dwell avoids flickering short panels.
 */
export function memoryReadingDelay(
  text: string,
  pace: MemoryReadingPace,
): number | null {
  const rate = MEMORY_READING_PACES.find(
    (entry) => entry.id === pace,
  )?.wordsPerMinute
  if (!rate) return null
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(3000, Math.ceil((words * 60000) / rate))
}

export interface MemoryDisplaySettings {
  readingPace: MemoryReadingPace
  textSize: MemoryTextSize
  reducedMotion: boolean
  highContrast: boolean
  musicVolume: number
  effectsVolume: number
  muted: boolean
}

export const MEMORY_DISPLAY_DEFAULTS: Readonly<MemoryDisplaySettings> =
  Object.freeze({
    textSize: 'normal',
    readingPace: 'manual',
    reducedMotion: false,
    highContrast: false,
    musicVolume: 0.3,
    effectsVolume: 0.6,
    muted: false,
  })

/** Accept only known values; anything else falls back to the default. */
export function sanitizeMemoryDisplay(raw: unknown): MemoryDisplaySettings {
  const value =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const textSize = MEMORY_TEXT_SIZES.some((size) => size.id === value.textSize)
    ? (value.textSize as MemoryTextSize)
    : MEMORY_DISPLAY_DEFAULTS.textSize
  const volume = (input: unknown, fallback: number) =>
    typeof input === 'number' && Number.isFinite(input)
      ? Math.max(0, Math.min(1, input))
      : fallback
  const readingPace =
    MEMORY_READING_PACES.find((pace) => pace.id === value.readingPace)?.id ??
    MEMORY_DISPLAY_DEFAULTS.readingPace
  return {
    textSize,
    readingPace,
    reducedMotion: value.reducedMotion === true,
    highContrast: value.highContrast === true,
    musicVolume: volume(value.musicVolume, MEMORY_DISPLAY_DEFAULTS.musicVolume),
    effectsVolume: volume(
      value.effectsVolume,
      MEMORY_DISPLAY_DEFAULTS.effectsVolume,
    ),
    muted: value.muted === true,
  }
}

type DisplayStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function loadMemoryDisplay(
  storage: DisplayStorage | null | undefined,
): MemoryDisplaySettings {
  try {
    const stored = storage?.getItem(MEMORY_DISPLAY_KEY)
    return sanitizeMemoryDisplay(stored ? JSON.parse(stored) : null)
  } catch {
    return { ...MEMORY_DISPLAY_DEFAULTS }
  }
}

export function saveMemoryDisplay(
  storage: DisplayStorage | null | undefined,
  settings: MemoryDisplaySettings,
): void {
  try {
    const clean = sanitizeMemoryDisplay(settings)
    if (
      clean.textSize === MEMORY_DISPLAY_DEFAULTS.textSize &&
      clean.readingPace === MEMORY_DISPLAY_DEFAULTS.readingPace &&
      !clean.reducedMotion &&
      !clean.highContrast &&
      clean.musicVolume === MEMORY_DISPLAY_DEFAULTS.musicVolume &&
      clean.effectsVolume === MEMORY_DISPLAY_DEFAULTS.effectsVolume &&
      !clean.muted
    )
      storage?.removeItem(MEMORY_DISPLAY_KEY)
    else storage?.setItem(MEMORY_DISPLAY_KEY, JSON.stringify(clean))
  } catch {
    // Private windows can refuse storage; the choice still applies this visit.
  }
}

/** Root classes applied to the in-game console; styles in memory-dungeon.css. */
export function memoryDisplayClasses(
  settings: MemoryDisplaySettings,
): string[] {
  const classes: string[] = []
  if (settings.textSize !== 'normal')
    classes.push(`md-text-${settings.textSize}`)
  if (settings.reducedMotion) classes.push('md-reduce-motion')
  if (settings.highContrast) classes.push('md-high-contrast')
  return classes
}
