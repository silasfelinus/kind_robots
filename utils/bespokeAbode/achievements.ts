// Bespoke Abode achievements (utils/achievements/catalog/main/bespoke-abode.ts).
// The store calls earnedAchievements after each deed and awards any code not
// already in progress.awarded, so loading a save never re-awards a badge.

import { ABODE_ITEM_MAP, type AbodeThemeKey } from './catalog'
import { collectionByTheme, type AbodeProgress } from './progress'
import type { AbodeRoom } from './save'

export interface AbodeHomeLike {
  rooms: AbodeRoom[]
  starter: string[]
}

const THEME_BADGES: Record<AbodeThemeKey, string> = {
  haunted: 'bespoke-abode-haunted-host',
  villain: 'bespoke-abode-lair-lord',
  opulent: 'bespoke-abode-gilded-age',
  kawaii: 'bespoke-abode-kawaii-overload',
  conventional: 'bespoke-abode-homebody',
  treehouse: 'bespoke-abode-canopy-keeper',
}

function dyeHue(room: AbodeRoom) {
  return room.items
    .filter((placed) => placed.dye)
    .map((placed) => Math.round(placed.dye!.hue / 15))
}

export function earnedAchievements(
  progress: AbodeProgress,
  home: AbodeHomeLike | null,
): string[] {
  const codes: string[] = []
  const add = (ok: boolean, code: string) => {
    if (ok) codes.push(code)
  }
  const stats = progress.stats
  const rooms = home?.rooms ?? []

  add(stats.placed >= 1, 'bespoke-abode-first-piece')
  add((home?.starter.length ?? 0) >= 6, 'bespoke-abode-housewarming')
  add(
    rooms.some((room) => room.items.length >= 10),
    'bespoke-abode-cozy-corner',
  )
  add(
    rooms.some((room) => room.items.length >= 40),
    'bespoke-abode-full-house',
  )
  add(stats.placed >= 500, 'bespoke-abode-big-mover')
  add(stats.dyed >= 25, 'bespoke-abode-dye-hard')
  add(
    rooms.some((room) => new Set(dyeHue(room)).size >= 7),
    'bespoke-abode-rainbow-room',
  )
  add(
    rooms.some((room) => {
      const hues = dyeHue(room)
      if (hues.length < 12) return false
      const counts = new Map<number, number>()
      hues.forEach((hue) => counts.set(hue, (counts.get(hue) ?? 0) + 1))
      return Math.max(...counts.values()) >= 12
    }),
    'bespoke-abode-monochrome',
  )
  add(progress.styles.length >= 6, 'bespoke-abode-style-tourist')
  for (const [theme, code] of Object.entries(THEME_BADGES))
    add(
      rooms.some(
        (room) =>
          room.theme === theme &&
          room.items.filter(
            (placed) => ABODE_ITEM_MAP[placed.item]?.theme === theme,
          ).length >= 15,
      ),
      code,
    )
  add(
    rooms.some(
      (room) =>
        new Set(room.items.map((placed) => ABODE_ITEM_MAP[placed.item]?.theme))
          .size >= 6,
    ),
    'bespoke-abode-mix-master',
  )
  add(
    rooms.some(
      (room) =>
        room.lighting === 'night' &&
        room.items.filter((placed) => ABODE_ITEM_MAP[placed.item]?.glows)
          .length >= 4,
    ),
    'bespoke-abode-night-owl',
  )
  add(
    rooms.some(
      (room) =>
        room.items.filter(
          (placed) => ABODE_ITEM_MAP[placed.item]?.mount === 'wall',
        ).length >= 8,
    ),
    'bespoke-abode-wall-to-wall',
  )
  add(progress.used.length >= 50, 'bespoke-abode-collector')
  add(
    collectionByTheme(progress).some(
      (row) => row.total > 0 && row.found >= row.total,
    ),
    'bespoke-abode-completionist',
  )
  add(stats.dailyDone >= 7, 'bespoke-abode-daily-devotee')
  add(stats.weeklyDone >= 3, 'bespoke-abode-weekly-wonder')
  add(stats.photos >= 10, 'bespoke-abode-shutterbug')
  add(progress.unlocks.length >= 3, 'bespoke-abode-boutique-regular')
  add(rooms.length >= 4, 'bespoke-abode-many-rooms')
  add(stats.shares >= 1, 'bespoke-abode-open-house')
  add(stats.visits >= 10, 'bespoke-abode-social-butterfly')
  add(stats.votes >= 20, 'bespoke-abode-critic')
  add(stats.entries >= 1, 'bespoke-abode-contest-entrant')
  add(stats.wins >= 1, 'bespoke-abode-ribbon-winner')
  return codes.filter((code) => !progress.awarded.includes(code))
}
