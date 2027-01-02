import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { serveRoutes } from './helpers/animatorSceneServer'

type DreamFixture = {
  id: number
  userId: number | null
  isPublic: boolean
  isMature: boolean
  packId: number | null
}

type RelationFixture = {
  id: number
  createdAt: Date
  updatedAt: Date
  fromDreamId: number
  toDreamId: number
  relationType: 'IS_A' | 'APPEARS_IN' | 'CONTAINS' | 'RELATED' | 'INSPIRED_BY'
  note: string | null
}

type GrantFixture = {
  id: number
  granteeId: number
  subjectType: string
  subjectId: number
  status: string
  level: string
  expiresAt: Date | null
}

type MockAuth = {
  user: {
    id: number
    Role?: string
    roles?: string[]
    UserRoles?: { role: string }[]
    showMature?: boolean
  }
  isAdmin: boolean
} | null

type FixtureState = {
  auth: MockAuth
  dreams: Map<number, DreamFixture>
  relations: RelationFixture[]
  grants: GrantFixture[]
  lastWhere: unknown
}

const dreamsList: DreamFixture[] = [
  { id: 1, userId: 10, isPublic: true, isMature: false, packId: null },
  { id: 2, userId: 10, isPublic: true, isMature: false, packId: null },
  { id: 3, userId: 10, isPublic: false, isMature: false, packId: null },
  { id: 4, userId: 10, isPublic: true, isMature: true, packId: null },
  { id: 5, userId: 10, isPublic: false, isMature: true, packId: null },
  { id: 6, userId: 20, isPublic: false, isMature: false, packId: null },
  { id: 7, userId: 20, isPublic: false, isMature: true, packId: null },
  { id: 8, userId: 10, isPublic: false, isMature: false, packId: 500 },
  { id: 9, userId: 10, isPublic: false, isMature: true, packId: 500 },
  { id: 10, userId: 10, isPublic: false, isMature: false, packId: 600 },
  { id: 11, userId: 30, isPublic: false, isMature: true, packId: null },
]

const baseTime = new Date('2027-01-01T00:00:00.000Z')
const relationsList: RelationFixture[] = [
  {
    id: 101,
    createdAt: baseTime,
    updatedAt: baseTime,
    fromDreamId: 1,
    toDreamId: 2,
    relationType: 'RELATED',
    note: 'public to public',
  },
  {
    id: 102,
    createdAt: baseTime,
    updatedAt: baseTime,
    fromDreamId: 1,
    toDreamId: 3,
    relationType: 'INSPIRED_BY',
    note: 'secret note on private target',
  },
  {
    id: 103,
    createdAt: baseTime,
    updatedAt: baseTime,
    fromDreamId: 3,
    toDreamId: 2,
    relationType: 'CONTAINS',
    note: 'secret note on private source',
  },
  {
    id: 104,
    createdAt: baseTime,
    updatedAt: baseTime,
    fromDreamId: 1,
    toDreamId: 4,
    relationType: 'RELATED',
    note: 'public to public mature',
  },
  {
    id: 105,
    createdAt: baseTime,
    updatedAt: baseTime,
    fromDreamId: 4,
    toDreamId: 2,
    relationType: 'APPEARS_IN',
    note: 'public mature to public',
  },
  {
    id: 106,
    createdAt: baseTime,
    updatedAt: baseTime,
    fromDreamId: 3,
    toDreamId: 5,
    relationType: 'RELATED',
    note: 'private to private mature',
  },
  {
    id: 107,
    createdAt: baseTime,
    updatedAt: baseTime,
    fromDreamId: 6,
    toDreamId: 1,
    relationType: 'INSPIRED_BY',
    note: 'viewer20 private to public',
  },
  {
    id: 108,
    createdAt: baseTime,
    updatedAt: baseTime,
    fromDreamId: 6,
    toDreamId: 7,
    relationType: 'RELATED',
    note: 'viewer20 own private to own mature',
  },
  {
    id: 109,
    createdAt: baseTime,
    updatedAt: baseTime,
    fromDreamId: 1,
    toDreamId: 8,
    relationType: 'CONTAINS',
    note: 'public to pack-500 safe dream',
  },
  {
    id: 110,
    createdAt: baseTime,
    updatedAt: baseTime,
    fromDreamId: 1,
    toDreamId: 9,
    relationType: 'CONTAINS',
    note: 'public to pack-500 mature dream',
  },
  {
    id: 111,
    createdAt: baseTime,
    updatedAt: baseTime,
    fromDreamId: 1,
    toDreamId: 10,
    relationType: 'CONTAINS',
    note: 'public to pack-600 ungranted dream',
  },
  {
    id: 112,
    createdAt: baseTime,
    updatedAt: baseTime,
    fromDreamId: 11,
    toDreamId: 1,
    relationType: 'RELATED',
    note: 'child own mature dream',
  },
]

