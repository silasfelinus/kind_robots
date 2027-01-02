import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EVERY_FORUM } from '../utils/forumBots'
import {
  confirmTurnClaimable,
  createBusyRunIndex,
  loadDrawingArtJobsById,
  loadRunFilmsByRunId,
  loadStartTurnBatch,
  loadWritingJobsById,
  uniquePositiveIds,
  type WritingTextJob,
} from '../server/utils/forumBotBatch'

test('uniquePositiveIds deduplicates positive numeric ids in order', () => {
  assert.deepEqual(
    uniquePositiveIds([null, 0, -3, 7, 2, 7, undefined, 2, 9]),
    [7, 2, 9],
  )
  assert.deepEqual(uniquePositiveIds([null, undefined, 0]), [])
})

test('createBusyRunIndex matches rooms, EVERY_FORUM, and marked runs', () => {
  const busy = createBusyRunIndex([
    { botId: 1, room: 'the-collective', action: 'POST' },
    { botId: 2, room: 'news', action: 'IDEAS' },
  ])

  assert.equal(
    busy.has({ botId: 1, room: 'the-collective', action: 'POST' }),
    true,
  )
  assert.equal(busy.has({ botId: 1, room: 'news', action: 'POST' }), false)
  assert.equal(busy.has({ botId: 1, room: EVERY_FORUM, action: 'POST' }), true)
  assert.equal(
    busy.has({ botId: 1, room: 'the-collective', action: 'PICTURE' }),
    false,
  )
  assert.equal(
    busy.has({ botId: 2, room: 'the-collective', action: 'IDEAS' }),
    false,
  )
  assert.equal(busy.has({ botId: 2, room: EVERY_FORUM, action: 'IDEAS' }), true)

  busy.mark({ botId: 3, room: 'memes', action: 'POST' })
  assert.equal(busy.has({ botId: 3, room: 'memes', action: 'POST' }), true)
  assert.equal(busy.has({ botId: 3, room: EVERY_FORUM, action: 'POST' }), true)
  assert.equal(busy.has({ botId: 3, room: 'news', action: 'POST' }), false)
})

test('loadStartTurnBatch batches bot and busy-run queries', async () => {
  let botQueries = 0
  let runQueries = 0
  const db = {
    forumBot: {
      findMany: async (args: { where: { id: { in: number[] } } }) => {
        botQueries += 1
        assert.deepEqual(args.where.id.in, [10, 20, 30])
        return [
          { id: 10, name: 'Ada' },
          { id: 20, name: 'Bram' },
        ]
      },
    },
    forumBotRun: {
      findMany: async (args: {
        where: {
          botId: { in: number[] }
          trigger: { not: 'POOL' }
          outcome: { in: ['WRITING', 'DRAWING'] }
        }
        select: { botId: true; room: true; action: true }
      }) => {
        runQueries += 1
        assert.deepEqual(args.where.botId.in, [10, 20, 30])
        assert.equal(args.where.trigger.not, 'POOL')
        assert.deepEqual(args.where.outcome.in, ['WRITING', 'DRAWING'])
        assert.deepEqual(args.select, {
          botId: true,
          room: true,
          action: true,
        })
        return [{ botId: 10, room: 'the-collective', action: 'POST' }]
      },
    },
  }

  const due = [
    { id: 1, botId: 10, room: 'the-collective', action: 'POST' },
    { id: 2, botId: 10, room: EVERY_FORUM, action: 'POST' },
    { id: 3, botId: 10, room: 'news', action: 'POST' },
    { id: 4, botId: 20, room: 'memes', action: 'PICTURE' },
    { id: 5, botId: 30, room: 'memes', action: 'POST' },
  ]

  const result = await loadStartTurnBatch(db, due)
  assert.equal(botQueries, 1)
  assert.equal(runQueries, 1)
  assert.deepEqual(
    result.rawBots.map((bot) => bot.id),
    [10, 20],
  )
  assert.deepEqual(
    result.pending.map((schedule) => schedule.id),
    [3, 4, 5],
  )

  result.busy.mark({ botId: 20, room: 'memes', action: 'PICTURE' })
  assert.equal(result.busy.has(due[3]!), true)

  const empty = await loadStartTurnBatch(db, [])
  assert.equal(botQueries, 1)
  assert.equal(runQueries, 1)
  assert.deepEqual(empty.rawBots, [])
  assert.deepEqual(empty.pending, [])
})

test('loadWritingJobsById batches lookups and skips empty sets', async () => {
  let queries = 0
  const sampleJob = (id: number, status: string): WritingTextJob => ({
    id,
    status,
    provider: 'ollama',
    model: 'qwen',
    priority: 0,
    idempotencyKey: `forumbot:${id}`,
    request: '{}',
    result: '{"text":"hi"}',
  })
  const textJob = {
    findMany: async (args: { where: { id: { in: number[] } } }) => {
      queries += 1
      assert.deepEqual(args.where.id.in, [101, 202])
      return [sampleJob(101, 'DONE'), sampleJob(202, 'PENDING')]
    },
  }

  const jobs = await loadWritingJobsById(textJob, [
    { textJobId: null },
    { textJobId: 101 },
    { textJobId: 202 },
    { textJobId: 101 },
  ])
  assert.equal(queries, 1)
  assert.equal(jobs.get(101)?.status, 'DONE')
  assert.equal(jobs.get(202)?.status, 'PENDING')
  assert.equal(jobs.get(303), undefined)

  const empty = await loadWritingJobsById(textJob, [{ textJobId: null }])
  assert.equal(queries, 1)
  assert.equal(empty.size, 0)
})

