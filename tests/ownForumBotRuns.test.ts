import assert from 'node:assert/strict'
import test from 'node:test'
import {
  OWN_RUN_PAGE_SIZE,
  ownForumRunPage,
  ownRunCursor,
} from '../utils/ownForumBotRuns.ts'

const at = new Date('2030-01-01T12:00:00.000Z')
const bot = (id: number, extra = {}) => ({
  id,
  userId: 7,
  name: 'Fixture ' + id,
  kind: 'TEXT',
  avatarImage: null,
  chatBotId: null,
  characterId: null,
  isMature: false,
  ...extra,
})
const source = (id: number, extra = {}) => ({
  id,
  userId: 7,
  isActive: true,
  isPublic: false,
  isMature: false,
  ...extra,
})
const run = (id: number, botId: number, room = 'the-collective') => ({
  id,
  botId,
  room,
  createdAt: at,
  updatedAt: at,
  action: 'FILM',
  trigger: 'SLOT',
  outcome: 'DRAWING',
  prompt: 'must not be exposed',
  title: 'must not be exposed',
  body: 'must not be exposed',
  detail: 'must not be exposed',
})
const rooms = new Map([
  ['the-collective', 'The Collective'],
  ['own-room', 'Private room you own'],
])

test('owner and room boundaries hold even if a dependency returns an unexpected row', async () => {
  const result = await ownForumRunPage(
    { userId: 7, includeMature: false, rooms, cursor: null },
    {
      bots: async (userId) => {
        assert.equal(userId, 7)
        return [
          bot(1),
          bot(2, { userId: 8 }),
          bot(3, { isMature: true }),
          bot(4, { characterId: 40 }),
          bot(5, { chatBotId: 50 }),
          bot(6, { characterId: 60 }),
          bot(9, { characterId: 90 }),
        ]
      },
      sources: async (owned) => {
        assert.deepEqual(
          owned.map(({ id }) => id),
          [1, 4, 5, 6, 9],
        )
        return {
          bots: [source(50, { isMature: true })],
          characters: [
            source(40, { userId: 8 }),
            source(60),
            source(90, { isActive: false }),
          ],
        }
      },
      runs: async (ids, readable, cursor, take) => {
        assert.deepEqual(ids, [1, 6])
        assert.deepEqual(readable, ['the-collective', 'own-room'])
        assert.equal(cursor, null)
        assert.equal(take, OWN_RUN_PAGE_SIZE + 1)
        return [
          run(25, 1, 'own-room'),
          run(24, 1, 'other-private-room'),
          run(23, 2),
          run(22, 5),
          run(21, 6),
          run(20, 9),
        ]
      },
      portraits: async (bots) => {
        assert.deepEqual(
          bots.map(({ id }) => id),
          [1, 6],
        )
        return new Map([[1, '/api/v1/forum/bots/1/portrait']])
      },
    },
  )
  assert.deepEqual(
    result.runs.map((row) => row.id),
    [25, 21],
  )
  assert.deepEqual(result.runs[0], {
    id: 25,
    at,
    updatedAt: at,
    bot: {
      id: 1,
      kind: 'TEXT',
      name: 'Fixture 1',
      imageUrl: '/api/v1/forum/bots/1/portrait',
    },
    roomLabel: 'Private room you own',
    action: 'FILM',
    outcome: 'DRAWING',
    trigger: 'SLOT',
  })
  assert.equal(result.runs[1]?.bot.imageUrl, null)
  assert.equal(result.nextCursor, null)
})

test('recorded runs paginate newest first with a stable bounded ID cursor', async () => {
  const all = Array.from({ length: 62 }, (_, i) => run(100 - i, 1))
  const deps = {
    bots: async () => [bot(1, { isMature: true })],
    sources: async () => ({ bots: [], characters: [] }),
    runs: async (
      _bots: number[],
      _rooms: string[],
      cursor: number | null,
      take: number,
    ) => all.filter((row) => cursor === null || row.id < cursor).slice(0, take),
    portraits: async () => new Map(),
  }
  const opts = { userId: 7, includeMature: true, rooms }
  const first = await ownForumRunPage({ ...opts, cursor: null }, deps)
  assert.equal(first.runs.length, 60)
  assert.equal(first.nextCursor, 41)
  const next = await ownForumRunPage(
    { ...opts, cursor: first.nextCursor },
    deps,
  )
  assert.deepEqual(
    next.runs.map(({ id }) => id),
    [40, 39],
  )
  assert.equal(next.nextCursor, null)
})

test('cursor accepts only positive Prisma Int IDs', () => {
  for (const input of [
    undefined,
    [],
    ['3'],
    '0',
    '-4',
    '1.6',
    '1e3',
    '2147483648',
  ])
    assert.equal(ownRunCursor(input), null)
  assert.equal(ownRunCursor('2147483647'), 2_147_483_647)
})
