// /server/utils/textScheduleRules.ts
//
// Pure rules for persistent scheduled text duties (text-generation/t-019).
// Recurrence is always America/Los_Angeles wall-clock time. Daylight saving
// is resolved deterministically:
//   - spring forward (a wall time that does not exist, e.g. 02:30 on the
//     March change day) runs one hour later on the same day (03:30 PDT);
//   - fall back (a wall time that happens twice, e.g. 01:30 in November)
//     runs once, at the first (PDT) occurrence.
// No Prisma, no network, no Date.now(): every function takes `now`.

export const TEXT_SCHEDULE_TIME_ZONE = 'America/Los_Angeles'
export const TEXT_SCHEDULE_DUE_MIN_MINUTES = 2
export const TEXT_SCHEDULE_DUE_MAX_MINUTES = 5 * 24 * 60
/** Missed occurrences recorded individually per materialization; older ones
 * are summarized in one receipt so a long outage cannot flood the table. */
export const TEXT_SCHEDULE_MAX_SKIP_RECEIPTS = 20
/** With `skip`, an occurrence noticed at most this late still runs. */
export const TEXT_SCHEDULE_ON_TIME_GRACE_MS = 10 * 60_000

export type TextScheduleRecurrence =
  | { kind: 'daily'; time: string }
  | { kind: 'weekly'; time: string; days: number[] }

export type TextScheduleMissedPolicy = 'skip' | 'latest'

export type TextScheduleTemplate = {
  system: string | null
  prompt: string
  format: 'text' | 'json'
  maxTokens: number
  temperature: number | null
  priority: number
}

export class TextScheduleError extends Error {
  statusCode = 400
}

function fail(message: string): never {
  throw new TextScheduleError(message)
}

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/

// ------------------------------------------------------------ Pacific time

const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TEXT_SCHEDULE_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  weekday: 'short',
})

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export type PacificParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  weekday: number
}

export function pacificParts(instant: Date): PacificParts {
  const parts: Record<string, string> = {}
  for (const part of formatter.formatToParts(instant)) {
    parts[part.type] = part.value
  }
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    weekday: WEEKDAYS.indexOf(parts.weekday ?? ''),
  }
}

function sameWallTime(
  instant: Date,
  y: number,
  mo: number,
  d: number,
  h: number,
  mi: number,
) {
  const p = pacificParts(instant)
  return (
    p.year === y &&
    p.month === mo &&
    p.day === d &&
    p.hour === h &&
    p.minute === mi
  )
}

/** The instant of a Pacific wall-clock time, with the DST rules above. */
export function pacificInstant(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): Date {
  const wall = Date.UTC(year, month - 1, day, hour, minute)
  // Pacific is UTC-7 (PDT) or UTC-8 (PST).
  const candidates = [7, 8]
    .map((offset) => new Date(wall + offset * 3_600_000))
    .filter((instant) => sameWallTime(instant, year, month, day, hour, minute))
    .sort((a, b) => a.getTime() - b.getTime())
  if (candidates.length) return candidates[0]!
  // Nonexistent (spring-forward gap): the PST reading lands one hour later
  // on the same wall-clock day, e.g. 02:30 -> 03:30 PDT.
  return new Date(wall + 8 * 3_600_000)
}

function addDays(year: number, month: number, day: number, days: number) {
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    weekday: date.getUTCDay(),
  }
}

// ------------------------------------------------------------ recurrence

export function parseTextScheduleRecurrence(
  value: unknown,
): TextScheduleRecurrence {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail('A recurrence is required.')
  }
  const raw = value as Record<string, unknown>
  if (typeof raw.time !== 'string' || !TIME.test(raw.time)) {
    fail('Recurrence time must be HH:MM (24-hour, Pacific).')
  }
  if (raw.kind === 'daily') return { kind: 'daily', time: raw.time }
  if (raw.kind === 'weekly') {
    const days = raw.days
    if (
      !Array.isArray(days) ||
      days.length < 1 ||
      days.length > 7 ||
      !days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) ||
      new Set(days).size !== days.length
    ) {
      fail('Weekly recurrence needs 1-7 distinct days (0 = Sunday).')
    }
    return {
      kind: 'weekly',
      time: raw.time,
      days: [...(days as number[])].sort((a, b) => a - b),
    }
  }
  fail('Recurrence kind must be daily or weekly.')
}