test('loadDrawingArtJobsById and loadRunFilmsByRunId batch reads', async () => {
  let artQueries = 0
  let filmQueries = 0
  const artJob = {
    findMany: async (args: { where: { id: { in: number[] } } }) => {
      artQueries += 1
      assert.deepEqual(args.where.id.in, [50, 60])
      return [
        { id: 50, status: 'DONE' },
        { id: 60, status: 'RUNNING' },
      ]
    },
  }
  const artJobs = await loadDrawingArtJobsById(artJob, [
    { artJobId: 50 },
    { artJobId: null },
    { artJobId: 60 },
  ])
  assert.equal(artQueries, 1)
  assert.equal(artJobs.get(50)?.status, 'DONE')
  assert.equal(artJobs.get(60)?.status, 'RUNNING')
  assert.equal((await loadDrawingArtJobsById(artJob, [])).size, 0)
  assert.equal(artQueries, 1)

  const filmModel = {
    findMany: async (args: {
      where: { botRunId: { in: number[] } }
      orderBy: { id: 'asc' }
    }) => {
      filmQueries += 1
      assert.deepEqual(args.where.botRunId.in, [7, 8])
      assert.deepEqual(args.orderBy, { id: 'asc' })
      return [
        {
          botRunId: 7,
          status: 'DONE',
          error: null,
          isPublic: true,
          roomId: null,
          title: 'First',
        },
        {
          botRunId: 7,
          status: 'FAILED',
          error: 'later duplicate',
          isPublic: true,
          roomId: null,
          title: 'Second',
        },
        {
          botRunId: null,
          status: 'DONE',
          error: null,
          isPublic: true,
          roomId: null,
          title: 'Orphan',
        },
      ]
    },
  }
  const films = await loadRunFilmsByRunId(filmModel, [{ id: 7 }, { id: 8 }])
  assert.equal(filmQueries, 1)
  assert.equal(films.get(7)?.title, 'First')
  assert.equal(films.get(8), undefined)
  assert.equal((await loadRunFilmsByRunId(filmModel, [])).size, 0)
  assert.equal(filmQueries, 1)
})

test('confirmTurnClaimable checks bot, owner, and busy runs', async () => {
  const approvedAt = new Date('2027-01-01T00:00:00.000Z')
  type FakeUser = {
    id: number
    isActive: boolean
    isRestricted: boolean
    isAdmin: boolean
    showsMature: boolean
  }
  const resolveOwner = (user: FakeUser | null) =>
    user && user.isActive && !user.isRestricted
      ? {
          id: user.id,
          isAdmin: user.isAdmin,
          showsMature: user.showsMature,
        }
      : null
  const makeDb = (overrides?: {
    bot?: {
      isActive: boolean
      approvedAt: Date | null
      enabled: boolean
      userId: number
    } | null
    user?: FakeUser | null
    busyCount?: number
    expectRoom?: string | undefined
  }) => ({
    forumBot: {
      findUnique: async () =>
        overrides && 'bot' in overrides
          ? (overrides.bot ?? null)
          : { isActive: true, approvedAt, enabled: true, userId: 7 },
    },
    user: {
      findUnique: async (args: {
        where: { id: number }
        include: { UserRoles: { select: { role: true } } }
      }) => {
        assert.deepEqual(args.include, {
          UserRoles: { select: { role: true } },
        })
        return overrides && 'user' in overrides
          ? (overrides.user ?? null)
          : {
              id: 7,
              isActive: true,
              isRestricted: false,
              isAdmin: false,
              showsMature: true,
            }
      },
    },
    forumBotRun: {
      count: async (args: {
        where: {
          botId: number
          room?: string
          action: string
          trigger: { not: 'POOL' }
          outcome: { in: ['WRITING', 'DRAWING'] }
        }
      }) => {
        if (overrides && 'expectRoom' in overrides) {
          assert.equal(args.where.room, overrides.expectRoom)
        }
        assert.equal(args.where.trigger.not, 'POOL')
        assert.deepEqual(args.where.outcome.in, ['WRITING', 'DRAWING'])
        return overrides?.busyCount ?? 0
      },
    },
  })

  const schedule = { botId: 10, room: 'the-collective', action: 'POST' }
  const bot = { id: 10, userId: 7 }

  assert.deepEqual(
    await confirmTurnClaimable(
      makeDb({ expectRoom: 'the-collective' }),
      schedule,
      bot,
      resolveOwner,
    ),
    { status: 'ok', owner: { id: 7, isAdmin: false, showsMature: true } },
  )
  assert.deepEqual(
    await confirmTurnClaimable(
      makeDb({ busyCount: 1, expectRoom: undefined }),
      { ...schedule, room: EVERY_FORUM },
      bot,
      resolveOwner,
    ),
    { status: 'busy' },
  )
  assert.deepEqual(
    await confirmTurnClaimable(
      makeDb({
        bot: { isActive: true, approvedAt, enabled: false, userId: 7 },
      }),
      schedule,
      bot,
      resolveOwner,
    ),
    { status: 'bot-unrunnable' },
  )
  assert.deepEqual(
    await confirmTurnClaimable(
      makeDb({
        user: {
          id: 7,
          isActive: true,
          isRestricted: true,
          isAdmin: false,
          showsMature: false,
        },
      }),
      schedule,
      bot,
      resolveOwner,
    ),
    { status: 'owner-unrunnable' },
  )
})
