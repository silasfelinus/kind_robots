// Save the Plumber maker courses kept on an account (conductor
// save-the-plumber t-027): who may see and change one, how it is listed, and
// the switch that keeps every one of them private until release.
import { randomInt } from 'node:crypto'
import {
  createError,
  defineEventHandler,
  readBody,
  setHeader,
  type H3Event,
} from 'h3'
import prisma from './prisma'
import { errorHandler } from './error'
import { getOptionalApiUser, requireHumanApiUser } from './authGuard'
import { courseFromShareCode } from './plumberLevelIdentity'
import { Prisma } from '~/prisma/generated/prisma/client'
import { enforcePlumberTimeRateLimit, inReplayQueue } from './plumberTimes'
import {
  encodeMakerLevel,
  readMakerLevel,
} from '~/utils/arcade/games/savePlumberMaker'
import {
  PLUMBER_COURSE_REPORT_REASONS,
  PLUMBER_COURSE_TAGS,
  type HostedCourse,
  type HostedCourseSort,
} from '~/utils/arcade/games/savePlumberHosting'

export const PLUMBER_COURSES_PER_ACCOUNT = 100
export const PLUMBER_COURSE_PAGE = 12

/**
 * Publication is off until PLUMBER_COURSES_PUBLIC is set to "true" on the
 * server. While it is off a published course is seen by its builder and by
 * admins, and by nobody else.
 */
export function plumberCoursesReleased(): boolean {
  return process.env.PLUMBER_COURSES_PUBLIC === 'true'
}

/** The answer every course route gives, and the one way it fails. */
export function courseRoute<T>(work: (event: H3Event) => Promise<T>) {
  return defineEventHandler(async (event) => {
    setHeader(event, 'Cache-Control', 'private, no-store')
    try {
      return { success: true, statusCode: 200, data: await work(event) }
    } catch (error) {
      const handled = errorHandler(error)
      event.node.res.statusCode = handled.statusCode || 500
      return { ...handled, data: null, statusCode: event.node.res.statusCode }
    }
  })
}

export async function readFields(
  event: H3Event,
): Promise<Record<string, unknown>> {
  const body = await readBody<unknown>(event)
  return body && typeof body === 'object' && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : {}
}

export type CourseViewer = { id: number; isAdmin: boolean }

/** Signed-in people only: no guests and no delegated credentials. */
export async function requirePlumberBuilder(
  event: H3Event,
): Promise<CourseViewer> {
  const { user, isAdmin } = await requireHumanApiUser(event)
  if (user.isGuest || user.id === 10)
    throw createError({
      statusCode: 401,
      message: 'Sign in to keep courses on your account.',
    })
  return { id: user.id, isAdmin }
}

export async function plumberCourseViewer(
  event: H3Event,
): Promise<CourseViewer | null> {
  const auth = await getOptionalApiUser(event)
  return auth && !auth.user.isGuest && auth.user.id !== 10
    ? { id: auth.user.id, isAdmin: auth.isAdmin }
    : null
}

type Visibility = {
  userId: number
  publishedAt: Date | null
  removedAt: Date | null
}

export function maySeeCourse(
  course: Visibility,
  viewer: CourseViewer | null,
): boolean {
  if (viewer && (viewer.isAdmin || viewer.id === course.userId)) return true
  return plumberCoursesReleased() && !!course.publishedAt && !course.removedAt
}

const COURSE = {
  User: { select: { username: true } },
  ForkedFrom: {
    select: {
      code: true,
      title: true,
      userId: true,
      publishedAt: true,
      removedAt: true,
    },
  },
  Versions: {
    orderBy: { version: 'desc' as const },
    include: { Level: { select: { id: true, payload: true } } },
  },
} satisfies Prisma.PlumberCourseInclude

/** The course behind a code, or a 404 that does not say whether it exists. */
export async function findPlumberCourse(
  code: unknown,
  viewer: CourseViewer | null,
) {
  const course =
    typeof code === 'string' && /^[a-z0-9]{8}$/i.test(code)
      ? await prisma.plumberCourse.findUnique({
          where: { code: code.toLowerCase() },
          include: COURSE,
        })
      : null
  if (!course || !maySeeCourse(course, viewer))
    throw createError({ statusCode: 404, message: 'No such course.' })
  return course
}

export type PlumberCourseRow = Awaited<ReturnType<typeof findPlumberCourse>>

export async function findOwnPlumberCourse(
  code: unknown,
  viewer: CourseViewer,
): Promise<PlumberCourseRow> {
  const course = await findPlumberCourse(code, viewer)
  if (course.userId !== viewer.id)
    throw createError({
      statusCode: 403,
      message: 'Only its builder can change this course.',
    })
  return course
}

