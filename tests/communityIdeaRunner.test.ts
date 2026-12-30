import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  communityBoard,
  communityIdeaRunner,
} from '../server/utils/communityIdeaRunner'

const theater = { slug: 'fifteen-seconds', isPrivate: false, isMature: false }
const ordinary = { ...theater, slug: 'the-collective' }
const idea = {
  id: 12,
  revision: 0,
  title: 'An empty bus',
  body: 'A paper bus grows legs.',
}
const slot = {
  id: 5,
  botId: 42,
  room: theater.slug,
  everyMinutes: 120,
  slotAt: new Date(8000),
  nextAt: new Date(7208000),
}

function fixture() {
  const env: NodeJS.ProcessEnv = {
    KR_RAINBOW_COMMUNITY_IDEAS_ENABLED: 'true',
    KR_RAINBOW_COMMUNITY_DIRECTOR_BRIEFS_ENABLED: 'true',
  }
  const changes = {
    advanced: false,
    run: null as null | number,
    receipt: null as null | object,
    script: null as null | number,
  }
  const state = { withdrawn: false, lose: false, reads: 0, transactions: 0 }
  const db = {
    forumCommunityIdea: {
      findMany: async (args: {
        where: { board: string; published: boolean; official: boolean }
      }) => {
        state.reads++
        assert.equal(args.where.published, true)
        if (args.where.official) return state.withdrawn ? [] : [idea]
        return [
          idea,
          idea,
          { title: 'A small cart', body: 'Roll it downhill.' },
        ]
      },
    },
    $transaction: async (fn: (tx: object) => Promise<unknown>) => {
      state.transactions++
      const draft = { ...changes }
      const value = await fn({
        $queryRaw: async (
          _sql: TemplateStringsArray,
          id: number,
          revision: number,
          board: string,
        ) => {
          assert.deepEqual([id, revision, board], [12, 0, theater.slug])
          return state.withdrawn ? [] : [idea]
        },
        forumCommunityIdeaReceipt: {
          findUnique: () => draft.receipt,
          create: ({ data }: { data: object }) => {
            draft.receipt = data
          },
        },
        forumBotSchedule: {
          updateMany: ({
            where,
          }: {
            where: { action: string; nextRunAt: Date }
          }) => {
            assert.equal(where.action, 'FILM')
            assert.equal(where.nextRunAt, slot.slotAt)
            if (state.lose || draft.advanced) return { count: 0 }
            draft.advanced = true
            return { count: 1 }
          },
        },
        forumBotRun: {
          create: () => {
            draft.run = 4
            return { id: 4 }
          },
        },
        writeScript: () => {
          draft.script = 9
        },
      })
      Object.assign(changes, draft)
      return value
    },
  }
  return {
    env,
    state,
    changes,
    ...communityIdeaRunner(
      db as unknown as Parameters<typeof communityIdeaRunner>[0],
      env,
    ),
  }
}

test('private, mature, disabled, and ordinary-board official paths never touch storage', async () => {
  const f = fixture()
  assert.equal(communityBoard(ordinary), true)
  assert.equal(await f.nextOfficialFilmIdea(ordinary, true), null)
  assert.equal(
    await f.nextOfficialFilmIdea({ ...theater, isPrivate: true }, true),
    null,
  )
  assert.equal(
    await f.ordinaryCommunityInspiration({ ...theater, isMature: true }),
    null,
  )
  f.env.KR_RAINBOW_COMMUNITY_IDEAS_ENABLED = 'false'
  assert.equal(await f.ordinaryCommunityInspiration(ordinary), null)
  assert.equal(
    await f.bookOfficialFilm(theater, idea, slot, async () =>
      assert.fail('disabled'),
    ),
    'no-idea',
  )
  assert.equal(f.state.reads, 0)
  assert.equal(f.state.transactions, 0)
})

test('published ordinary inspiration is optional, deduplicated and ranked independently from briefs', async () => {
  const f = fixture()
  f.env.KR_RAINBOW_COMMUNITY_DIRECTOR_BRIEFS_ENABLED = 'false'
  assert.equal(await f.nextOfficialFilmIdea(theater, true), null)
  const quotes = JSON.parse((await f.ordinaryCommunityInspiration(ordinary))!)
  assert.deepEqual(quotes, [
    { title: idea.title, body: idea.body },
    { title: 'A small cart', body: 'Roll it downhill.' },
  ])
})

test('one transactional receipt binds a moderation revision to the run, film and first screenplay', async () => {
  const f = fixture()
  const booked = await f.bookOfficialFilm(
    theater,
    idea,
    slot,
    async (tx, run, premise, community) => {
      assert.equal(run, 4)
      assert.ok(premise.text.includes(idea.body))
      assert.deepEqual(JSON.parse(community.quote), {
        title: idea.title,
        body: idea.body,
      })
      ;(tx as unknown as { writeScript(): void }).writeScript()
      return { id: 6, scriptJobId: 9 }
    },
  )
  assert.equal(booked, 'started')
  assert.deepEqual(f.changes, {
    advanced: true,
    run: 4,
    script: 9,
    receipt: {
      ideaId: 12,
      ideaRevision: 0,
      forumBotRunId: 4,
      filmId: 6,
      scriptJobId: 9,
    },
  })
  assert.equal(
    await f.bookOfficialFilm(theater, idea, slot, async () =>
      assert.fail('already used'),
    ),
    'no-idea',
  )
})

