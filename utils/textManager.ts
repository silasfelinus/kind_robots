// /utils/textManager.ts
//
// Admin Text Manager (text-generation/t-022): shared constants and pure
// helpers for the page, its checkpoint cards and the contract test.

/** Painted splash rendered through the ArtJob queue (conductor
 * projects/text-generation/text-manager-art.yaml). */
export const TEXT_MANAGER_SPLASH = '/images/admin/text-manager/splash-a.webp'

export const TEXT_MANAGER_VIEWS = ['compose', 'queue', 'duties', 'ami'] as const
export type TextManagerView = (typeof TEXT_MANAGER_VIEWS)[number]

export function textManagerView(value: unknown): TextManagerView {
  return (TEXT_MANAGER_VIEWS as readonly unknown[]).includes(value)
    ? (value as TextManagerView)
    : 'compose'
}

export const TEXT_MANAGER_PRIORITIES = [
  { label: 'Low', value: -25 },
  { label: 'Normal', value: 0 },
  { label: 'High', value: 25 },
  { label: 'Urgent', value: 50 },
] as const

/** "qwen3:8b" -> "8B"; falls back to the first two letters of the label. */
export function checkpointMonogram(label: string): string {
  const digits = /(\d+(?:\.\d+)?)\s*b\b/i.exec(label)?.[1]
  if (digits) return `${digits}B`
  return (
    label
      .replace(/[^a-z0-9]/gi, '')
      .slice(0, 2)
      .toUpperCase() || '?'
  )
}

export function checkpointSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'size unknown'
  const gib = bytes / 1024 ** 3
  return gib >= 1
    ? `${gib.toFixed(1)} GB`
    : `${Math.round(bytes / 1024 ** 2)} MB`
}

/** A stable hue per checkpoint so each card's art slot is recognisable. */
export function checkpointHue(key: string): number {
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) % 360
  return hash
}
