/**
 * Painted HUD icons for Memory Dungeon play surfaces (Silas, 2026-12-08 PT,
 * asked whether the HUD's emoji should become painted icons: "absolutely").
 * Each name has a painting at public/memory-dungeon/icons/<name>.webp; the
 * glyph is only a fallback while an image fails to load.
 */
export const MEMORY_HUD_GLYPHS = {
  heart: '❤',
  focus: '✦',
  guard: '⛨',
  strike: '⚔',
  cooldown: '⏳',
  wildflower: '🌼',
  lantern: '🏮',
  chime: '🔔',
  battery: '🔦',
  evidence: '◎',
  trust: '✦',
  danger: '✕',
  disarm: '⚒',
  compass: '🧭',
  leaf: '🍃',
  sun: '☀',
  camp: '⛺',
  merchant: '🏡',
  dungeon: '🏰',
  chest: '🎁',
  puzzle: '✨',
  sealed: '🔒',
  enemy: '⚔',
  gate: '🌿',
  rune: '🪨',
} as const

export type MemoryHudIcon = keyof typeof MEMORY_HUD_GLYPHS

export const MEMORY_HUD_ICONS = Object.keys(
  MEMORY_HUD_GLYPHS,
) as MemoryHudIcon[]

export function memoryHudIconPath(name: MemoryHudIcon): string {
  return `/memory-dungeon/icons/${name}.webp`
}
