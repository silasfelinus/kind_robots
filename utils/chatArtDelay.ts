// The art delay: after a companion sends a text, art waits this long before it
// takes the home GPU back, so the text model is still loaded for the answer.
// A new text during the wait starts it again. Protect art, Unpause art and the
// "off" choice all end it; the art queue's own pause is never touched.
export const CHAT_ART_DELAY_CONTROL_ID = 6
export const CHAT_ART_DELAY_DEFAULT_MINUTES = 5
export const CHAT_ART_DELAY_CHOICES = [0, 1, 2, 5, 10, 15, 30] as const

export type ChatArtDelaySetting = { minutes: number; endedAt: Date | null }

export type CompanionTextRow = {
  model: string
  status: string
  createdAt: Date
  finishedAt: Date | null
}

export type ChatArtDelayWindow = { until: Date; model: string }

export type ChatArtDelay = {
  minutes: number
  waiting: boolean
  until: string | null
}

export function isChatArtDelayMinutes(value: unknown): value is number {
  return (CHAT_ART_DELAY_CHOICES as readonly unknown[]).includes(value)
}

export function chatArtDelayLabel(minutes: number): string {
  return minutes ? `${minutes} min` : 'Off'
}

/** The control row keeps the minutes in `note` and, in `pausedAt`, when
 * someone last ended a wait by hand. No row yet means the default. */
export function chatArtDelaySetting(
  row: { note: string | null; pausedAt: Date | null } | null,
): ChatArtDelaySetting {
  const minutes = row?.note ? Number(row.note) : Number.NaN
  return {
    minutes: isChatArtDelayMinutes(minutes)
      ? minutes
      : CHAT_ART_DELAY_DEFAULT_MINUTES,
    endedAt: row?.pausedAt ?? null,
  }
}

/** Texts from before a wait was ended by hand never start another one. */
export function textsAfterEnd<T extends { createdAt: Date }>(
  texts: readonly T[],
  setting: ChatArtDelaySetting,
): T[] {
  const ended = setting.endedAt?.getTime() ?? Number.NEGATIVE_INFINITY
  return texts.filter((text) => text.createdAt.getTime() > ended)
}

/** The wait running now, if any. It starts when a companion's text is
 * finished; a text sent to a companion before it ends starts it again. */
export function chatArtDelayWindow(
  texts: readonly CompanionTextRow[],
  setting: ChatArtDelaySetting,
  now: Date,
): ChatArtDelayWindow | null {
  const length = setting.minutes * 60_000
  if (!length) return null
  const current = textsAfterEnd(texts, setting)
  let last: { at: number; model: string } | null = null
  for (const text of current) {
    const at = text.status === 'DONE' ? text.finishedAt?.getTime() : undefined
    if (at !== undefined && (!last || at > last.at))
      last = { at, model: text.model }
  }
  if (!last) return null
  let until = last.at + length
  const unanswered = current
    .filter((text) => text.status === 'PENDING' || text.status === 'CLAIMED')
    .map((text) => text.createdAt.getTime())
    .sort((a, b) => a - b)
  for (const at of unanswered)
    if (at <= until) until = Math.max(until, at + length)
  return until > now.getTime()
    ? { until: new Date(until), model: last.model }
    : null
}

export function publicChatArtDelay(
  setting: ChatArtDelaySetting,
  window: ChatArtDelayWindow | null,
): ChatArtDelay {
  return {
    minutes: setting.minutes,
    waiting: window !== null,
    until: window?.until.toISOString() ?? null,
  }
}

type WaitingGroup = {
  model: string
  maxPriority: number
  earliestDeadlineAt: string | null
  oldestCreatedAt: string
}

/** Longer than a poll and short enough that a lost site frees the GPU. */
const HINT_MS = 30_000
const DUE_MS = 10 * 60_000

/** The model the home scheduler should keep loaded, in the same shape as a
 * voice call's hint. Someone waiting on another model comes first, and so does
 * background text that is nearly due, because the scheduler answers only the
 * hinted model while the hint lasts. */
export function chatArtDelayHint(input: {
  window: ChatArtDelayWindow | null
  texts: readonly CompanionTextRow[]
  groups: readonly WaitingGroup[]
  interactivePriority: number
  now: Date
}): { model: string; expiresAt: string } | null {
  const { window, texts, groups, now } = input
  const hint = (model: string, until: number) => ({
    model,
    expiresAt: new Date(until).toISOString(),
  })
  const soon = now.getTime() + HINT_MS
  const asked = groups
    .filter((group) => group.maxPriority >= input.interactivePriority)
    .sort(
      (a, b) =>
        b.maxPriority - a.maxPriority ||
        Date.parse(a.oldestCreatedAt) - Date.parse(b.oldestCreatedAt),
    )[0]
  if (asked) {
    const companion = texts.some(
      (text) => text.status !== 'DONE' && text.model === asked.model,
    )
    return window || companion ? hint(asked.model, soon) : null
  }
  if (!window) return null
  const due = groups.some(
    (group) =>
      group.model !== window.model &&
      group.earliestDeadlineAt !== null &&
      Date.parse(group.earliestDeadlineAt) - now.getTime() <= DUE_MS,
  )
  return due ? null : hint(window.model, Math.min(window.until.getTime(), soon))
}
