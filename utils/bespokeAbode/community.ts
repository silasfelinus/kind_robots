import { ABODE_ITEM_MAP, ABODE_THEMES, type AbodeThemeKey } from './catalog'
import { weekKey } from './progress'
import type { AbodeRoom } from './save'

export const SHARE_TITLE_MAX = 48
export const SHARE_PAYLOAD_MAX = 120_000
export const SHARES_PER_DAY = 20
export const VOTES_PER_DAY = 300
export const ELO_K = 24
export const PODIUM_MIN_MATCHES = 3

export interface ContestBrief {
  key: string
  title: string
  blurb: string
  theme: AbodeThemeKey | 'any'
  minPieces: number
  maxSize?: number
  night?: boolean
  minDyes?: number
  minStyles?: number
  minSeats?: number
  minLights?: number
  art: string
}

export const CONTEST_BRIEFS: ContestBrief[] = [
  {
    key: 'haunted-honeymoon',
    title: 'Haunted Honeymoon Suite',
    blurb: 'A romantic getaway for two ghosts. Candlelight is mandatory.',
    theme: 'haunted',
    minPieces: 10,
    art: 'goth-coffin-bookcase',
  },
  {
    key: 'villain-breakfast',
    title: 'Villain Breakfast Nook',
    blurb: 'Where world domination starts with a good cup of coffee.',
    theme: 'villain',
    minPieces: 8,
    art: 'villain-swivel-throne',
  },
  {
    key: 'treehouse-library',
    title: 'Treehouse Library',
    blurb: 'Reading nooks among the branches. Mind the owls.',
    theme: 'treehouse',
    minPieces: 10,
    art: 'treehouse-rope-hammock',
  },
  {
    key: 'gilded-tea',
    title: 'Gilded Tea Salon',
    blurb: 'Afternoon tea for someone who owns at least one swan.',
    theme: 'opulent',
    minPieces: 10,
    art: 'opulent-velvet-chaise',
  },
  {
    key: 'kawaii-sleepover',
    title: 'Kawaii Sleepover',
    blurb: 'Pillow forts, plushies and far too many snacks.',
    theme: 'kawaii',
    minPieces: 10,
    art: 'kawaii-bunny-armchair',
  },
  {
    key: 'first-apartment',
    title: 'First Apartment',
    blurb: 'A small room that has to do everything. Make it feel like home.',
    theme: 'conventional',
    minPieces: 8,
    maxSize: 7,
    art: 'conventional-three-seat-sofa',
  },
  {
    key: 'double-feature',
    title: 'Midnight Double Feature',
    blurb: 'Lights down, glow up. A room made for the late show.',
    theme: 'any',
    minPieces: 8,
    night: true,
    minLights: 3,
    art: 'kawaii-cloud-lamp',
  },
  {
    key: 'rainbow-room',
    title: 'Rainbow Room',
    blurb: 'Every colour you can find, in one happy room.',
    theme: 'any',
    minPieces: 10,
    minDyes: 6,
    art: 'kawaii-cloud-lamp',
  },
  {
    key: 'tiny-home',
    title: 'Tiny Home',
    blurb: 'The smallest room, the biggest personality.',
    theme: 'any',
    minPieces: 10,
    maxSize: 6,
    art: 'treehouse-mushroom-stool',
  },
  {
    key: 'mix-it-up',
    title: 'Mix It Up',
    blurb: 'Three styles or more, one room, zero rules.',
    theme: 'any',
    minPieces: 10,
    minStyles: 3,
    art: 'opulent-crystal-chandelier-lamp',
  },
  {
    key: 'reading-nook',
    title: 'Cozy Reading Nook',
    blurb: 'Somewhere to sit, somewhere to read, a lamp to read by.',
    theme: 'any',
    minPieces: 8,
    minSeats: 2,
    minLights: 2,
    art: 'conventional-round-dining-table',
  },
  {
    key: 'party-room',
    title: 'Party Room',
    blurb: 'The room everybody ends up in. Make space to dance.',
    theme: 'any',
    minPieces: 12,
    minDyes: 3,
    art: 'villain-shark-tank',
  },
]

