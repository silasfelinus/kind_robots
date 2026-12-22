import { createError, type H3Event } from 'h3'
import prisma from './prisma'
import { requireHumanApiUser } from './authGuard'
import {
  plumberTimeRevision,
  type PlumberTimedCourse,
} from '~/utils/arcade/games/savePlumberTimes'

export const PLUMBER_BOARD_SIZE = 10

export type PlumberBoardRow = {
  rank: number
  username: string
  ticks: number
  setAt: string
  mine: boolean
}

export type PlumberBoard = {
  course: string
  revision: string
  rows: PlumberBoardRow[]
  /** The viewer's own place, on the page or below it. */
  mine: { rank: number; ticks: number } | null
}

/** The boards belong to real accounts: no guests and no delegated credentials. */
export async function requirePlumberRunner(event: H3Event) {
  const { user } = await requireHumanApiUser(event)
  if (user.isGuest || user.id === 10)
    throw createError({
      statusCode: 401,
      message: 'Sign in for the time boards.',
    })
  return user
}

/** Fastest first; equal times go to whoever set theirs earlier. */
const BOARD_ORDER = [
  { ticks: 'asc' as const },
  { setAt: 'asc' as const },
  { id: 'asc' as const },
]

type Standing = { id: number; ticks: number; setAt: Date }

async function placeOf(
  board: { courseKey: string; revision: string },
  { id, ticks, setAt }: Standing,
): Promise<number> {
  const ahead = await prisma.plumberCourseTime.count({
    where: {
      ...board,
      OR: [
        { ticks: { lt: ticks } },
        { ticks, setAt: { lt: setAt } },
        { ticks, setAt, id: { lt: id } },
      ],
    },
  })
  return ahead + 1
}

export async function readPlumberBoard(
  course: PlumberTimedCourse,
  viewerId: number,
): Promise<PlumberBoard> {
  const board = {
    courseKey: course.key,
    revision: plumberTimeRevision(course),
  }
  const [rows, own] = await Promise.all([
    prisma.plumberCourseTime.findMany({
      where: board,
      orderBy: BOARD_ORDER,
      take: PLUMBER_BOARD_SIZE,
      select: {
        userId: true,
        ticks: true,
        setAt: true,
        User: { select: { username: true } },
      },
    }),
    prisma.plumberCourseTime.findUnique({
      where: { courseKey_revision_userId: { ...board, userId: viewerId } },
      select: { id: true, ticks: true, setAt: true },
    }),
  ])
  return {
    course: course.key,
    revision: board.revision,
    rows: rows.map((row, index) => ({
      rank: index + 1,
      username: row.User.username,
      ticks: row.ticks,
      setAt: row.setAt.toISOString(),
      mine: row.userId === viewerId,
    })),
    mine: own ? { rank: await placeOf(board, own), ticks: own.ticks } : null,
  }
}

/** Keep a verified time when it is the player's fastest, and say where they stand. */
export async function keepPlumberTime(
  course: PlumberTimedCourse,
  userId: number,
  ticks: number,
): Promise<{ rank: number; best: number; improved: boolean }> {
  const board = {
    courseKey: course.key,
    revision: plumberTimeRevision(course),
  }
  let improved = true
  try {
    await prisma.plumberCourseTime.create({ data: { ...board, userId, ticks } })
  } catch (error) {
    if ((error as { code?: string })?.code !== 'P2002') throw error
    const faster = await prisma.plumberCourseTime.updateMany({
      where: { ...board, userId, ticks: { gt: ticks } },
      data: { ticks, setAt: new Date() },
    })
    improved = faster.count === 1
  }
  const own = await prisma.plumberCourseTime.findUniqueOrThrow({
    where: { courseKey_revision_userId: { ...board, userId } },
    select: { id: true, ticks: true, setAt: true },
  })
  return { rank: await placeOf(board, own), best: own.ticks, improved }
}

const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 8
const recent = new Map<number, number[]>()

export function enforcePlumberTimeRateLimit(userId: number, now = Date.now()) {
  const times = (recent.get(userId) ?? []).filter((at) => now - at < WINDOW_MS)
  if (times.length >= MAX_PER_WINDOW)
    throw createError({
      statusCode: 429,
      message: 'Too many runs at once. Try again in a minute.',
    })
  recent.set(userId, [...times, now])
  if (recent.size > 5000)
    for (const [id, all] of recent)
      if (!all.some((at) => now - at < WINDOW_MS)) recent.delete(id)
}

const MAX_WAITING = 8
let waiting = 0
let last: Promise<unknown> = Promise.resolve()

/** One replay at a time, and a short queue, so checking runs never crowds out the site. */
export async function inReplayQueue<T>(work: () => Promise<T>): Promise<T> {
  if (waiting >= MAX_WAITING)
    throw createError({
      statusCode: 503,
      message: 'Many runs are being checked. Try again in a moment.',
    })
  waiting++
  const mine = last.then(work, work)
  last = mine.catch(() => undefined)
  try {
    return await mine
  } finally {
    waiting--
  }
}
