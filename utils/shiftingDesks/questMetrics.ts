/**
 * What a player just did at Consolidated Wellness & Defense, as the named
 * metrics the shared quest board watches (utils/quests/books/shiftingDesks.ts).
 *
 * The store calls these with the run before and after ONE player action, so a
 * metric is counted once for the action that caused it. Loading a save,
 * restoring a backup or reopening the page never passes through here.
 */
import { dailyDateOf } from './daily'
import type { RunState } from './rules'

export const DESK_QUEST_GAME = 'shifting-desks'

/** Metrics for one resolved card (`choose`), from the run before and after. */
export function deskChoiceMetrics(before: RunState, after: RunState): string[] {
  if (after.log.length <= before.log.length) return []
  const entry = after.log[after.log.length - 1]!
  const metrics = ['decision-filed']
  if (entry.dice && entry.success) metrics.push('check-passed')
  if (after.generation > before.generation) metrics.push('successor-sworn-in')
  if (!before.favorUsed && after.favorUsed) metrics.push('favor-called')
  if (!before.mutationUsed && after.mutationUsed) metrics.push('mutation-used')
  if (before.status === 'playing' && after.status !== 'playing') {
    if (after.status === 'department-complete' || after.status === 'complete')
      metrics.push('department-cleared')
    if (after.status === 'complete') metrics.push('board-faced')
    if (after.status === 'complete' || after.status === 'eliminated') {
      metrics.push('run-finished')
      if (dailyDateOf(after.seed)) metrics.push('daily-memo-filed')
    }
  }
  return metrics
}

/** Metrics for opening the sealed envelope's favor or mutation early. */
export function deskInstantMetrics(
  before: RunState,
  after: RunState,
): string[] {
  const metrics: string[] = []
  if (!before.favorUsed && after.favorUsed) metrics.push('favor-called')
  if (!before.mutationUsed && after.mutationUsed) metrics.push('mutation-used')
  return metrics
}

/** Metrics for riding the elevator down to the next floor. */
export function deskDescendMetrics(
  before: RunState,
  after: RunState,
): string[] {
  return before.department !== 'sub-level-zero' &&
    after.department === 'sub-level-zero'
    ? ['sub-level-zero-reached']
    : []
}

/** A durable receipt so an ending is filed once, even after a reset. */
export const deskEndingReceipt = (endingId: string) => 'ending:' + endingId
