import { EVERY_FORUM } from '../../utils/forumBots'

export type BusyRunKey = {
  botId: number
  room: string
  action: string
}

export type BusyRunIndex = {
  has: (schedule: BusyRunKey) => boolean
  mark: (run: BusyRunKey) => void
}

export type WritingTextJob = {
  id: number
  status: string
  provider: string
  model: string
  priority: number
  idempotencyKey: string | null
  request: string
  result: string | null
}

export type DrawingArtJob = {
  id: number
  status: string
}

export type RunFilmSummary = {
  botRunId: number | null
  status: string
  error: string | null
  isPublic: boolean
  roomId: number | null
  title: string
}

export type StartTurnBatchDb<TBot> = {
  forumBot: {
    findMany: (args: {
      where: { id: { in: number[] } }
    }) => PromiseLike<TBot[]>
  }
  forumBotRun: {
    findMany: (args: {
      where: {
        botId: { in: number[] }
        trigger: { not: 'POOL' }
        outcome: { in: ['WRITING', 'DRAWING'] }
      }
      select: { botId: true; room: true; action: true }
    }) => PromiseLike<BusyRunKey[]>
  }
}

export type WritingJobBatchModel = {
  findMany: (args: {
    where: { id: { in: number[] } }
    select: {
      id: true
      status: true
      provider: true
      model: true
      priority: true
      idempotencyKey: true
      request: true
      result: true
    }
  }) => PromiseLike<WritingTextJob[]>
}

export type DrawingArtJobBatchModel = {
  findMany: (args: {
    where: { id: { in: number[] } }
    select: { id: true; status: true }
  }) => PromiseLike<DrawingArtJob[]>
}

export type RunFilmBatchModel = {
  findMany: (args: {
    where: { botRunId: { in: number[] } }
    orderBy: { id: 'asc' }
    select: {
      botRunId: true
      status: true
      error: true
      isPublic: true
      roomId: true
      title: true
    }
  }) => PromiseLike<RunFilmSummary[]>
}

export type TurnClaimCheckDb<TUser> = {
  forumBot: {
    findUnique: (args: {
      where: { id: number }
      select: {
        isActive: true
        approvedAt: true
        enabled: true
        userId: true
      }
    }) => PromiseLike<{
      isActive: boolean
      approvedAt: Date | null
      enabled: boolean
      userId: number
    } | null>
  }
  user: {
    findUnique: (args: {
      where: { id: number }
      include: { UserRoles: { select: { role: true } } }
    }) => PromiseLike<TUser | null>
  }
  forumBotRun: {
    count: (args: {
      where: {
        botId: number
        room?: string
        action: string
        trigger: { not: 'POOL' }
        outcome: { in: ['WRITING', 'DRAWING'] }
      }
    }) => PromiseLike<number>
  }
}

export type TurnClaimCheckResult<TOwner> =
  | { status: 'ok'; owner: TOwner }
  | { status: 'busy' }
  | { status: 'bot-unrunnable' }
  | { status: 'owner-unrunnable' }

export function uniquePositiveIds(
  values: ReadonlyArray<number | null | undefined>,
): number[] {
  const seen = new Set<number>()
  const ids: number[] = []
  for (const value of values) {
    if (typeof value === 'number' && value > 0 && !seen.has(value)) {
      seen.add(value)
      ids.push(value)
    }
  }
  return ids
}

export function createBusyRunIndex(runs: readonly BusyRunKey[]): BusyRunIndex {
  const roomsByBotAction = new Map<string, Set<string>>()
  const mark = (run: BusyRunKey) => {
    const key = `${run.botId}:${run.action}`
    let rooms = roomsByBotAction.get(key)
    if (!rooms) {
      rooms = new Set()
      roomsByBotAction.set(key, rooms)
    }
    rooms.add(run.room)
  }
  for (const run of runs) mark(run)
  const has = (schedule: BusyRunKey) => {
    const rooms = roomsByBotAction.get(`${schedule.botId}:${schedule.action}`)
    if (!rooms?.size) return false
    return schedule.room === EVERY_FORUM ? true : rooms.has(schedule.room)
  }
  return { has, mark }
}

export async function loadStartTurnBatch<
  TBot extends { id: number },
  TSchedule extends BusyRunKey,
