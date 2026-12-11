/**
 * What a player just did on Crystal Street, as the named metrics the shared
 * quest board watches (utils/quests/books/crystalStreet.ts).
 *
 * crystalStreetStore.commit() calls this with the week before and after ONE
 * committed move, so each metric is counted once for the move that caused
 * it. load() restores a saved week without committing, so reopening the page
 * or syncing an account save never passes through here.
 */
import { ARC_STEPS } from './rules'
import type { RunState } from './rules'

export const CRYSTAL_QUEST_GAME = 'crystal-street'

export type QuestMetricCount = { metric: string; amount: number }

const recruits = (run: RunState) =>
  run.flags.filter((flag) => flag.startsWith('recruit:')).length
const arcsDone = (run: RunState) =>
  run.flags.filter(
    (flag) => flag.startsWith('arc:') && flag.endsWith(`:${ARC_STEPS}`),
  ).length

/** The metrics one committed move earned, with how many of each. */
export function crystalQuestMetrics(
  before: RunState | null,
  after: RunState,
): QuestMetricCount[] {
  // A new (or different) week is a start, not a played move.
  if (!before || before.seed !== after.seed)
    return after.ending ? [] : [{ metric: 'week-started', amount: 1 }]
  const counts: QuestMetricCount[] = []
  const add = (metric: string, amount: number) => {
    if (amount > 0) counts.push({ metric, amount })
  }
  add('night-won', after.wins - before.wins)
  add('clue-found', after.clues.length - before.clues.length)
  add('friend-made', recruits(after) - recruits(before))
  add('skill-trained', after.trained - before.trained)
  add('arc-finished', arcsDone(after) - arcsDone(before))
  if (!after.ending) add('dawn-reached', after.day - before.day)
  if (
    after.quarters < before.quarters &&
    after.items.length > before.items.length
  )
    add('item-bought', 1)
  if (!before.ending && after.ending) {
    add('week-finished', 1)
    if (after.ending.tier === 'best') add('best-ending', 1)
    if (after.ending.special === 'final-girl') add('final-girl', 1)
  }
  return counts
}