/** First occurrence strictly after `after`. */
export function nextTextScheduleOccurrence(
  recurrence: TextScheduleRecurrence,
  after: Date,
): Date {
  const [hour, minute] = recurrence.time.split(':').map(Number) as [
    number,
    number,
  ]
  const start = pacificParts(after)
  for (let offset = 0; offset <= 8; offset++) {
    const date = addDays(start.year, start.month, start.day, offset)
    if (
      recurrence.kind === 'weekly' &&
      !recurrence.days.includes(date.weekday)
    ) {
      continue
    }
    const instant = pacificInstant(
      date.year,
      date.month,
      date.day,
      hour,
      minute,
    )
    if (instant.getTime() > after.getTime()) return instant
  }
  // Unreachable for a valid recurrence (every week has a matching day).
  fail('No upcoming occurrence.')
}

export type TextScheduleDue = {
  /** Occurrence to enqueue now, if any. */
  run: Date | null
  /** Missed occurrences to record as skipped (bounded). */
  skipped: Date[]
  /** How many more missed occurrences were not listed individually. */
  skippedOverflow: number
  /** The schedule's next occurrence after this materialization. */
  next: Date
}

/**
 * Everything due at `now` for a schedule whose stored `nextRunAt` has come.
 *
 * - `skip`: the latest missed occurrence runs only if noticed within the
 *   on-time grace; every other missed occurrence is recorded as skipped.
 * - `latest`: the latest missed occurrence runs if its target deadline has
 *   not passed (one catch-up run, never a burst); the rest are skipped.
 */
export function dueTextScheduleOccurrences(input: {
  recurrence: TextScheduleRecurrence
  nextRunAt: Date
  policy: TextScheduleMissedPolicy
  dueMinutes: number
  now: Date
}): TextScheduleDue {
  const { recurrence, policy, dueMinutes, now } = input
  const occurrences: Date[] = []
  let overflow = 0
  let cursor = input.nextRunAt
  // Walk every occurrence <= now (bounded: a year of daily runs at most).
  for (let i = 0; i < 400 && cursor.getTime() <= now.getTime(); i++) {
    occurrences.push(cursor)
    cursor = nextTextScheduleOccurrence(recurrence, cursor)
  }
  while (cursor.getTime() <= now.getTime()) {
    overflow += 1
    cursor = nextTextScheduleOccurrence(recurrence, cursor)
  }
  const latest = occurrences.at(-1) ?? null
  let run: Date | null = null
  if (latest) {
    const lateMs = now.getTime() - latest.getTime()
    const deadline = latest.getTime() + dueMinutes * 60_000
    const onTime =
      policy === 'latest' || lateMs <= TEXT_SCHEDULE_ON_TIME_GRACE_MS
    // A run always needs a future target deadline (TextJobs refuse past ones).
    if (onTime && deadline > now.getTime()) {
      run = latest
    }
  }
  const missed = occurrences.filter((o) => o !== run)
  const listed = missed.slice(-TEXT_SCHEDULE_MAX_SKIP_RECEIPTS)
  return {
    run,
    skipped: listed,
    skippedOverflow: overflow + (missed.length - listed.length),
    next: cursor,
  }
}

// ------------------------------------------------------------ templates

/** `{{date}}` (YYYY-MM-DD), `{{weekday}}` and `{{time}}` (HH:MM), all in
 * Pacific time for the occurrence. Unknown placeholders are left as typed. */
export function renderTextScheduleTemplate(
  text: string,
  occurrence: Date,
): string {
  const p = pacificParts(occurrence)
  const pad = (n: number) => String(n).padStart(2, '0')
  const values: Record<string, string> = {
    date: `${p.year}-${pad(p.month)}-${pad(p.day)}`,
    weekday:
      [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ][p.weekday] ?? '',
    time: `${pad(p.hour)}:${pad(p.minute)}`,
  }
  return text.replace(
    /\{\{\s*(date|weekday|time)\s*\}\}/g,
    (_, key: string) => values[key] ?? '',
  )
}

/** Deduplication key for an occurrence's TextJob (TextJob is unique on
 * userId + idempotencyKey, so a second materialization cannot enqueue it). */
export function textScheduleIdempotencyKey(
  scheduleId: number,
  occurrence: Date,
): string {
  return `schedule:${scheduleId}:${Math.floor(occurrence.getTime() / 60_000)}`
}

// ------------------------------------------------------------ input

export type TextScheduleInput = {
  name: string
  enabled: boolean
  recurrence: TextScheduleRecurrence
  missedPolicy: TextScheduleMissedPolicy
  dueMinutes: number
  provider: 'ollama' | 'comfy'
  model: string
  template: TextScheduleTemplate
  /** t-020: Project whose Todos this duty's JSON output may feed. */
  todoProjectId: number | null
  /** t-020: explicit opt-in to apply each DONE job automatically. */
  todoAutoCreate: boolean
}

const MODEL = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}$/

function intIn(
  value: unknown,
  label: string,
  low: number,
  high: number,
  fallback?: number,
) {
  if (value == null && fallback !== undefined) return fallback
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < low ||
    value > high
  ) {
    fail(`${label} must be an integer from ${low} to ${high}.`)
  }
  return value
}