export function currentVersion(course: PlumberCourseRow) {
  return course.Versions.find((v) => v.version === course.version)!
}

type Tally = {
  rating: number
  ratings: number
  attempts: number
  clears: number
  bestTicks: number | null
}

async function tallies(levelIds: number[]): Promise<Map<number, Tally>> {
  const [ratings, plays] = await Promise.all([
    prisma.reaction.groupBy({
      by: ['plumberLevelId'],
      where: {
        plumberLevelId: { in: levelIds },
        reactionCategory: 'PLUMBER_LEVEL',
        rating: { gte: 1, lte: 5 },
      },
      _avg: { rating: true },
      _count: { _all: true },
    }),
    prisma.plumberCoursePlay.groupBy({
      by: ['levelId'],
      where: { levelId: { in: levelIds } },
      _sum: { attempts: true, clears: true },
      _min: { bestTicks: true },
    }),
  ])
  return new Map(
    levelIds.map((id) => {
      const rated = ratings.find((r) => r.plumberLevelId === id)
      const played = plays.find((p) => p.levelId === id)
      return [
        id,
        {
          rating: rated?._avg.rating ?? 0,
          ratings: rated?._count._all ?? 0,
          attempts: played?._sum.attempts ?? 0,
          clears: played?._sum.clears ?? 0,
          bestTicks: played?._min.bestTicks ?? null,
        },
      ]
    }),
  )
}

const levelCode = (payload: string) => encodeMakerLevel(JSON.parse(payload))

export async function describeCourses(
  courses: PlumberCourseRow[],
  viewer: CourseViewer | null,
): Promise<HostedCourse[]> {
  const levelIds = courses.map((course) => currentVersion(course).levelId)
  const [tally, mine] = await Promise.all([
    tallies(levelIds),
    viewer
      ? prisma.plumberCoursePlay.findMany({
          where: { userId: viewer.id, levelId: { in: levelIds } },
          select: { levelId: true, clears: true },
        })
      : [],
  ])
  return courses.map((course) => {
    const now = currentVersion(course)
    const own = viewer?.id === course.userId
    const cleared = mine.some((p) => p.levelId === now.levelId && p.clears > 0)
    const origin = course.ForkedFrom
    return {
      code: course.code,
      title: course.title,
      summary: course.summary,
      theme: course.theme,
      tags: course.tags ? course.tags.split(',') : [],
      builder: course.User.username,
      mine: own,
      spoiler: course.spoiler,
      forkable: course.forkable,
      version: course.version,
      published: !!course.publishedAt,
      removed: !!course.removedAt,
      removedNote:
        own || viewer?.isAdmin ? (course.removedNote ?? undefined) : undefined,
      proven: now.clearTicks !== null,
      clearTicks: now.clearTicks,
      cleared,
      forkedFrom:
        origin && maySeeCourse(origin, viewer)
          ? { code: origin.code, title: origin.title }
          : null,
      updatedAt: course.updatedAt.toISOString(),
      ...tally.get(now.levelId)!,
      // A spoiler course's layout stays out of listings until it is opened.
      level:
        course.spoiler && !own && !cleared
          ? null
          : levelCode(now.Level.payload),
    }
  })
}

/** One opened course: the level itself, and its versions for its builder. */
export async function openCourse(
  course: PlumberCourseRow,
  viewer: CourseViewer | null,
  version = course.version,
) {
  const [described] = await describeCourses([course], viewer)
  const own = viewer?.id === course.userId || viewer?.isAdmin === true
  const wanted = course.Versions.find((v) => v.version === version)
  if (!wanted || (version !== course.version && !own))
    throw createError({ statusCode: 404, message: 'No such version.' })
  return {
    ...described!,
    level: levelCode(wanted.Level.payload),
    opened: version,
    versions: own
      ? course.Versions.map((v) => ({
          version: v.version,
          savedAt: v.createdAt.toISOString(),
          proven: v.clearTicks !== null,
        }))
      : [],
  }
}

export type CourseQuery = {
  q?: string
  theme?: number
  tag?: string
  sort: HostedCourseSort
  page: number
  scope: 'browse' | 'mine'
  uncleared?: boolean
}

const ORDER: Record<HostedCourseSort, Prisma.Sql> = {
  new: Prisma.sql`COALESCE(c.publishedAt, c.updatedAt) DESC`,
  // Five imagined three-star ratings keep one lone five-star from topping the list.
  top: Prisma.sql`(rating * ratings + 15) / (ratings + 5) DESC, ratings DESC`,
  played: Prisma.sql`attempts DESC`,
  hard: Prisma.sql`(attempts >= 5) DESC, clears / GREATEST(attempts, 1) ASC, attempts DESC`,
}