const grantsList: GrantFixture[] = [
  {
    id: 1,
    granteeId: 20,
    subjectType: 'PACK',
    subjectId: 500,
    status: 'ACTIVE',
    level: 'VIEW',
    expiresAt: new Date(Date.now() + 86_400_000),
  },
  {
    id: 2,
    granteeId: 20,
    subjectType: 'PACK',
    subjectId: 600,
    status: 'ACTIVE',
    level: 'VIEW',
    expiresAt: new Date(Date.now() - 86_400_000),
  },
  {
    id: 3,
    granteeId: 21,
    subjectType: 'PACK',
    subjectId: 500,
    status: 'REVOKED',
    level: 'VIEW',
    expiresAt: null,
  },
]

function matchesWhere(
  row: Record<string, unknown>,
  where: Record<string, unknown> | undefined,
  resolveRelation?: (key: string) => Record<string, unknown> | undefined,
): boolean {
  if (!where) return true

  for (const [key, expected] of Object.entries(where)) {
    if (key === 'AND') {
      const clauses = Array.isArray(expected) ? expected : [expected]
      if (
        !clauses.every((clause) =>
          matchesWhere(
            row,
            clause as Record<string, unknown>,
            resolveRelation,
          ),
        )
      ) {
        return false
      }
      continue
    }

    if (key === 'OR') {
      const clauses = expected as Record<string, unknown>[]
      if (
        !clauses.some((clause) => matchesWhere(row, clause, resolveRelation))
      ) {
        return false
      }
      continue
    }

    if (key === 'NOT') {
      const clauses = Array.isArray(expected) ? expected : [expected]
      if (
        clauses.some((clause) =>
          matchesWhere(
            row,
            clause as Record<string, unknown>,
            resolveRelation,
          ),
        )
      ) {
        return false
      }
      continue
    }

    if (resolveRelation && (key === 'FromDream' || key === 'ToDream')) {
      const related = resolveRelation(key)
      if (!related) return false
      const filter = expected as Record<string, unknown>
      const nested =
        'is' in filter
          ? (filter.is as Record<string, unknown>)
          : (filter as Record<string, unknown>)
      if (!matchesWhere(related, nested)) return false
      continue
    }

    const actual = row[key]
    if (
      expected &&
      typeof expected === 'object' &&
      !(expected instanceof Date)
    ) {
      const op = expected as Record<string, unknown>
      if ('in' in op) {
        if (!(op.in as unknown[]).includes(actual)) return false
        continue
      }
      if ('gt' in op) {
        if (!(actual instanceof Date) || !(op.gt instanceof Date)) return false
        if (actual.getTime() <= op.gt.getTime()) return false
        continue
      }
    }

    if (actual !== expected) return false
  }

  return true
}

const fixtureKey = '__dreamRelationsGetFixture__'
const state: FixtureState = {
  auth: null,
  dreams: new Map(dreamsList.map((dream) => [dream.id, dream])),
  relations: relationsList,
  grants: grantsList,
  lastWhere: null,
}
;(globalThis as Record<string, unknown>)[fixtureKey] = {
  state,
  matchesWhere,
}

let api: Awaited<ReturnType<typeof serveRoutes>> | undefined

before(async () => {
  api = await serveRoutes(
    [
      [
        'get',
        '/api/dream-relations',
        'server/api/dream-relations/index.get.ts',
      ],
    ],
    {
      client: `
        export const GrantLevel = { VIEW: 'VIEW', ADMIN: 'ADMIN' }
      `,
      authGuard: `
        import { createError } from 'h3'
        export async function requireApiUser() {
          const auth = globalThis.${fixtureKey}.state.auth
          if (!auth) {
            throw createError({
              statusCode: 401,
              message: 'Invalid or expired token.',
            })
          }
          return auth
        }
      `,
      error: `
        export function errorHandler(error) {
          return {
            success: false,
            message: error?.message || 'Error',
            statusCode: error?.statusCode || 500,
          }
        }
      `,
      prisma: `
        const { state, matchesWhere } = globalThis.${fixtureKey}
        export default {
          grant: {
            async findMany({ where }) {
              return state.grants
                .filter((grant) => matchesWhere(grant, where))
                .map((grant) => ({ subjectId: grant.subjectId }))
            },
          },
          dreamRelation: {
            async findMany({ where }) {
              state.lastWhere = where
              return state.relations.filter((relation) =>
                matchesWhere(relation, where, (key) =>
                  key === 'FromDream'
                    ? state.dreams.get(relation.fromDreamId)
                    : state.dreams.get(relation.toDreamId),
                ),
              )
            },
          },
        }
      `,
    },
  )
})

