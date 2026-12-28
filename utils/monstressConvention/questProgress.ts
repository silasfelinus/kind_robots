import type { CaseState } from './prologue'
import { MONSTRIQUE_QUESTS } from '../quests/books/monstrique'
import { readQuestState, recordQuestMetric } from '../quests/engine'
import type { QuestState } from '../quests/types'

const metrics = new Set(
  [
    ...MONSTRIQUE_QUESTS.daily,
    ...MONSTRIQUE_QUESTS.weekly,
    ...MONSTRIQUE_QUESTS.evergreen,
  ].map((quest) => quest.metric),
)

export function readMonstriqueQuests(raw: unknown, now: Date): QuestState {
  const state = readQuestState(raw, now)
  const cadences = ['daily', 'weekly', 'evergreen'] as const
  for (const cadence of cadences) {
    const window = state[cadence]
    const allowed = new Set(MONSTRIQUE_QUESTS[cadence].map((quest) => quest.id))
    window.counts = Object.fromEntries(
      Object.entries(window.counts)
        .filter(([id]) => metrics.has(id))
        .sort(([a], [b]) => a.localeCompare(b)),
    )
    window.claimed = window.claimed.filter((id) => allowed.has(id)).sort()
  }
  delete state.receipts
  return state
}

export function mergeMonstriqueQuests(
  a: unknown,
  b: unknown,
  now: Date,
): QuestState {
  const left = readMonstriqueQuests(a, now)
  const right = readMonstriqueQuests(b, now)
  const cadences = ['daily', 'weekly', 'evergreen'] as const
  const merged = readMonstriqueQuests(null, now)
  function claimedStars(state: QuestState): number {
    return cadences.reduce(
      (total, cadence) =>
        total +
        MONSTRIQUE_QUESTS[cadence]
          .filter((quest) => state[cadence].claimed.includes(quest.id))
          .reduce((stars, quest) => stars + quest.stars, 0),
      0,
    )
  }
  for (const cadence of cadences) {
    const x = left[cadence]
    const y = right[cadence]
    const keys = [
      ...new Set([...Object.keys(x.counts), ...Object.keys(y.counts)]),
    ].sort()
    merged[cadence].counts = Object.fromEntries(
      keys.map((key) => [
        key,
        Math.max(x.counts[key] ?? 0, y.counts[key] ?? 0),
      ]),
    )
    merged[cadence].claimed = [...new Set([...x.claimed, ...y.claimed])].sort()
  }
  merged.stars = Math.min(
    1_000_000,
    Math.max(
      0,
      left.stars - claimedStars(left),
      right.stars - claimedStars(right),
    ) + claimedStars(merged),
  )
  return merged
}

function additions(
  before: readonly string[],
  after: readonly string[],
): number {
  const prior = new Set(before)
  return [...new Set(after)].filter((id) => !prior.has(id)).length
}

/** Called only for a successful live case transition, never for load or replay. */
export function applyMonstriqueQuestAction(
  state: QuestState,
  before: CaseState,
  after: CaseState,
  now: Date,
): QuestState {
  const changes = [
    ['clue-noted', additions(before.evidence, after.evidence)],
    ['item-pocketed', additions(before.inventory, after.inventory)],
    [
      'deduction-noted',
      additions(before.deductions ?? [], after.deductions ?? []),
    ],
    ['location-changed', Number(before.room !== after.room)],
    ['ending-filed', Number(!before.ending && !!after.ending)],
  ] as const
  return changes.reduce(
    (next, [metric, amount]) =>
      amount > 0 ? recordQuestMetric(next, metric, amount, now) : next,
    state,
  )
}
