/**
 * Shared daily, weekly and evergreen quests for the non-arcade games
 * (Silas, 2026-12-01 PT). A game adopts them by registering a quest book in
 * `registry.ts` and reporting what the player does as named metrics; the
 * engine, the store and the board are shared.
 */
export type QuestCadence = 'daily' | 'weekly' | 'evergreen'

export type QuestDef = {
  /** Unique within its book. */
  id: string
  title: string
  /** One line saying what to do, in the game's own words. */
  description: string
  /** The counter this quest watches; games report it with `record`. */
  metric: string
  target: number
  /** Quest stars earned on claim. */
  stars: number
}

export type QuestBook = {
  /** Conductor project slug. */
  game: string
  title: string
  /** Pool the day's quests are drawn from. */
  daily: readonly QuestDef[]
  /** Pool the week's quests are drawn from. */
  weekly: readonly QuestDef[]
  /** Always on; each is completed once. */
  evergreen: readonly QuestDef[]
  /** How many of each pool are offered at a time. Default three. */
  dailyCount?: number
  weeklyCount?: number
}

/** One reset period: its key, what was done in it and what was claimed. */
export type QuestWindow = {
  key: string
  counts: Record<string, number>
  claimed: string[]
}

export type QuestState = {
  version: 1
  daily: QuestWindow
  weekly: QuestWindow
  evergreen: { counts: Record<string, number>; claimed: string[] }
  /** Lifetime stars claimed in this game. */
  stars: number
  /** Optional durable identifiers for once-only evergreen awards. */
  receipts?: string[]
}

export type QuestProgress = {
  quest: QuestDef
  cadence: QuestCadence
  progress: number
  complete: boolean
  claimed: boolean
}
