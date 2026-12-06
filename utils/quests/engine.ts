/**
 * The shared quest rules. Pure: state in, state out. Days and weeks reset at
 * midnight Pacific, weeks on Monday, the same boundary Slime City and the
 * collectible wallets use.
 */
import type {
  QuestBook,
  QuestCadence,
  QuestDef,
  QuestProgress,
  QuestState,
  QuestWindow,
} from './types'

export const QUEST_TIME_ZONE = 'America/Los_Angeles'
const DEFAULT_OFFERED = 3
/** Counters stop here; no quest needs more and nothing can overflow. */
const MAX_COUNT = 1_000_000

const pacificParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: QUEST_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

type Wall = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}
function wallClock(now: Date): Wall {
  const parts = Object.fromEntries(
    pacificParts
      .formatToParts(now)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  ) as Record<string, number>
  return {
    year: parts.year!,
    month: parts.month!,
    day: parts.day!,
    hour: parts.hour!,
    minute: parts.minute!,
    second: parts.second!,
  }
}
const pad = (value: number) => String(value).padStart(2, '0')
const dateKey = (year: number, month: number, day: number) =>
  `${year}-${pad(month)}-${pad(day)}`
/** Days since the epoch for a calendar date, zone-free. */
const dayNumber = (year: number, month: number, day: number) =>
  Math.floor(Date.UTC(year, month - 1, day) / 86_400_000)

/** The Pacific calendar day, `YYYY-MM-DD`. */
export function questDayKey(now: Date): string {
  const wall = wallClock(now)
  return dateKey(wall.year, wall.month, wall.day)
}
/** The Pacific week, named by its Monday: `W-YYYY-MM-DD`. */
export function questWeekKey(now: Date): string {
  const wall = wallClock(now)
  const today = dayNumber(wall.year, wall.month, wall.day)
  // 1970-01-01 was a Thursday; Monday is day 0 of a quest week.
  const sinceMonday = (((today + 3) % 7) + 7) % 7
  const monday = new Date((today - sinceMonday) * 86_400_000)
  return (
    'W-' +
    dateKey(
      monday.getUTCFullYear(),
      monday.getUTCMonth() + 1,
      monday.getUTCDate(),
    )
  )
}
export const questPeriodKey = (cadence: QuestCadence, now: Date): string =>
  cadence === 'daily'
    ? questDayKey(now)
    : cadence === 'weekly'
      ? questWeekKey(now)
      : 'evergreen'

/**
 * Milliseconds until the next reset, by Pacific wall clock. Accurate to the
 * second except across a daylight-saving change, where it can be an hour off;
 * it only feeds the countdown, never a reset decision.
 */
export function msUntilQuestReset(cadence: QuestCadence, now: Date): number {
  if (cadence === 'evergreen') return Number.POSITIVE_INFINITY
  const wall = wallClock(now)
  const intoDay = (wall.hour * 60 + wall.minute) * 60 + wall.second
  const untilMidnight = 86_400 - intoDay
  if (cadence === 'daily') return untilMidnight * 1000
  const today = dayNumber(wall.year, wall.month, wall.day)
  const sinceMonday = (((today + 3) % 7) + 7) % 7
  return (untilMidnight + (6 - sinceMonday) * 86_400) * 1000
}

const emptyWindow = (key: string): QuestWindow => ({
  key,
  counts: {},
  claimed: [],
})
export function emptyQuestState(now: Date): QuestState {
  return {
    version: 1,
    daily: emptyWindow(questDayKey(now)),
    weekly: emptyWindow(questWeekKey(now)),
    evergreen: { counts: {}, claimed: [] },
    stars: 0,
  }
}

const cleanCounts = (value: unknown): Record<string, number> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const counts: Record<string, number> = {}
  for (const [metric, count] of Object.entries(value).slice(0, 200))
    if (
      metric.length <= 60 &&
      typeof count === 'number' &&
      Number.isFinite(count) &&
      count > 0
    )
      counts[metric] = Math.min(MAX_COUNT, Math.floor(count))
  return counts
}
const cleanIds = (value: unknown): string[] =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (id): id is string => typeof id === 'string' && id.length <= 80,
          ),
        ),
      ].slice(0, 400)
    : []