export async function listPlumberCourses(
  query: CourseQuery,
  viewer: CourseViewer | null,
) {
  const released = plumberCoursesReleased()
  const where: Prisma.Sql[] = []
  if (query.scope === 'mine') where.push(Prisma.sql`c.userId = ${viewer!.id}`)
  else {
    where.push(Prisma.sql`c.publishedAt IS NOT NULL AND c.removedAt IS NULL`)
    if (!released && !viewer?.isAdmin)
      where.push(Prisma.sql`c.userId = ${viewer?.id ?? 0}`)
  }
  if (query.q) {
    const like = `%${query.q.replace(/[\\%_]/g, '\\$&')}%`
    where.push(
      Prisma.sql`(c.title LIKE ${like} OR c.summary LIKE ${like} OR u.username LIKE ${like} OR c.code = ${query.q.toLowerCase()})`,
    )
  }
  if (query.theme) where.push(Prisma.sql`c.theme = ${query.theme}`)
  if (query.tag) where.push(Prisma.sql`FIND_IN_SET(${query.tag}, c.tags)`)
  if (query.uncleared && viewer)
    where.push(
      Prisma.sql`NOT EXISTS (SELECT 1 FROM PlumberCoursePlay m WHERE m.levelId = v.levelId AND m.userId = ${viewer.id} AND m.clears > 0)`,
    )
  const rows = await prisma.$queryRaw<{ id: number }[]>`
    SELECT c.id,
      COALESCE((SELECT AVG(r.rating) FROM Reaction r WHERE r.plumberLevelId = v.levelId AND r.rating BETWEEN 1 AND 5), 0) AS rating,
      (SELECT COUNT(*) FROM Reaction r WHERE r.plumberLevelId = v.levelId AND r.rating BETWEEN 1 AND 5) AS ratings,
      COALESCE((SELECT SUM(p.attempts) FROM PlumberCoursePlay p WHERE p.levelId = v.levelId), 0) AS attempts,
      COALESCE((SELECT SUM(p.clears) FROM PlumberCoursePlay p WHERE p.levelId = v.levelId), 0) AS clears
    FROM PlumberCourse c
    JOIN PlumberCourseVersion v ON v.courseId = c.id AND v.version = c.version
    JOIN User u ON u.id = c.userId
    WHERE ${Prisma.join(where, ' AND ')}
    ORDER BY ${ORDER[query.sort]}, c.id DESC
    LIMIT ${PLUMBER_COURSE_PAGE + 1} OFFSET ${(query.page - 1) * PLUMBER_COURSE_PAGE}`
  const ids = rows.slice(0, PLUMBER_COURSE_PAGE).map((row) => Number(row.id))
  const found = await prisma.plumberCourse.findMany({
    where: { id: { in: ids } },
    include: COURSE,
  })
  const courses = ids.flatMap((id) => found.filter((c) => c.id === id))
  return {
    released,
    more: rows.length > PLUMBER_COURSE_PAGE,
    page: query.page,
    courses: await describeCourses(courses, viewer),
  }
}

/** The immutable level row for a share code, shared with its reviews. */
export async function keepPlumberLevel(code: unknown) {
  let read: ReturnType<typeof courseFromShareCode>
  try {
    read = courseFromShareCode(code)
  } catch (error) {
    throw createError({
      statusCode: 400,
      message:
        error instanceof Error ? error.message : 'This course cannot be saved.',
    })
  }
  const row = await prisma.plumberLevel.upsert({
    where: { fingerprint: read.fingerprint },
    update: {},
    create: {
      fingerprint: read.fingerprint,
      title: read.level.title,
      payload: read.payload,
    },
    select: { id: true },
  })
  return { id: row.id, level: read.level }
}

// No vowels and no look-alikes, so a code never spells a word or misreads.
const CODE_LETTERS = 'bcdfghjkmnpqrstvwxz23456789'

function newCourseCode(): string {
  return Array.from(
    { length: 8 },
    () => CODE_LETTERS[randomInt(CODE_LETTERS.length)],
  ).join('')
}

