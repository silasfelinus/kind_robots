export const PORTRAIT_VARIANT_SLOTS = {
  serendipity: ['serendipityAttentiveLow', 'serendipityAttentiveModerate'],
  sabrina: ['sabrinaAttentiveLow', 'sabrinaAttentiveModerate'],
} as const

export type PortraitNarrator = keyof typeof PORTRAIT_VARIANT_SLOTS
export type PortraitVariantSlot =
  (typeof PORTRAIT_VARIANT_SLOTS)[PortraitNarrator][number]

export const PORTRAIT_MODES = ['static', 'timed', 'reactive'] as const
export const PORTRAIT_INTERVALS = [30, 60, 120] as const
export type PortraitMode = (typeof PORTRAIT_MODES)[number]
export type PortraitInterval = (typeof PORTRAIT_INTERVALS)[number]
export type PortraitPreference = {
  mode: PortraitMode
  seconds: PortraitInterval
}

export function portraitPreference(value: unknown): PortraitPreference {
  if (!value || typeof value !== 'object')
    return { mode: 'static', seconds: 60 }
  const raw = value as Record<string, unknown>
  const mode = PORTRAIT_MODES.find((item) => item === raw.mode) || 'static'
  const seconds = PORTRAIT_INTERVALS.find((item) => item === raw.seconds) || 60
  return { mode, seconds }
}

export function nextPortraitVariant(
  narrator: PortraitNarrator,
  available: readonly PortraitVariantSlot[],
  current: PortraitVariantSlot | null,
): PortraitVariantSlot | null {
  const variants: (PortraitVariantSlot | null)[] = [
    null,
    ...PORTRAIT_VARIANT_SLOTS[narrator].filter((slot) =>
      available.includes(slot),
    ),
  ]
  const index = variants.indexOf(current)
  return variants[(index + 1) % variants.length] ?? null
}

export function portraitPreferenceKey(accountId: number) {
  return 'serendipity:portrait-playback:' + accountId
}
