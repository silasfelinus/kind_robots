export const DAILY_DREAM_REFERENCE_KINDS = [
  'dream',
  'vibe',
  'location',
  'character',
  'reward',
  'scenario',
  'bot',
  'project',
] as const

export type DailyDreamReferenceKind =
  (typeof DAILY_DREAM_REFERENCE_KINDS)[number]

export function dailyDreamKey(value: unknown): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(value)) {
    throw new Error('Invalid request or output key.')
  }
  return value
}