const cleanWindow = (value: unknown, key: string): QuestWindow => {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return emptyWindow(key)
  const raw = value as Record<string, unknown>
  // A window from another day or week is simply over.
  if (raw.key !== key) return emptyWindow(key)
  return {
    key,
    counts: cleanCounts(raw.counts),
    claimed: cleanIds(raw.claimed),
  }
}

/** Reads stored quest state and rolls it to the current day and week. */
const MAX_RECEIPTS = 4096
const validReceipt = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-zA-Z0-9:_-]{1,200}$/.test(value)
function cleanReceipts(value: unknown): string[] {
  return Array.isArray(value)
    ? [...new Set(value.filter(validReceipt))].slice(0, MAX_RECEIPTS)
    : []
}

export function readQuestState(source: unknown, now: Date): QuestState {
  let raw = source
  if (typeof source === 'string') {
    try {
      raw = JSON.parse(source)
    } catch {
      return emptyQuestState(now)
    }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    return emptyQuestState(now)
  const input = raw as Record<string, unknown>
  const evergreen =
    input.evergreen && typeof input.evergreen === 'object'
      ? (input.evergreen as Record<string, unknown>)
      : {}
  const receipts = cleanReceipts(input.receipts)
  return {
    version: 1,
    ...(receipts.length ? { receipts } : {}),
    daily: cleanWindow(input.daily, questDayKey(now)),
    weekly: cleanWindow(input.weekly, questWeekKey(now)),
    evergreen: {
      counts: cleanCounts(evergreen.counts),
      claimed: cleanIds(evergreen.claimed),
    },
    stars:
      typeof input.stars === 'number' &&
      Number.isFinite(input.stars) &&
      input.stars > 0
        ? Math.min(MAX_COUNT, Math.floor(input.stars))
        : 0,
  }
}
/** Starts a fresh day or week when the stored one is over. */
export const rollQuestState = (state: QuestState, now: Date): QuestState =>
  state.daily.key === questDayKey(now) && state.weekly.key === questWeekKey(now)
    ? state
    : readQuestState(state, now)

function hash(text: string): number {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index++)
    value = Math.imul(value ^ text.charCodeAt(index), 0x01000193)
  return value >>> 0
}

/**
 * The quests on offer for a period. The same game and period always offer the
 * same quests, on every device, with no stored selection: the pool is ordered
 * by a hash of game, period and quest id.
 */
export function offeredQuests(
  book: QuestBook,
  cadence: QuestCadence,
  now: Date,
): QuestDef[] {
  if (cadence === 'evergreen') return [...book.evergreen]
  const pool = cadence === 'daily' ? book.daily : book.weekly
  const count =
    (cadence === 'daily' ? book.dailyCount : book.weeklyCount) ??
    DEFAULT_OFFERED
  const key = questPeriodKey(cadence, now)
  return [...pool]
    .sort(
      (a, b) =>
        hash(book.game + '|' + key + '|' + a.id) -
          hash(book.game + '|' + key + '|' + b.id) || a.id.localeCompare(b.id),
    )
    .slice(0, Math.max(0, count))
}

const bump = (
  counts: Record<string, number>,
  metric: string,
  amount: number,
): Record<string, number> => ({
  ...counts,
  [metric]: Math.min(MAX_COUNT, (counts[metric] ?? 0) + amount),
})

/** Adds to a metric in the current day, the current week and for good. */
export function recordQuestMetric(
  state: QuestState,
  metric: string,
  amount: number,
  now: Date,
): QuestState {
  if (!metric || !Number.isFinite(amount) || amount <= 0) return state
  const whole = Math.floor(amount)
  if (whole <= 0) return state
  const current = rollQuestState(state, now)
  return {
    ...current,
    daily: {
      ...current.daily,
      counts: bump(current.daily.counts, metric, whole),
    },
    weekly: {
      ...current.weekly,
      counts: bump(current.weekly.counts, metric, whole),
    },
    evergreen: {
      ...current.evergreen,
      counts: bump(current.evergreen.counts, metric, whole),
    },
  }
}

