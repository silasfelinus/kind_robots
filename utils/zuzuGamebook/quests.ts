import { readQuestState } from '../quests/engine'
import type { QuestState } from '../quests/types'
import { ZUZU_GAMEBOOK_QUESTS as book } from '../quests/books/zuzuGamebook'
import { scene, type Run } from './adventure'

/** Count only successful reducer transitions, never a loaded/echoed save. */
export function zuzuQuestMetrics(
  before: Run,
  after: Run,
  kind: 'choice' | 'battle',
): string[] {
  if (before === after) return []
  const metrics = [kind === 'choice' ? 'choices' : 'rounds']
  if (kind === 'choice' && after.lastRoll && after.lastRoll !== before.lastRoll)
    metrics.push('checks')
  if (
    kind === 'battle' &&
    before.battle &&
    scene(before.sceneId).battle?.win === after.sceneId
  )
    metrics.push('wins')
  if (before.sceneId !== after.sceneId && scene(after.sceneId).ending)
    metrics.push('endings')
  return metrics
}

type Progress = QuestState['evergreen']
const metrics = new Set(
  [...book.daily, ...book.weekly, ...book.evergreen].map((q) => q.metric),
)
type Cadence = keyof Pick<QuestState, 'daily' | 'weekly' | 'evergreen'>

const mergeProgress = (
  a: Progress,
  b: Progress,
  cadence: Cadence,
): Progress => {
  const quests = book[cadence]
  const counts: Progress['counts'] = {}
  for (const metric of metrics) {
    const count = Math.max(a.counts[metric] ?? 0, b.counts[metric] ?? 0)
    if (count > 0) counts[metric] = count
  }
  return {
    counts,
    claimed: quests
      .filter(({ id }) => a.claimed.includes(id) || b.claimed.includes(id))
      .map(({ id }) => id),
  }
}

/** Concurrent copies may share history: never add their counts or lifetime stars. */
export function mergeZuzuQuestProgress(
  local: unknown,
  remote: unknown,
  now: Date,
): QuestState {
  const a = readQuestState(local, now)
  const b = readQuestState(remote, now)
  const cadences = ['daily', 'weekly', 'evergreen'] as const
  const liveStars = (state: QuestState) =>
    cadences.reduce(
      (sum, cadence) =>
        sum +
        book[cadence].reduce(
          (subtotal, quest) =>
            subtotal +
            (state[cadence].claimed.includes(quest.id) ? quest.stars : 0),
          0,
        ),
      0,
    )
  const merged: QuestState = {
    version: 1,
    daily: { key: a.daily.key, ...mergeProgress(a.daily, b.daily, 'daily') },
    weekly: {
      key: a.weekly.key,
      ...mergeProgress(a.weekly, b.weekly, 'weekly'),
    },
    evergreen: mergeProgress(a.evergreen, b.evergreen, 'evergreen'),
    stars: 0,
  }
  merged.stars = Math.min(
    1_000_000,
    Math.max(0, a.stars - liveStars(a), b.stars - liveStars(b)) +
      liveStars(merged),
  )
  return merged
}

export function validZuzuQuestProgress(value: unknown): value is QuestState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const state = value as Partial<QuestState>
  if (
    state.version !== 1 ||
    !Number.isSafeInteger(state.stars) ||
    state.stars! < 0 ||
    state.stars! > 1_000_000 ||
    state.receipts !== undefined
  )
    return false
  return (['daily', 'weekly', 'evergreen'] as const).every((cadence) => {
    const window = state[cadence]
    if (
      !window ||
      typeof window !== 'object' ||
      !window.counts ||
      typeof window.counts !== 'object' ||
      Array.isArray(window.counts) ||
      !Array.isArray(window.claimed)
    )
      return false
    if (cadence !== 'evergreen') {
      const key = state[cadence]?.key
      if (
        typeof key !== 'string' ||
        !(
          cadence === 'weekly' ? /^W-\d{4}-\d{2}-\d{2}$/ : /^\d{4}-\d{2}-\d{2}$/
        ).test(key)
      )
        return false
    }
    const quests = book[cadence]
    return (
      Object.entries(window.counts).every(
        ([metric, count]) =>
          metrics.has(metric) &&
          Number.isSafeInteger(count) &&
          count > 0 &&
          count <= 1_000_000,
      ) &&
      window.claimed.length <= quests.length &&
      new Set(window.claimed).size === window.claimed.length &&
      window.claimed.every((id) =>
        quests.some(
          (q) => q.id === id && (window.counts[q.metric] ?? 0) >= q.target,
        ),
      )
    )
  })
}