export async function createPlumberCourse(
  data: Omit<Prisma.PlumberCourseUncheckedCreateInput, 'code'>,
  levelId: number,
  viewer: CourseViewer,
) {
  if (
    (await prisma.plumberCourse.count({ where: { userId: viewer.id } })) >=
    PLUMBER_COURSES_PER_ACCOUNT
  )
    throw createError({
      statusCode: 409,
      message: `An account holds up to ${PLUMBER_COURSES_PER_ACCOUNT} courses. Delete one first.`,
    })
  for (let tries = 0; ; tries++)
    try {
      return await prisma.plumberCourse.create({
        data: {
          ...data,
          code: newCourseCode(),
          Versions: { create: { version: 1, levelId } },
        },
        include: COURSE,
      })
    } catch (error) {
      if ((error as { code?: string }).code !== 'P2002' || tries > 4)
        throw error
    }
}

/** Level rows nobody's course, review or run needs any more. */
export async function dropUnusedLevels(levelIds: number[]) {
  await prisma.plumberLevel.deleteMany({
    where: {
      id: { in: levelIds },
      Versions: { none: {} },
      Reactions: { none: {} },
    },
  })
}

type Details = {
  summary?: string
  tags?: string
  spoiler?: boolean
  forkable?: boolean
}

export function readCourseDetails(body: Record<string, unknown>): Details {
  const bad = (message: string) => createError({ statusCode: 400, message })
  const details: Details = {}
  if (body.summary !== undefined) {
    if (typeof body.summary !== 'string' || body.summary.length > 240)
      throw bad('A description is up to 240 characters.')
    details.summary = body.summary.replace(/\p{Cc}/gu, ' ').trim()
  }
  if (body.tags !== undefined) {
    if (
      !Array.isArray(body.tags) ||
      body.tags.length > 3 ||
      body.tags.some(
        (tag) => !(PLUMBER_COURSE_TAGS as readonly unknown[]).includes(tag),
      )
    )
      throw bad('Pick up to three of the listed tags.')
    details.tags = [...new Set(body.tags)].join(',')
  }
  for (const key of ['spoiler', 'forkable'] as const)
    if (body[key] !== undefined) {
      if (typeof body[key] !== 'boolean') throw bad(`${key} is yes or no.`)
      details[key] = body[key]
    }
  return details
}

export function readReport(body: Record<string, unknown>) {
  const { reason, detail = '' } = body
  if (
    !PLUMBER_COURSE_REPORT_REASONS.some((known) => known.id === reason) ||
    typeof detail !== 'string' ||
    detail.length > 500
  )
    throw createError({
      statusCode: 400,
      message: 'Pick a reason, and keep the note under 500 characters.',
    })
  return { reason: reason as string, detail: detail.trim() }
}

const windows = new Map<string, number[]>()

/** At most `max` of one kind of request per account in `seconds`. */
export function limitPlumberCourses(
  kind: string,
  userId: number,
  max: number,
  seconds: number,
  now = Date.now(),
) {
  const key = `${kind}:${userId}`
  const recent = (windows.get(key) ?? []).filter(
    (t) => now - t < seconds * 1000,
  )
  if (recent.length >= max)
    throw createError({
      statusCode: 429,
      message: 'That is a lot at once. Try again shortly.',
    })
  windows.set(key, [...recent, now])
  if (windows.size > 5000)
    for (const [held, times] of windows)
      if (!times.some((t) => now - t < 3_600_000)) windows.delete(held)
}

/**
 * Replay a recorded run of a course on the server. Returns the ticks it took,
 * or refuses with the reason it does not count.
 */
export async function judgeCourseRun(
  payload: string,
  body: Record<string, unknown>,
  viewer: CourseViewer,
) {
  enforcePlumberTimeRateLimit(viewer.id)
  const { heroine, still: stillCamera = false } = body
  if (
    typeof heroine !== 'number' ||
    !Number.isInteger(heroine) ||
    heroine < 0 ||
    heroine > 0xffffffff ||
    typeof stillCamera !== 'boolean'
  )
    throw createError({ statusCode: 400, message: 'Unreadable run.' })
  const [{ decodePlumberReplay }, { judgeMakerRun, MAKER_PROOF_RULES }] =
    await Promise.all([
      import('~/utils/arcade/games/savePlumberTrial'),
      import('~/utils/arcade/games/savePlumberMakerProof'),
    ])
  const frames = decodePlumberReplay(body.replay)
  if (!frames)
    throw createError({ statusCode: 400, message: 'Unreadable run.' })
  const level = readMakerLevel(JSON.parse(payload))
  const verdict = await inReplayQueue(() =>
    judgeMakerRun(
      level,
      { heroine, stillCamera },
      frames,
      () => new Promise<void>((resolve) => setImmediate(resolve)),
    ),
  )
  if (!verdict.ok)
    throw createError({ statusCode: 422, message: verdict.reason })
  return { ...verdict, rules: MAKER_PROOF_RULES }
}