>(
  db: StartTurnBatchDb<TBot>,
  due: readonly TSchedule[],
): Promise<{
  rawBots: TBot[]
  busy: BusyRunIndex
  pending: TSchedule[]
}> {
  const botIds = uniquePositiveIds(due.map((schedule) => schedule.botId))
  if (!botIds.length) {
    return { rawBots: [], busy: createBusyRunIndex([]), pending: [] }
  }
  const [rawBots, busyRuns] = await Promise.all([
    db.forumBot.findMany({ where: { id: { in: botIds } } }),
    db.forumBotRun.findMany({
      where: {
        botId: { in: botIds },
        trigger: { not: 'POOL' },
        outcome: { in: ['WRITING', 'DRAWING'] },
      },
      select: { botId: true, room: true, action: true },
    }),
  ])
  const busy = createBusyRunIndex(busyRuns)
  const pending = due.filter((schedule) => !busy.has(schedule))
  return { rawBots, busy, pending }
}

export async function loadWritingJobsById(
  textJob: WritingJobBatchModel,
  runs: ReadonlyArray<{ textJobId: number | null }>,
): Promise<Map<number, WritingTextJob>> {
  const textJobIds = uniquePositiveIds(runs.map((run) => run.textJobId))
  if (!textJobIds.length) return new Map()
  const jobs = await textJob.findMany({
    where: { id: { in: textJobIds } },
    select: {
      id: true,
      status: true,
      provider: true,
      model: true,
      priority: true,
      idempotencyKey: true,
      request: true,
      result: true,
    },
  })
  return new Map(jobs.map((job) => [job.id, job]))
}

export async function loadDrawingArtJobsById(
  artJob: DrawingArtJobBatchModel,
  runs: ReadonlyArray<{ artJobId: number | null }>,
): Promise<Map<number, DrawingArtJob>> {
  const artJobIds = uniquePositiveIds(runs.map((run) => run.artJobId))
  if (!artJobIds.length) return new Map()
  const jobs = await artJob.findMany({
    where: { id: { in: artJobIds } },
    select: { id: true, status: true },
  })
  return new Map(jobs.map((job) => [job.id, job]))
}

export async function loadRunFilmsByRunId(
  fifteenSecondsFilm: RunFilmBatchModel,
  runs: ReadonlyArray<{ id: number }>,
): Promise<Map<number, RunFilmSummary>> {
  const runIds = uniquePositiveIds(runs.map((run) => run.id))
  if (!runIds.length) return new Map()
  const films = await fifteenSecondsFilm.findMany({
    where: { botRunId: { in: runIds } },
    orderBy: { id: 'asc' },
    select: {
      botRunId: true,
      status: true,
      error: true,
      isPublic: true,
      roomId: true,
      title: true,
    },
  })
  const byRunId = new Map<number, RunFilmSummary>()
  for (const film of films) {
    if (film.botRunId !== null && !byRunId.has(film.botRunId)) {
      byRunId.set(film.botRunId, film)
    }
  }
  return byRunId
}

export async function confirmTurnClaimable<TUser, TOwner>(
  db: TurnClaimCheckDb<TUser>,
  schedule: BusyRunKey,
  bot: { id: number; userId: number },
  resolveOwner: (user: TUser | null) => TOwner | null,
): Promise<TurnClaimCheckResult<TOwner>> {
  const [freshBot, freshUser, busyCount] = await Promise.all([
    db.forumBot.findUnique({
      where: { id: bot.id },
      select: {
        isActive: true,
        approvedAt: true,
        enabled: true,
        userId: true,
      },
    }),
    db.user.findUnique({
      where: { id: bot.userId },
      include: { UserRoles: { select: { role: true } } },
    }),
    db.forumBotRun.count({
      where: {
        botId: schedule.botId,
        ...(schedule.room === EVERY_FORUM ? {} : { room: schedule.room }),
        action: schedule.action,
        trigger: { not: 'POOL' },
        outcome: { in: ['WRITING', 'DRAWING'] },
      },
    }),
  ])
  if (busyCount > 0) return { status: 'busy' }
  if (
    !freshBot ||
    !freshBot.isActive ||
    !freshBot.approvedAt ||
    !freshBot.enabled ||
    freshBot.userId !== bot.userId
  ) {
    return { status: 'bot-unrunnable' }
  }
  const owner = resolveOwner(freshUser)
  if (!owner) return { status: 'owner-unrunnable' }
  return { status: 'ok', owner }
}
