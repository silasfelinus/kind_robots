import { RULER_HOOKED_QUESTS } from '../quests/books/rulerHooked'
import { readQuestState } from '../quests/engine'
import type { QuestState } from '../quests/types'

type WindowProgress = QuestState['evergreen']
const keys = ['daily', 'weekly', 'evergreen'] as const
const cap = 1_000_000

export function hasRoyalQuestProgress(state: QuestState): boolean {
  return (
    state.stars > 0 ||
    keys.some(
      (key) =>
        Object.keys(state[key].counts).length > 0 ||
        state[key].claimed.length > 0,
    )
  )
}

export function mergeRoyalQuestProgress(
  local?: QuestState,
  remote?: QuestState,
  now = new Date(),
): QuestState | undefined {
  if (!local && !remote) return undefined
  const a = readQuestState(local, now)
  const b = readQuestState(remote, now)
  let aAwarded = 0
  let bAwarded = 0
  let totalAwarded = 0
  const combined = {} as Record<(typeof keys)[number], WindowProgress>
  for (const key of keys) {
    const counts: WindowProgress['counts'] = {}
    const claimed: string[] = []
    for (const quest of RULER_HOOKED_QUESTS[key]) {
      const aWon = a[key].claimed.includes(quest.id)
      const bWon = b[key].claimed.includes(quest.id)
      if (aWon) aAwarded += quest.stars
      if (bWon) bAwarded += quest.stars
      if (aWon || bWon) {
        totalAwarded += quest.stars
        claimed.push(quest.id)
      }
      const amount = Math.max(
        a[key].counts[quest.metric] ?? 0,
        b[key].counts[quest.metric] ?? 0,
      )
      if (amount > 0) counts[quest.metric] = amount
    }
    combined[key] = { counts, claimed }
  }
  const stars = Math.min(
    cap,
    Math.max(0, a.stars - aAwarded, b.stars - bAwarded) + totalAwarded,
  )
  return {
    version: 1,
    daily: { key: a.daily.key, ...combined.daily },
    weekly: { key: a.weekly.key, ...combined.weekly },
    evergreen: combined.evergreen,
    stars,
  }
}