/** Historical outcomes credit lifetime quests, not today's or this week's counters.
 * Never evict a receipt: at the bound, fail closed instead of awarding twice.
 */
export function recordEvergreenReceipt(
  state: QuestState,
  receipt: string,
  metrics: readonly string[],
  now: Date,
): QuestState {
  if (
    !validReceipt(receipt) ||
    state.receipts?.includes(receipt) ||
    (state.receipts?.length ?? 0) >= MAX_RECEIPTS ||
    !metrics.length
  )
    return state
  const current = rollQuestState(state, now)
  let counts = current.evergreen.counts
  for (const metric of new Set(metrics)) {
    if (/^[a-zA-Z0-9-]{1,60}$/.test(metric)) counts = bump(counts, metric, 1)
  }
  if (counts === current.evergreen.counts) return state
  return {
    ...current,
    receipts: [...(current.receipts ?? []), receipt],
    evergreen: { ...current.evergreen, counts },
  }
}

const windowFor = (state: QuestState, cadence: QuestCadence) =>
  cadence === 'daily'
    ? state.daily
    : cadence === 'weekly'
      ? state.weekly
      : state.evergreen

/** Every quest on offer now, with its progress. */
export function questBoard(
  book: QuestBook,
  state: QuestState,
  now: Date,
): QuestProgress[] {
  const current = rollQuestState(state, now)
  const cadences: QuestCadence[] = ['daily', 'weekly', 'evergreen']
  return cadences.flatMap((cadence) => {
    const window = windowFor(current, cadence)
    return offeredQuests(book, cadence, now).map((quest) => {
      const progress = Math.min(quest.target, window.counts[quest.metric] ?? 0)
      return {
        quest,
        cadence,
        progress,
        complete: progress >= quest.target,
        claimed: window.claimed.includes(quest.id),
      }
    })
  })
}

/** Claims a finished quest that is on offer and not yet claimed. */
export function claimQuest(
  book: QuestBook,
  state: QuestState,
  questId: string,
  now: Date,
): { state: QuestState; stars: number } {
  const current = rollQuestState(state, now)
  const entry = questBoard(book, current, now).find(
    (row) => row.quest.id === questId,
  )
  if (!entry || !entry.complete || entry.claimed)
    return { state: current, stars: 0 }
  const claim = <W extends { claimed: string[] }>(window: W): W => ({
    ...window,
    claimed: [...window.claimed, questId],
  })
  return {
    stars: entry.quest.stars,
    state: {
      ...current,
      daily: entry.cadence === 'daily' ? claim(current.daily) : current.daily,
      weekly:
        entry.cadence === 'weekly' ? claim(current.weekly) : current.weekly,
      evergreen:
        entry.cadence === 'evergreen'
          ? claim(current.evergreen)
          : current.evergreen,
      stars: Math.min(MAX_COUNT, current.stars + entry.quest.stars),
    },
  }
}

/** A book is well formed when ids are unique and every quest can be finished. */
export function questBookProblems(book: QuestBook): string[] {
  const problems: string[] = []
  const all = [...book.daily, ...book.weekly, ...book.evergreen]
  const ids = new Set<string>()
  for (const quest of all) {
    if (ids.has(quest.id)) problems.push('duplicate id ' + quest.id)
    ids.add(quest.id)
    if (!Number.isInteger(quest.target) || quest.target < 1)
      problems.push(quest.id + ' has no reachable target')
    if (!Number.isInteger(quest.stars) || quest.stars < 1)
      problems.push(quest.id + ' awards no stars')
    if (!quest.metric || !quest.title || !quest.description)
      problems.push(quest.id + ' is missing text or a metric')
  }
  if (book.daily.length < (book.dailyCount ?? DEFAULT_OFFERED))
    problems.push('daily pool is smaller than the number offered')
  if (book.weekly.length < (book.weeklyCount ?? DEFAULT_OFFERED))
    problems.push('weekly pool is smaller than the number offered')
  if (!book.evergreen.length) problems.push('no evergreen quests')
  return problems
}
