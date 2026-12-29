export const REPORT_REASONS = {
  date: 'The date is wrong',
  place: 'The place is wrong',
  text: 'The text is wrong or unclear',
  picture: 'The picture is wrong',
  dispute: 'A dispute is missing or one-sided',
  duplicate: 'It is in the atlas twice',
  hurtful: 'It is hurtful or offensive',
  other: 'Something else',
} as const

export type ReportReason = keyof typeof REPORT_REASONS
export type ReportStatus =
  'OPEN' | 'REVISE' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN'
export type ReportDecision = 'ACCEPTED' | 'REJECTED' | 'REVISE' | 'OPEN'

export const REPORT_DECISIONS: ReportDecision[] = [
  'ACCEPTED',
  'REJECTED',
  'REVISE',
  'OPEN',
]

export const REPORT_STATUS_WORDS: Record<ReportStatus, string> = {
  OPEN: 'Waiting for review',
  REVISE: 'Needs more from you',
  ACCEPTED: 'Accepted',
  REJECTED: 'Not taken up',
  WITHDRAWN: 'Taken back',
}

export type ReportFields = {
  kind: 'missing' | 'event'
  eventId: string | null
  reason: string
  title: string
  whenText: string
  placeText: string
  link: string
  comment: string
}

export type TimelineReportView = ReportFields & {
  code: string
  status: ReportStatus
  reviewNote: string
  createdAt: string
  updatedAt: string
}

export type TimelineReportEntry = {
  action: string
  note: string
  createdAt: string
  actor: string | null
}

export type TimelineReportForReview = TimelineReportView & {
  reporter: string | null
  history: TimelineReportEntry[]
}

export const REPORT_LIMITS = {
  title: 160,
  whenText: 80,
  placeText: 120,
  link: 300,
  comment: 1000,
  note: 500,
} as const

const EVENT_ID = /^[a-z0-9][a-z0-9-]{0,119}$/
const ARTICLE = /^https:\/\/[a-z-]{2,12}(\.m)?\.wikipedia\.org\/wiki\/\S+$/i

/** One line of plain text, or paragraphs when `lines` is set. */
export function plainReportText(value: unknown, lines = false): string {
  if (typeof value !== 'string') return ''
  const text = value
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(lines ? /[^\P{C}\n]/gu : /\p{C}/gu, lines ? '' : ' ')
  return lines
    ? text
        .replace(/[^\S\n]+/g, ' ')
        .replace(/ ?\n ?/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    : text.replace(/\s+/g, ' ').trim()
}

/** The cleaned report, or a sentence that says what to change. */
export function readTimelineReport(body: unknown): ReportFields | string {
  if (!body || typeof body !== 'object' || Array.isArray(body))
    return 'Send the report as a form.'
  const row = body as Record<string, unknown>
  const text = {
    title: plainReportText(row.title),
    whenText: plainReportText(row.whenText),
    placeText: plainReportText(row.placeText),
    link: plainReportText(row.link),
    comment: plainReportText(row.comment, true),
  }
  for (const [name, value] of Object.entries(text))
    if (value.length > REPORT_LIMITS[name as keyof typeof text])
      return 'That is too long. Please shorten it.'
  if ((text.comment.match(/https?:\/\/|www\./gi) ?? []).length > 2)
    return 'Please leave out some of the links.'
  if (text.link && !ARTICLE.test(text.link))
    return 'The link has to be a Wikipedia article.'

  if (row.kind === 'event') {
    if (typeof row.eventId !== 'string' || !EVENT_ID.test(row.eventId))
      return 'Choose the event first.'
    if (
      typeof row.reason !== 'string' ||
      !Object.hasOwn(REPORT_REASONS, row.reason)
    )
      return 'Choose what is wrong.'
    if (row.reason === 'other' && !text.comment)
      return 'Please say what is wrong in a few words.'
    return { kind: 'event', eventId: row.eventId, reason: row.reason, ...text }
  }
  if (row.kind !== 'missing') return 'Choose what you want to report.'
  if (text.title.length < 3) return 'Please name the missing event.'
  return { kind: 'missing', eventId: null, reason: 'missing', ...text }
}
