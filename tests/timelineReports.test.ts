import assert from 'node:assert/strict'
import test from 'node:test'
import {
  editTimelineReport,
  listOwnTimelineReports,
  listTimelineReports,
  REPORTS_PER_DAY,
  reviewTimelineReport,
  sendTimelineReport,
  withdrawTimelineReport,
  type ReportDb,
} from '../server/utils/timelineReports'
import {
  plainReportText,
  readTimelineReport,
} from '../utils/timelineOfEverything/reports'

type Row = Record<string, unknown>

/** The few Prisma calls the reports use, over two arrays. */
function fakeDb() {
  const reports: Row[] = []
  const actions: Row[] = []
  let clock = Date.now()
  const at = () => new Date((clock += 1))
  const meets = (value: unknown, rule: unknown): boolean => {
    if (!rule || typeof rule !== 'object') return value === rule
    if (rule instanceof Date) return +(value as Date) === +rule
    if ('in' in rule) return (rule.in as unknown[]).includes(value)
    if ('not' in rule) return value !== rule.not
    return +(value as Date) > +(rule as { gt: Date }).gt
  }
  const fits = (row: Row, where: Row) =>
    Object.entries(where).every(([key, rule]) => meets(row[key], rule))
  const table = (rows: Row[]) => ({
    count: async ({ where }: { where: Row }) =>
      rows.filter((row) => fits(row, where)).length,
    findFirst: async ({ where }: { where: Row }) =>
      rows.find((row) => fits(row, where)) ?? null,
    findUnique: async ({ where }: { where: Row }) =>
      rows.find((row) => fits(row, where)) ?? null,
    findUniqueOrThrow: async ({ where }: { where: Row }) =>
      rows.find((row) => fits(row, where))!,
    updateMany: async ({ where, data }: { where: Row; data: Row }) => {
      const found = rows.filter((row) => fits(row, where))
      for (const row of found) Object.assign(row, data, { updatedAt: at() })
      return { count: found.length }
    },
  })
  const db = {
    timelineReport: {
      ...table(reports),
      create: async ({ data }: { data: Row }) => {
        const { Actions, ...fields } = data as Row & {
          Actions: { create: Row }
        }
        const now = at()
        const row = {
          id: reports.length + 1,
          createdAt: now,
          updatedAt: now,
          status: 'OPEN',
          reviewNote: '',
          ...fields,
        }
        reports.push(row)
        actions.push({ reportId: row.id, createdAt: now, ...Actions.create })
        return row
      },
      findMany: async ({ where }: { where: Row }) =>
        reports
          .filter((row) => fits(row, where))
          .map((row) => ({
            ...row,
            User: { username: `person ${row.userId}` },
            Actions: actions.filter((entry) => entry.reportId === row.id),
          })),
    },
    timelineReportAction: {
      ...table(actions),
      create: async ({ data }: { data: Row }) => {
        actions.push({ createdAt: at(), ...data })
      },
    },
    user: {
      findMany: async ({ where }: { where: { id: { in: number[] } } }) =>
        where.id.in.map((id) => ({ id, username: `person ${id}` })),
    },
    $transaction: (work: (tx: unknown) => unknown) => work(db),
  }
  return { db: db as unknown as ReportDb, reports, actions }
}

const flag = {
  kind: 'event',
  eventId: 'toe-haiti',
  reason: 'date',
  comment: 'It says 1805.',
}
const refused = (statusCode: number) => (error: { statusCode?: number }) =>
  error.statusCode === statusCode

