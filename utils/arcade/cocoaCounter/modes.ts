// Cocoa Counter final modes and durable career progress.
import { mulberry32 } from '../curve'
import { MAIN_VENUES } from './tables'
import type { BonusId } from './tables'

export const COCOA_MEDALS = { noSpill: 1, fullHouse: 2, bigTipper: 4 } as const
export const TIP_MEDAL = 5
export const HANDOFF_POINTS = 300
export const COCOA_BONUSES = [
  'mixup',
  'coconuts',
  'stack',
  'leaves',
  'toast',
] as const satisfies readonly BonusId[]
export const COCOA_MASTERY = [
  {
    id: 'first-clean',
    title: 'Clean Counter',
    hint: 'Finish a shift without spilling',
  },
  {
    id: 'full-house',
    title: 'Full House',
    hint: 'Send every guest home happy',
  },
  {
    id: 'big-tipper',
    title: 'Big Tipper',
    hint: 'Collect five tip coins in one shift',
  },
  {
    id: 'handoff',
    title: 'Better Together',
    hint: 'Catch your partner’s empty mug',
  },
  {
    id: 'daily-clear',
    title: 'Daily Special',
    hint: 'Complete a Daily Special',
  },
  {
    id: 'bonus-bar',
    title: 'Bonus Sampler',
    hint: 'Play all five unlocked bonus rounds',
  },
  {
    id: 'rainbow-tour',
    title: 'Rainbow Regular',
    hint: 'Reach the true ending',
    secret: true,
  },
  {
    id: 'medal-master',
    title: 'Master Barista',
    hint: 'Earn every medal in the 24 tour shifts',
  },
] as const
export const medalKey = (venue: number, shift: number) => venue + ':' + shift
export function dailySpecial(date: Date = new Date()) {
  const day = date.toISOString().slice(0, 10)
  const seed = Number(day.replaceAll('-', ''))
  const rng = mulberry32(seed)
  return {
    day,
    seed,
    venue: Math.floor(rng() * MAIN_VENUES.length),
    shift: 1 + Math.floor(rng() * 4),
  }
}
export function readCocoaMedals(raw: unknown): Record<string, number> {
  const result: Record<string, number> = {}
  if (!raw || typeof raw !== 'object') return result
  for (const [key, value] of Object.entries(raw))
    if (
      /^[0-5]:[1-4]$/.test(key) &&
      typeof value === 'number' &&
      Number.isInteger(value) &&
      value > 0 &&
      value <= 7
    )
      result[key] = value
  return result
}
export function readCocoaBonuses(raw: unknown): BonusId[] {
  return Array.isArray(raw)
    ? COCOA_BONUSES.filter((id) => raw.includes(id))
    : []
}
export function cocoaMedalMask(
  clean: boolean,
  happy: boolean,
  tipCoins: number,
) {
  return (clean ? 1 : 0) | (happy ? 2 : 0) | (tipCoins >= TIP_MEDAL ? 4 : 0)
}
