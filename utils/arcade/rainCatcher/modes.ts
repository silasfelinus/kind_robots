import { mulberry32 } from '../curve'
export const RAIN_MEDALS = { clean: 1, chain: 2, bloom: 4 } as const
export type RainMode = 'tour' | 'classic' | 'daily'
export type RainChoice = 'continue' | 'new' | 'classic' | 'daily' | 'medals'
export const DAILY_WAVES = 5
export function forecastDate(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}
export function dailyForecast(day: string) {
  let hash = 2166136261
  for (const char of day) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return mulberry32(hash >>> 0)
}
export function readRainRecords(raw: unknown) {
  const r =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const medals = Array.from({ length: 6 }, (_, i) => {
    const n = Array.isArray(r.medals) ? r.medals[i] : 0
    return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 7
      ? n
      : 0
  })
  const dailyDate =
    typeof r.dailyDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.dailyDate)
      ? r.dailyDate
      : ''
  const dailyBest =
    typeof r.dailyBest === 'number' &&
    Number.isSafeInteger(r.dailyBest) &&
    r.dailyBest >= 0 &&
    r.dailyBest <= 3000000
      ? r.dailyBest
      : 0
  return { medals, dailyDate, dailyBest }
}
