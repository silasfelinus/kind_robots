import { PLUMBER_QUESTS } from '../../quests/books/savePlumber'
import { questDayKey, readQuestState } from '../../quests/engine'
import type { QuestState } from '../../quests/types'

/** Canonical save validation must not roll an old account file to today's
 * date: a valid save would otherwise become invalid at midnight. The shared
 * engine rolls the windows when a player acts or opens the board. */
export function readPlumberQuestState(raw: unknown): QuestState | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return
  const state = raw as Partial<QuestState>
  const key = state.daily?.key
  if (state.version !== 1 || !key || !/^\d{4}-\d{2}-\d{2}$/.test(key))
    return
  const day = new Date(key + 'T12:00:00Z')
  if (!Number.isFinite(day.getTime()) || questDayKey(day) !== key) return
  return readQuestState(state, day)
}

const union = (a: string[], b: string[]) => [...new Set([...a, ...b])]
const LIMIT = 1_000_000

/** Preserve both devices' independent increments when a shared revision is
 * known. Without one (e.g. a guest import), maxima avoid double-crediting
 * overlapping histories. Expired windows never return. */
export function mergePlumberQuestStates(
  left: QuestState | undefined,
  right: QuestState | undefined,
  baseline: QuestState | undefined,
): QuestState | undefined {
  if (!left) return right
  if (!right) return left
  if (JSON.stringify(left) === JSON.stringify(right)) return left
  if (JSON.stringify(left) === JSON.stringify(baseline)) return right
  if (JSON.stringify(right) === JSON.stringify(baseline)) return left
  const key = [left.daily.key, right.daily.key].sort().at(-1)!
  const day = new Date(key + 'T12:00:00Z')
  const a = readQuestState(left, day)
  const b = readQuestState(right, day)
  const before = baseline && readQuestState(baseline, day)
  const counts = (
    x: Record<string, number>,
    y: Record<string, number>,
    base?: Record<string, number>,
  ) =>
    Object.fromEntries(
      Object.keys({ ...x, ...y }).map((metric) => {
        const l = x[metric] ?? 0
        const r = y[metric] ?? 0
        return [
          metric,
          Math.min(
            LIMIT,
            Math.max(l, r, base ? l + r - (base[metric] ?? 0) : 0),
          ),
        ]
      }),
    )
  const mergedWindow = (
    x: QuestState['daily'],
    y: QuestState['daily'],
    base?: QuestState['daily'],
  ) => ({
    key: x.key,
    counts: counts(x.counts, y.counts, base?.counts),
    claimed: union(x.claimed, y.claimed),
  })
  // Lifetime star histories spanning expired periods cannot be reconstructed
  // from the shared state. Preserve the higher total rather than double-pay.
  let stars = Math.max(a.stars, b.stars)
  if (
    baseline &&
    before &&
    left.daily.key === key &&
    right.daily.key === key &&
    baseline.daily.key === key
  ) {
    let duplicate = 0
    for (const cadence of ['daily', 'weekly', 'evergreen'] as const) {
      for (const quest of PLUMBER_QUESTS[cadence]) {
        if (
          a[cadence].claimed.includes(quest.id) &&
          b[cadence].claimed.includes(quest.id) &&
          !before[cadence].claimed.includes(quest.id)
        )
          duplicate += quest.stars
      }
    }
    stars = Math.min(
      LIMIT,
      Math.max(stars, a.stars + b.stars - baseline.stars - duplicate),
    )
  }
  const receipts = union(a.receipts ?? [], b.receipts ?? []).slice(0, 4096)
  return {
    version: 1,
    ...(receipts.length ? { receipts } : {}),
    daily: mergedWindow(a.daily, b.daily, before?.daily),
    weekly: mergedWindow(a.weekly, b.weekly, before?.weekly),
    evergreen: {
      counts: counts(
        a.evergreen.counts,
        b.evergreen.counts,
        before?.evergreen.counts,
      ),
      claimed: union(a.evergreen.claimed, b.evergreen.claimed),
    },
    stars,
  }
}