test('a report is cleaned and bad ones are refused in words', () => {
  assert.equal(plainReportText(' a\u0000\u202Eb \n c '), 'a b c')
  assert.equal(plainReportText('one\r\n\n\n\ntwo\u200B', true), 'one\n\ntwo')
  assert.deepEqual(readTimelineReport({ ...flag, userId: 1, status: 'x' }), {
    ...flag,
    title: '',
    whenText: '',
    placeText: '',
    link: '',
  })
  for (const body of [
    null,
    [],
    {},
    { kind: 'event', eventId: '../etc', reason: 'date' },
    { ...flag, reason: 'toString' },
    { ...flag, reason: 'other', comment: ' ' },
    { ...flag, comment: 'x'.repeat(1001) },
    { ...flag, comment: 'http://a http://b www.c' },
    { kind: 'missing', title: 'ab' },
    { kind: 'missing', title: 'A flood', link: 'https://example.com/wiki/A' },
    { kind: 'missing', title: 'A flood', link: 'javascript:alert(1)' },
  ])
    assert.equal(typeof readTimelineReport(body), 'string')
})

test('a second report on the same event changes the first one', async () => {
  const { db, reports, actions } = fakeDb()
  const first = await sendTimelineReport(db, 1, flag)
  assert.match(first.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/)
  const again = await sendTimelineReport(db, 1, { ...flag, reason: 'place' })
  assert.equal(again.code, first.code)
  assert.equal(again.reason, 'place')
  assert.notEqual((await sendTimelineReport(db, 2, flag)).code, first.code)
  assert.equal(reports.length, 2)
  assert.deepEqual(
    actions.map(({ action }) => action),
    ['SENT', 'EDITED', 'SENT'],
  )
})

test('one person can send only so many reports a day', async () => {
  const { db } = fakeDb()
  const send = (number: number, now?: Date) =>
    sendTimelineReport(
      db,
      1,
      { kind: 'missing', title: `Event ${number}` },
      now,
    )
  for (let number = 0; number < REPORTS_PER_DAY; number++) await send(number)
  await assert.rejects(send(99), refused(429))
  await sendTimelineReport(db, 2, { kind: 'missing', title: 'Event 99' })
  await send(99, new Date(Date.now() + 90_000_000))
})

test('people reach only their own reports', async () => {
  const { db, reports } = fakeDb()
  const { code } = await sendTimelineReport(db, 1, flag)
  await assert.rejects(editTimelineReport(db, 2, code, flag), refused(404))
  await assert.rejects(withdrawTimelineReport(db, 2, code), refused(404))
  assert.deepEqual(await listOwnTimelineReports(db, 2), [])
  const [mine] = await listOwnTimelineReports(db, 1)
  assert.equal('userId' in mine!, false)
  await withdrawTimelineReport(db, 1, code)
  assert.equal(reports[0]!.comment, '')
  assert.deepEqual(await listOwnTimelineReports(db, 1), [])
  await assert.rejects(
    reviewTimelineReport(db, 9, code, { decision: 'ACCEPTED' }),
    refused(404),
  )
})

test('a review asks for more, decides once and leaves a trail', async () => {
  const { db } = fakeDb()
  const { code } = await sendTimelineReport(db, 1, flag)
  const review = (decision: string, note = '') =>
    reviewTimelineReport(db, 9, code, { decision, note })
  await assert.rejects(review('PUBLISH'), refused(400))
  await assert.rejects(review('REVISE'), refused(400))
  assert.equal((await review('REVISE', 'Which year?')).status, 'REVISE')
  const edited = await editTimelineReport(db, 1, code, {
    ...flag,
    eventId: 'toe-peru',
    comment: 'It was 1804.',
  })
  assert.equal(edited.status, 'OPEN')
  assert.equal(edited.eventId, 'toe-haiti')
  await review('ACCEPTED', 'Thank you.')
  await assert.rejects(review('ACCEPTED'), refused(409))
  await assert.rejects(editTimelineReport(db, 1, code, flag), refused(409))
  const [entry] = await listTimelineReports(db, 'ACCEPTED')
  assert.equal(entry!.reporter, 'person 1')
  assert.deepEqual(
    entry!.history.map(({ action, actor }) => [action, actor]),
    [
      ['SENT', 'person 1'],
      ['REVISE', 'person 9'],
      ['EDITED', 'person 1'],
      ['ACCEPTED', 'person 9'],
    ],
  )
  assert.deepEqual(await listTimelineReports(db, 'WITHDRAWN'), [])
})