after(() => {
  api?.close()
  delete (globalThis as Record<string, unknown>)[fixtureKey]
})

async function fetchRelations(query = ''): Promise<{
  status: number
  body: {
    success: boolean
    data?: Array<{ id: number; note: string | null }>
  }
}> {
  assert.ok(api)
  const res = await fetch(`${api.base}/api/dream-relations${query}`)
  return {
    status: res.status,
    body: (await res.json()) as {
      success: boolean
      data?: Array<{ id: number; note: string | null }>
    },
  }
}

test('unauthenticated requests are rejected with 401', async () => {
  state.auth = null
  const res = await fetchRelations()
  assert.equal(res.status, 401)
  assert.equal(res.body.success, false)
})

test(
  'non-owner adult with showMature=false sees only viewable non-mature edges',
  async () => {
  state.auth = {
    user: { id: 20, Role: 'USER', showMature: false },
    isAdmin: false,
  }

  const all = await fetchRelations()
  assert.equal(all.status, 200)
  assert.deepEqual(
    all.body.data?.map((r) => r.id),
    [101, 107, 108, 109],
  )

  for (const probe of [
    '?dreamId=3',
    '?fromDreamId=3',
    '?toDreamId=3',
    '?dreamId=4',
    '?dreamId=5',
    '?dreamId=9',
    '?dreamId=10',
  ]) {
    const res = await fetchRelations(probe)
    assert.equal(res.status, 200)
    assert.deepEqual(res.body.data, [], `expected empty result for ${probe}`)
  }

  const filtered = await fetchRelations('?dreamId=6&relationType=INSPIRED_BY')
  assert.equal(filtered.status, 200)
  assert.deepEqual(
    filtered.body.data?.map((r) => r.id),
    [107],
  )
})

test(
  'non-owner adult with showMature=true sees public and pack mature edges',
  async () => {
  state.auth = {
    user: { id: 20, Role: 'USER', showMature: true },
    isAdmin: false,
  }

  const all = await fetchRelations()
  assert.equal(all.status, 200)
  assert.deepEqual(
    all.body.data?.map((r) => r.id),
    [101, 104, 105, 107, 108, 109, 110],
  )

  const privateProbe = await fetchRelations('?dreamId=3')
  assert.deepEqual(privateProbe.body.data, [])
})

test(
  'revoked or missing PACK grants do not expose pack-gated dream relations',
  async () => {
  state.auth = {
    user: { id: 21, Role: 'USER', showMature: true },
    isAdmin: false,
  }

  const all = await fetchRelations()
  assert.equal(all.status, 200)
  assert.deepEqual(
    all.body.data?.map((r) => r.id),
    [101, 104, 105],
  )
})

test(
  'CHILD accounts never see mature edges even with showMature=true or ADMIN',
  async () => {
  state.auth = {
    user: { id: 30, Role: 'CHILD', showMature: true },
    isAdmin: false,
  }

  const childRes = await fetchRelations()
  assert.equal(childRes.status, 200)
  assert.deepEqual(
    childRes.body.data?.map((r) => r.id),
    [101],
  )

  const ownMatureProbe = await fetchRelations('?dreamId=11')
  assert.deepEqual(ownMatureProbe.body.data, [])

  state.auth = {
    user: {
      id: 30,
      Role: 'ADMIN',
      UserRoles: [{ role: 'ADMIN' }, { role: 'CHILD' }],
      showMature: true,
    },
    isAdmin: true,
  }

  const childAdminRes = await fetchRelations()
  assert.equal(childAdminRes.status, 200)
  assert.deepEqual(
    childAdminRes.body.data?.map((r) => r.id),
    [101, 102, 103, 107, 109, 111],
  )
})

test(
  'adult ADMIN respects showMature preference for others mature dreams',
  async () => {
  state.auth = {
    user: { id: 1, Role: 'ADMIN', showMature: false },
    isAdmin: true,
  }

  const adminSafe = await fetchRelations()
  assert.equal(adminSafe.status, 200)
  assert.deepEqual(
    adminSafe.body.data?.map((r) => r.id),
    [101, 102, 103, 107, 109, 111],
  )

  state.auth = {
    user: { id: 1, Role: 'ADMIN', showMature: true },
    isAdmin: true,
  }

  const adminAll = await fetchRelations()
  assert.equal(adminAll.status, 200)
  assert.equal(state.lastWhere, undefined)
  assert.deepEqual(
    adminAll.body.data?.map((r) => r.id),
    relationsList.map((r) => r.id),
  )
})
