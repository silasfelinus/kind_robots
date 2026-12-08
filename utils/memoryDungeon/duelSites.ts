/**
 * Where memory duels happen after Briar (Silas, 2026-12-07 PT). Overworld
 * sites the catalog already calls monsters are fought before their choices
 * open. Hoshimori's sites carry no kind, so its yokai encounters are listed
 * by hand. Every hazard, guardian and climax room of the authored dungeons
 * is fought too. Foe names come from the existing site or room titles, so
 * no new canon is invented here.
 */
import type { DungeonKind } from './authoredDungeon/types'
import type { DuelRequest, DuelStakes } from './duels'
import { worldEvent } from './overworldEventCatalog'

const WORLD_NUMBER: Record<string, number> = {
  e03: 3,
  e04: 4,
  e05: 5,
  e06: 6,
  e07: 7,
  e08: 8,
  e09: 9,
  e10: 10,
  e11: 11,
  e12: 12,
}

/** Hoshimori yokai sites; the warm and night maps have no monster kind. */
export const HOSHIMORI_DUEL_SITES: Readonly<
  Record<'e07' | 'e08', readonly string[]>
> = {
  // Tanuki, Kappa, Tengu, Foxfire, Oni.
  e07: ['2,4', '6,4', '7,1', '6,3', '6,7'],
  // Nurikabe Toll, Tengu, Foxfire, Kappa, and the catalog's one monster.
  e08: ['4,2', '7,1', '6,3', '6,4', '6,6'],
}

export const DUNGEON_WORLD = {
  sublevel: 3,
  drowned: 4,
  works: 5,
  choking: 6,
  furnace: 8,
  'briar-vault': 9,
  'specimen-stacks': 10,
  'well-of-records': 11,
  'brine-tunnel': 12,
} as const

export type DuelDungeon = keyof typeof DUNGEON_WORLD

const ROOM_STAKES: Partial<Record<DungeonKind, DuelStakes>> = {
  hazard: 'threat',
  guardian: 'guardian',
  climax: 'climax',
}

/** True when this overworld site is fought before its choices open. */
export function isDuelSite(experience: string, key: string): boolean {
  if (experience === 'e07' || experience === 'e08')
    return HOSHIMORI_DUEL_SITES[experience].includes(key)
  const event = worldEvent(experience, key)
  return Boolean(event && event.kind === 'monster' && !event.instant)
}

export function siteDuel(
  experience: string,
  key: string | null | undefined,
): DuelRequest | null {
  const world = WORLD_NUMBER[experience]
  if (!world || !key || !isDuelSite(experience, key)) return null
  const event = worldEvent(experience, key)
  if (!event) return null
  return {
    key: `${experience}:${key}`,
    world,
    stakes: 'threat',
    foe: {
      name: event.title,
      place: event.place ?? event.title,
      art: [event.sceneArt.path].filter(Boolean),
    },
  }
}

export function roomDuel(
  dungeon: DuelDungeon,
  dungeonTitle: string,
  room: { id: string; title: string; kind: DungeonKind } | null | undefined,
  art: readonly (string | null | undefined)[] = [],
): DuelRequest | null {
  const stakes = room ? ROOM_STAKES[room.kind] : undefined
  if (!room || !stakes) return null
  return {
    key: `${dungeon}:${room.id}`,
    world: DUNGEON_WORLD[dungeon],
    stakes,
    foe: {
      name: room.title,
      place: dungeonTitle,
      art: art.filter((path): path is string => Boolean(path)),
    },
  }
}
