import { CHECKMATE_CHAOS_QUESTS } from '../quests/books/checkmateChaos'
import { questBoard, questPeriodKey } from '../quests/engine'
import type { QuestState } from '../quests/types'

export const QUEST_COIN_PER_STAR = 5

export function collectionQuestId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    [
      ...CHECKMATE_CHAOS_QUESTS.daily,
      ...CHECKMATE_CHAOS_QUESTS.weekly,
      ...CHECKMATE_CHAOS_QUESTS.evergreen,
    ].some((quest) => quest.id === value)
  )
}

export function collectionQuestPeriod(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^(evergreen|(?:W-)?\d{4}-\d{2}-\d{2})$/.test(value)
  )
}

export function collectionQuestBoard(state: QuestState, now: Date) {
  return questBoard(CHECKMATE_CHAOS_QUESTS, state, now).map((entry) => ({
    ...entry,
    period: questPeriodKey(entry.cadence, now),
    coins: entry.quest.stars * QUEST_COIN_PER_STAR,
  }))
}
export type CollectionQuestRow = ReturnType<typeof collectionQuestBoard>[number]
