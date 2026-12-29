// Reports about the Timeline of Everything atlas (conductor
// timeline-of-everything t-010). A report never changes the atlas: an accepted
// one waits here until the event is checked and changed in the code.
import { randomInt } from 'node:crypto'
import { createError } from 'h3'
import type prisma from './prisma'
import {
  plainReportText,
  readTimelineReport,
  REPORT_DECISIONS,
  REPORT_LIMITS,
  type ReportDecision,
  type ReportStatus,
  type TimelineReportForReview,
  type TimelineReportView,
} from '~/utils/timelineOfEverything/reports'

export type ReportDb = Pick<
  typeof prisma,
  'timelineReport' | 'timelineReportAction' | 'user' | '$transaction'
>

export const REPORTS_PER_DAY = 10
export const REPORT_EDITS_PER_HOUR = 20
const DAY_MS = 86_400_000
const WAITING = ['OPEN', 'REVISE']
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

const refuse = (statusCode: number, message: string) =>
  createError({ statusCode, message })

function cleanReport(body: unknown) {
  const report = readTimelineReport(body)
  if (typeof report === 'string') throw refuse(400, report)
  return report
}

const newCode = () =>
  Array.from({ length: 8 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)])
    .join('')
    .replace(/^(.{4})/, '$1-')

type ReportRow = NonNullable<
  Awaited<ReturnType<ReportDb['timelineReport']['findUnique']>>
>

