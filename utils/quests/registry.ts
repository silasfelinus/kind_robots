/**
 * Quest books by game. A game adopts quests by adding its book here and
 * reporting its metrics through the quest store; it does not fork the engine,
 * the store or the board.
 */
import { RAINBOW_SPACE_PRINCESS_QUESTS } from './books/rainbowSpacePrincess'
import { MEMORY_DUNGEON_QUESTS } from './books/memoryDungeon'
import { DEEPHEART_QUESTS } from './books/deepheart'
import { PROM_QUESTS } from './books/cometCityAcademy'
import { TACTICS_QUESTS } from './books/everyVillainTactics'
import { RULER_HOOKED_QUESTS } from './books/rulerHooked'
import { TAROT_QUESTS } from './books/tarotStudio'
import { SPACE_COUCH_QUESTS } from './books/gameOfCaptains'
import { SUPERFAMOUS_QUESTS } from './books/superfamous'
import { CHECKMATE_CHAOS_QUESTS } from './books/checkmateChaos'
import { PLUMBER_QUESTS } from './books/savePlumber'
import { SHIFTING_LANDS_QUESTS } from './books/shiftingLands'
import { SHIFTING_DESKS_QUESTS } from './books/shiftingDesks'
import { MONSTRIQUE_QUESTS } from './books/monstrique'
import { EMPEROR_QUESTS } from './books/emperorOfDust'
import { CRYSTAL_STREET_QUESTS } from './books/crystalStreet'
import { CTHULHUQUARIUM_QUESTS } from './books/cthulhuquarium'
import { BHOP_RING_QUESTS } from './books/bhopRing'
import { ECOTONE_QUESTS } from './books/ecotone'
import { ZUZU_GAMEBOOK_QUESTS } from './books/zuzuGamebook'
import type { QuestBook } from './types'

const books: QuestBook[] = [
  RAINBOW_SPACE_PRINCESS_QUESTS,
  CHECKMATE_CHAOS_QUESTS,
  MEMORY_DUNGEON_QUESTS,
  PROM_QUESTS,
  TACTICS_QUESTS,
  RULER_HOOKED_QUESTS,
  TAROT_QUESTS,
  SPACE_COUCH_QUESTS,
  DEEPHEART_QUESTS,
  SUPERFAMOUS_QUESTS,
  PLUMBER_QUESTS,
  SHIFTING_LANDS_QUESTS,
  SHIFTING_DESKS_QUESTS,
  MONSTRIQUE_QUESTS,
  EMPEROR_QUESTS,
  CRYSTAL_STREET_QUESTS,
  CTHULHUQUARIUM_QUESTS,
  BHOP_RING_QUESTS,
  ECOTONE_QUESTS,
  ZUZU_GAMEBOOK_QUESTS,
]

export const QUEST_BOOKS: Readonly<Record<string, QuestBook>> =
  Object.fromEntries(books.map((book) => [book.game, book]))

export const questBookBySlug = (slug: string): QuestBook | null =>
  Object.hasOwn(QUEST_BOOKS, slug) ? QUEST_BOOKS[slug]! : null

/** Where a game's quest progress lives on a device. Shared saves carry it. */
export const questStorageKey = (slug: string) => 'kr-quests:' + slug