function hash(text: string): number {
  let value = 2166136261
  for (const char of text) {
    value ^= char.charCodeAt(0)
    value = Math.imul(value, 16777619)
  }
  return value >>> 0
}

export function contestKey(date = new Date()): string {
  return weekKey(date)
}

/** Podium ranks in order; each unlocks its placeable trophy (item reward `contest-<medal>`). */
export const ABODE_MEDALS = ['gold', 'silver', 'bronze'] as const
export type AbodeMedal = (typeof ABODE_MEDALS)[number]

export function previousContestKey(date = new Date()): string {
  return weekKey(new Date(date.getTime() - 7 * 86400000))
}

export function briefFor(key: string): ContestBrief {
  return CONTEST_BRIEFS[hash('abode-contest:' + key) % CONTEST_BRIEFS.length]!
}

export function contestEndsAt(date = new Date()): Date {
  const end = new Date(date)
  const day = end.getDay() || 7
  end.setDate(end.getDate() + (8 - day))
  end.setHours(0, 0, 0, 0)
  return end
}

export function briefRules(brief: ContestBrief): string[] {
  const themeTitle =
    brief.theme === 'any'
      ? null
      : ABODE_THEMES.find((theme) => theme.key === brief.theme)?.title
  return [
    themeTitle ? `A ${themeTitle} room` : 'Any style',
    `At least ${brief.minPieces} pieces`,
    brief.maxSize ? `Room ${brief.maxSize}×${brief.maxSize} or smaller` : '',
    brief.night ? 'Lighting set to night' : '',
    brief.minLights ? `At least ${brief.minLights} lights` : '',
    brief.minSeats ? `At least ${brief.minSeats} seats` : '',
    brief.minDyes ? `At least ${brief.minDyes} different dyes` : '',
    brief.minStyles ? `Pieces from ${brief.minStyles}+ styles` : '',
  ].filter(Boolean)
}

export function meetsBrief(
  brief: ContestBrief,
  room: AbodeRoom,
): { ok: boolean; missing: string[] } {
  const missing: string[] = []
  const items = room.items.map((placed) => ({
    placed,
    item: ABODE_ITEM_MAP[placed.item],
  }))
  if (brief.theme !== 'any' && room.theme !== brief.theme)
    missing.push('room style')
  if (room.items.length < brief.minPieces) missing.push('pieces')
  if (brief.maxSize && Math.max(room.width, room.depth) > brief.maxSize)
    missing.push('room size')
  if (brief.night && room.lighting !== 'night') missing.push('night lighting')
  const lights = items.filter(
    (entry) => entry.item?.category === 'lighting' || entry.item?.glows,
  ).length
  if (brief.minLights && lights < brief.minLights) missing.push('lights')
  const seats = items.filter(
    (entry) => entry.item?.category === 'seating',
  ).length
  if (brief.minSeats && seats < brief.minSeats) missing.push('seats')
  const dyes = new Set(
    room.items
      .filter((placed) => placed.dye)
      .map((placed) => Math.round(placed.dye!.hue / 15)),
  ).size
  if (brief.minDyes && dyes < brief.minDyes) missing.push('dyes')
  const styles = new Set(items.map((entry) => entry.item?.theme)).size
  if (brief.minStyles && styles < brief.minStyles) missing.push('styles')
  return { ok: missing.length === 0, missing }
}

export function eloUpdate(winner: number, loser: number, k = ELO_K) {
  const expected = 1 / (1 + Math.pow(10, (loser - winner) / 400))
  const delta = k * (1 - expected)
  return { winner: winner + delta, loser: loser - delta }
}

export function cleanShareTitle(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback
  const text = Array.from(value)
    .filter((char) => {
      const code = char.charCodeAt(0)
      return code >= 32 && code !== 127 && char !== '<' && char !== '>'
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, SHARE_TITLE_MAX)
  return text || fallback
}