/** What the person who sent a report sees. It never names the reviewer. */
export function reportView(row: ReportRow): TimelineReportView {
  return {
    code: row.code,
    kind: row.kind === 'event' ? 'event' : 'missing',
    eventId: row.eventId,
    reason: row.reason,
    title: row.title,
    whenText: row.whenText,
    placeText: row.placeText,
    link: row.link,
    comment: row.comment,
    status: row.status as ReportStatus,
    reviewNote: row.reviewNote,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

async function ownReport(db: ReportDb, code: string, userId: number) {
  const row = await db.timelineReport.findUnique({ where: { code } })
  if (!row || row.userId !== userId || row.status === 'WITHDRAWN')
    throw refuse(404, 'There is no such report of yours.')
  return row
}

async function limitEdits(db: ReportDb, userId: number, now: Date) {
  const edits = await db.timelineReportAction.count({
    where: {
      actorId: userId,
      action: 'EDITED',
      createdAt: { gt: new Date(now.getTime() - 3_600_000) },
    },
  })
  if (edits >= REPORT_EDITS_PER_HOUR)
    throw refuse(429, 'That is a lot of changes at once. Try again later.')
}

async function changeReport(
  db: ReportDb,
  row: ReportRow,
  data: Partial<ReportRow>,
  action: { actorId: number; action: string; note?: string },
) {
  return db.$transaction(async (tx) => {
    const { count } = await tx.timelineReport.updateMany({
      where: { id: row.id, status: row.status, updatedAt: row.updatedAt },
      data,
    })
    if (!count)
      throw refuse(409, 'This report changed in the meantime. Load it again.')
    await tx.timelineReportAction.create({
      data: { reportId: row.id, note: '', ...action },
    })
    return tx.timelineReport.findUniqueOrThrow({ where: { id: row.id } })
  })
}

export async function sendTimelineReport(
  db: ReportDb,
  userId: number,
  body: unknown,
  now = new Date(),
): Promise<TimelineReportView> {
  const report = cleanReport(body)
  const same = await db.timelineReport.findFirst({
    where: {
      userId,
      status: { in: WAITING },
      kind: report.kind,
      ...(report.kind === 'event'
        ? { eventId: report.eventId }
        : { title: report.title }),
    },
  })
  if (same) return editRow(db, same, report, userId, now)

  const today = await db.timelineReport.count({
    where: { userId, createdAt: { gt: new Date(now.getTime() - DAY_MS) } },
  })
  if (today >= REPORTS_PER_DAY)
    throw refuse(429, 'Thank you. That is all we can take from you today.')
  return reportView(
    await db.timelineReport.create({
      data: {
        ...report,
        code: newCode(),
        userId,
        Actions: { create: { actorId: userId, action: 'SENT', note: '' } },
      },
    }),
  )
}

async function editRow(
  db: ReportDb,
  row: ReportRow,
  report: ReturnType<typeof cleanReport>,
  userId: number,
  now: Date,
) {
  await limitEdits(db, userId, now)
  return reportView(
    await changeReport(
      db,
      row,
      { ...report, status: 'OPEN' },
      { actorId: userId, action: 'EDITED' },
    ),
  )
}

export async function editTimelineReport(
  db: ReportDb,
  userId: number,
  code: string,
  body: unknown,
  now = new Date(),
): Promise<TimelineReportView> {
  const row = await ownReport(db, code, userId)
  if (!WAITING.includes(row.status))
    throw refuse(409, 'This report has been decided. Please send a new one.')
  const report = cleanReport({
    ...(body && typeof body === 'object' ? body : {}),
    kind: row.kind,
    eventId: row.eventId,
  })
  return editRow(db, row, report, userId, now)
}

/** Taking a report back clears its words. The trail keeps only that it was. */
export async function withdrawTimelineReport(
  db: ReportDb,
  userId: number,
  code: string,
): Promise<{ withdrawn: true }> {
  const row = await ownReport(db, code, userId)
  await changeReport(
    db,
    row,
    {
      status: 'WITHDRAWN',
      title: '',
      whenText: '',
      placeText: '',
      link: '',
      comment: '',
    },
    { actorId: userId, action: 'WITHDRAWN' },
  )
  return { withdrawn: true }
}

export async function listOwnTimelineReports(
  db: ReportDb,
  userId: number,
): Promise<TimelineReportView[]> {
  const rows = await db.timelineReport.findMany({
    where: { userId, status: { not: 'WITHDRAWN' } },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })
  return rows.map(reportView)
}

export async function listTimelineReports(
  db: ReportDb,
  status: unknown,
): Promise<TimelineReportForReview[]> {
  const wanted = REPORT_DECISIONS.includes(status as ReportDecision)
    ? (status as ReportDecision)
    : 'OPEN'
  const rows = await db.timelineReport.findMany({
    where: { status: wanted },
    orderBy: { createdAt: wanted === 'OPEN' ? 'asc' : 'desc' },
    take: 100,
    include: {
      User: { select: { username: true } },
      Actions: { orderBy: { id: 'asc' } },
    },
  })
  const actorIds = [
    ...new Set(rows.flatMap((row) => row.Actions.map((a) => a.actorId))),
  ].filter((id): id is number => id !== null)
  const actors = await db.user.findMany({
    where: { id: { in: actorIds } },
    select: { id: true, username: true },
  })
  const names = new Map(actors.map((actor) => [actor.id, actor.username]))
  return rows.map((row) => ({
    ...reportView(row),
    reporter: row.User?.username ?? null,
    history: row.Actions.map((entry) => ({
      action: entry.action,
      note: entry.note,
      createdAt: entry.createdAt.toISOString(),
      actor: names.get(entry.actorId ?? 0) ?? null,
    })),
  }))
}

export async function reviewTimelineReport(
  db: ReportDb,
  reviewerId: number,
  code: string,
  body: unknown,
): Promise<TimelineReportView> {
  const { decision, note: words } = (body ?? {}) as Record<string, unknown>
  if (!REPORT_DECISIONS.includes(decision as ReportDecision))
    throw refuse(400, 'Choose accept, reject, ask for more or reopen.')
  const note = plainReportText(words, true)
  if (note.length > REPORT_LIMITS.note)
    throw refuse(400, 'That note is too long.')
  if (decision === 'REVISE' && !note)
    throw refuse(400, 'Say what the reporter should add.')
  const row = await db.timelineReport.findUnique({ where: { code } })
  if (!row || row.status === 'WITHDRAWN')
    throw refuse(404, 'There is no such report.')
  if (row.status === decision)
    throw refuse(409, 'This report already has that decision.')
  return reportView(
    await changeReport(
      db,
      row,
      { status: decision as ReportDecision, reviewNote: note },
      {
        actorId: reviewerId,
        action: decision === 'OPEN' ? 'REOPENED' : (decision as string),
        note,
      },
    ),
  )
}