/** Validates a create body, or a PATCH merged over the stored schedule. */
export function parseTextScheduleInput(body: unknown): TextScheduleInput {
  if (!body || typeof body !== 'object' || Array.isArray(body))
    fail('Invalid request.')
  const raw = body as Record<string, unknown>
  const name = typeof raw.name === 'string' ? raw.name.trim() : ''
  if (!name || name.length > 120)
    fail('A name of 1-120 characters is required.')
  if (raw.enabled != null && typeof raw.enabled !== 'boolean')
    fail('enabled must be a boolean.')
  const missedPolicy = raw.missedPolicy ?? 'skip'
  if (missedPolicy !== 'skip' && missedPolicy !== 'latest') {
    fail('missedPolicy must be skip or latest.')
  }
  const provider = raw.provider ?? 'ollama'
  if (provider !== 'ollama' && provider !== 'comfy') {
    fail('Scheduled duties run on local providers only (ollama or comfy).')
  }
  if (typeof raw.model !== 'string' || !MODEL.test(raw.model.trim())) {
    fail('A model name is required.')
  }
  const t = raw.template
  if (!t || typeof t !== 'object' || Array.isArray(t))
    fail('A template is required.')
  const tpl = t as Record<string, unknown>
  if (
    typeof tpl.prompt !== 'string' ||
    !tpl.prompt.trim() ||
    tpl.prompt.length > 20_000
  ) {
    fail('Template prompt of 1-20000 characters is required.')
  }
  if (
    tpl.system != null &&
    (typeof tpl.system !== 'string' || tpl.system.length > 4000)
  ) {
    fail('Template system text is limited to 4000 characters.')
  }
  const format = tpl.format ?? 'text'
  if (format !== 'text' && format !== 'json')
    fail('Template format must be text or json.')
  let temperature: number | null = null
  if (tpl.temperature != null) {
    if (
      typeof tpl.temperature !== 'number' ||
      !(tpl.temperature >= 0 && tpl.temperature <= 2)
    ) {
      fail('Template temperature must be between 0 and 2.')
    }
    temperature = tpl.temperature
  }
  let todoProjectId: number | null = null
  if (raw.todoProjectId != null) {
    if (
      typeof raw.todoProjectId !== 'number' ||
      !Number.isSafeInteger(raw.todoProjectId) ||
      raw.todoProjectId <= 0
    ) {
      fail('todoProjectId must be a Project id.')
    }
    todoProjectId = raw.todoProjectId
  }
  if (raw.todoAutoCreate != null && typeof raw.todoAutoCreate !== 'boolean') {
    fail('todoAutoCreate must be a boolean.')
  }
  const todoAutoCreate = raw.todoAutoCreate === true
  if (todoAutoCreate && (!todoProjectId || format !== 'json')) {
    fail('Automatic Todos need a destination Project and JSON output.')
  }
  return {
    name,
    enabled: raw.enabled !== false,
    recurrence: parseTextScheduleRecurrence(raw.recurrence),
    missedPolicy,
    dueMinutes: intIn(
      raw.dueMinutes,
      'dueMinutes',
      TEXT_SCHEDULE_DUE_MIN_MINUTES,
      TEXT_SCHEDULE_DUE_MAX_MINUTES,
    ),
    provider,
    model: raw.model.trim(),
    template: {
      system:
        typeof tpl.system === 'string' && tpl.system.trim() ? tpl.system : null,
      prompt: tpl.prompt,
      format,
      maxTokens: intIn(tpl.maxTokens, 'Template maxTokens', 1, 2048, 512),
      temperature,
      priority: intIn(tpl.priority, 'Template priority', -100, 100, 0),
    },
    todoProjectId,
    todoAutoCreate,
  }
}

/** Parse a stored schedule row back into rules types (fails closed). */
export function storedTextSchedule(row: {
  recurrence: string
  missedPolicy: string
  template: string
}) {
  const recurrence = parseTextScheduleRecurrence(JSON.parse(row.recurrence))
  const policy: TextScheduleMissedPolicy =
    row.missedPolicy === 'latest' ? 'latest' : 'skip'
  const template = JSON.parse(row.template) as TextScheduleTemplate
  return { recurrence, policy, template }
}

/** Human summary, e.g. "Mon, Wed, Fri at 08:00 Pacific". */
export function describeTextScheduleRecurrence(
  recurrence: TextScheduleRecurrence,
): string {
  if (recurrence.kind === 'daily') return `Daily at ${recurrence.time} Pacific`
  const days = recurrence.days.map((d) => WEEKDAYS[d]).join(', ')
  return `${days} at ${recurrence.time} Pacific`
}