test('withdrawn and lost-race appointments never stage or consume a brief', async () => {
  const f = fixture()
  f.state.withdrawn = true
  assert.equal(
    await f.bookOfficialFilm(theater, idea, slot, async () =>
      assert.fail('withdrawn'),
    ),
    'no-idea',
  )
  f.state.withdrawn = false
  f.state.lose = true
  assert.equal(
    await f.bookOfficialFilm(theater, idea, slot, async () =>
      assert.fail('lost race'),
    ),
    'lost-slot',
  )
  assert.deepEqual(f.changes, {
    advanced: false,
    run: null,
    script: null,
    receipt: null,
  })
})

test('first screenplay enqueue failure rolls back the fixture cursor, run and receipt; it can retry', async () => {
  const f = fixture()
  await assert.rejects(
    f.bookOfficialFilm(theater, idea, slot, async (tx) => {
      ;(tx as unknown as { writeScript(): void }).writeScript()
      throw new Error('enqueue failed')
    }),
    /enqueue failed/,
  )
  assert.deepEqual(f.changes, {
    advanced: false,
    run: null,
    script: null,
    receipt: null,
  })
  assert.equal(
    await f.bookOfficialFilm(theater, idea, slot, async () => ({
      id: 6,
      scriptJobId: 9,
    })),
    'started',
  )
})

test('an appointment without a permissible existing film offer does not even read pending briefs', async () => {
  const f = fixture()
  assert.equal(await f.nextOfficialFilmIdea(theater, false), null)
  assert.equal(f.state.reads, 0)
  assert.equal((await f.nextOfficialFilmIdea(theater, true))?.id, idea.id)
})

test('database fixture rejects a duplicate official receipt across two due directors', async () => {
  const sql = new DatabaseSync(':memory:')
  try {
    sql.exec(
      'CREATE TABLE receipt (id INTEGER PRIMARY KEY, run INTEGER UNIQUE, film INTEGER UNIQUE, script INTEGER UNIQUE); CREATE TABLE slot (id INTEGER PRIMARY KEY, used INTEGER NOT NULL)',
    )
    sql.exec('INSERT INTO slot VALUES (5, 0), (6, 0)')
    let serialized: Promise<unknown> = Promise.resolve()
    let runId = 0
    const db = {
      forumCommunityIdea: { findMany: async () => [idea] },
      $transaction: (run: (tx: object) => Promise<unknown>) => {
        const next = serialized.then(async () => {
          sql.exec('BEGIN IMMEDIATE')
          try {
            const result = await run({
              $queryRaw: async () => [idea],
              forumCommunityIdeaReceipt: {
                findUnique: () =>
                  sql
                    .prepare('SELECT id FROM receipt WHERE id = ?')
                    .get(idea.id),
                create: ({
                  data,
                }: {
                  data: {
                    ideaId: number
                    forumBotRunId: number
                    filmId: number
                    scriptJobId: number
                  }
                }) =>
                  sql
                    .prepare('INSERT INTO receipt VALUES (?, ?, ?, ?)')
                    .run(
                      data.ideaId,
                      data.forumBotRunId,
                      data.filmId,
                      data.scriptJobId,
                    ),
              },
              forumBotSchedule: {
                updateMany: ({ where }: { where: { id: number } }) => ({
                  count: Number(
                    sql
                      .prepare(
                        'UPDATE slot SET used = 1 WHERE id = ? AND used = 0',
                      )
                      .run(where.id).changes,
                  ),
                }),
              },
              forumBotRun: { create: () => ({ id: ++runId }) },
            })
            sql.exec('COMMIT')
            return result
          } catch (error) {
            sql.exec('ROLLBACK')
            throw error
          }
        })
        serialized = next.catch(() => undefined)
        return next
      },
    }
    const runner = communityIdeaRunner(
      db as unknown as Parameters<typeof communityIdeaRunner>[0],
      {
        KR_RAINBOW_COMMUNITY_IDEAS_ENABLED: 'true',
        KR_RAINBOW_COMMUNITY_DIRECTOR_BRIEFS_ENABLED: 'true',
      },
    )
    const stage = async (_tx: unknown, run: number) => ({
      id: run + 10,
      scriptJobId: run + 20,
    })
    assert.deepEqual(
      await Promise.all([
        runner.bookOfficialFilm(theater, idea, slot, stage),
        runner.bookOfficialFilm(
          theater,
          idea,
          { ...slot, id: 6, botId: 43 },
          stage,
        ),
      ]),
      ['started', 'no-idea'],
    )
    assert.equal(sql.prepare('SELECT count(*) AS n FROM receipt').get()?.n, 1)
    assert.equal(
      sql.prepare('SELECT used FROM slot WHERE id = 6').get()?.used,
      0,
    )
  } finally {
    sql.close()
  }
})
