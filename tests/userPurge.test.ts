import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { BrevoContactTarget } from '../server/utils/brevoContacts'

process.env.DATABASE_URL ??= 'mysql://user:pass@127.0.0.1:3306/kindrobots'

const { deleteUserWithOwnedData } = await import('../server/utils/userPurge')
const { deleteBrevoContact } = await import('../server/utils/brevoContacts')

type WhereClause = Record<string, unknown>

function matchesCondition(value: unknown, condition: unknown): boolean {
  if (
    condition !== null &&
    typeof condition === 'object' &&
    'in' in condition &&
    Array.isArray((condition as { in: unknown[] }).in)
  ) {
    return (condition as { in: unknown[] }).in.includes(value)
  }
  return value === condition
}

function matchesWhere(row: object, where?: WhereClause): boolean {
  if (!where) return true
  const record = row as Record<string, unknown>
  for (const [key, condition] of Object.entries(where)) {
    if (key === 'OR' && Array.isArray(condition)) {
      if (
        !condition.some((branch) =>
          matchesWhere(record, branch as Record<string, unknown>),
        )
      ) {
        return false
      }
      continue
    }
    if (!matchesCondition(record[key], condition)) return false
  }
  return true
}

function createRestrictEnforcingDb() {
  const state = {
    users: [
      {
        id: 42,
        email: 'alice+test@example.com',
        brevoContactId: '98765',
      },
      {
        id: 99,
        email: 'bob@example.com',
        brevoContactId: '54321',
      },
    ],
    dailyDreamPresetBatchLines: [
      { id: 301, userId: 42 },
      { id: 302, userId: 99 },
    ],
    dailyDreamPresets: [
      { id: 401, userId: 42 },
      { id: 402, userId: 99 },
    ],
    dailyDreamRequests: [
      { id: 101, userId: 42, presetBatchLineId: 301 as number | null },
      { id: 102, userId: 99, presetBatchLineId: 302 as number | null },
    ],
    dailyDreamClaims: [
      { id: 501, requestId: 101 },
      { id: 502, requestId: 102 },
    ],
    dailyDreamOutputs: [
      { id: 601, requestId: 101 },
      { id: 602, requestId: 102 },
    ],
    dailyDreamPitches: [
      { id: 701, requestId: 101, outputId: 601 },
      { id: 702, requestId: 102, outputId: 602 },
    ],
    dailyDreamPitchReactions: [
      { pitchId: 701, userId: 99 },
      { pitchId: 702, userId: 42 },
      { pitchId: 702, userId: 99 },
    ],
    dailyDreamFeedback: [
      { requestId: 101, userId: 99 },
      { requestId: 102, userId: 42 },
      { requestId: 102, userId: 99 },
    ],
    dailyDreamComments: [
      { id: 801, requestId: 101, userId: 99 },
      { id: 802, requestId: 102, userId: 42 },
      { id: 803, requestId: 102, userId: 99 },
    ],
    dailyDreamArtSets: [
      { id: 901, userId: 42 },
      { id: 902, userId: 99 },
    ],
    dailyDreamRecipeRuns: [
      { id: 1001, userId: 42 },
      { id: 1002, userId: 99 },
    ],
    serendipityCommands: [
      { id: 1101, userId: 42 },
      { id: 1102, userId: 99 },
    ],
    characterVoiceSettings: [
      { userId: 42, subjectKey: 'char-1' },
      { userId: 99, subjectKey: 'char-1' },
    ],
    chats: [
      {
        id: 1,
        userId: 42,
        recipientId: 99 as number | null,
        sender: 'alice',
        recipient: 'bob',
        content: 'outbound dm',
      },
      {
        id: 2,
        userId: 99,
        recipientId: 42 as number | null,
        sender: 'bob',
        recipient: 'alice',
        content: 'inbound dm to alice',
      },
      {
        id: 3,
        userId: 99,
        recipientId: null as number | null,
        sender: 'bob',
        recipient: null,
        content: 'unrelated chat',
      },
    ],
    logs: [
      { id: 1, userId: 42 as number | null, username: 'alice', message: 'hi' },
      { id: 2, userId: 99 as number | null, username: 'bob', message: 'ok' },
      {
        id: 3,
        userId: null as number | null,
        username: 'system',
        message: 'metric',
      },
    ],
  }

  let committed = false

  function deleteRows<T extends object>(
    rows: T[],
    where?: WhereClause,
    checkRestrict?: (victim: T) => void,
  ): { count: number } {
    const victims = rows.filter((row) => matchesWhere(row, where))
    for (const victim of victims) {
      checkRestrict?.(victim)
    }
    const kept = rows.filter((row) => !matchesWhere(row, where))
    const removed = rows.length - kept.length
    rows.splice(0, rows.length, ...kept)
    return { count: removed }
  }

  const noopTable = {
    findMany: async () => [],
    deleteMany: async () => ({ count: 0 }),
    updateMany: async () => ({ count: 0 }),
  }

  const tx = {
    $queryRaw: async () => [],
    asyncGameMatch: noopTable,
    userRelation: noopTable,
    notification: noopTable,
    referral: noopTable,
    reaction: noopTable,
    chatRoomMessage: noopTable,
    collectibleWallet: noopTable,
    collectibleOwnership: noopTable,
    collectiblePull: noopTable,
    abodeLike: noopTable,
    abodeVote: noopTable,
    abodeShare: noopTable,
    challenge: noopTable,
    challengeSubmission: noopTable,
    forumRoom: noopTable,
    forumBot: noopTable,
    forumBotSchedule: noopTable,
    forumBotRun: noopTable,
    forumBotFilmLook: noopTable,
    forumBotCraft: noopTable,
    forumArtIdeaVote: noopTable,
    forumArtIdea: noopTable,
    forumBotAuthor: noopTable,
    fifteenSecondsSettings: noopTable,
    fifteenSecondsFilm: noopTable,
    bot: noopTable,
    reward: noopTable,
    artCollection: noopTable,
    project: noopTable,
    facet: noopTable,
    dream: noopTable,
    character: noopTable,
    scenario: noopTable,
    artImage: noopTable,
    prompt: noopTable,
    server: noopTable,
    manaTransaction: noopTable,
    karmaTransaction: noopTable,
    achievementRecord: noopTable,

    dailyDreamRequest: {
      findMany: async ({ where }: { where?: WhereClause }) =>
        state.dailyDreamRequests
          .filter((row) => matchesWhere(row, where))
          .map((row) => ({ id: row.id })),
      updateMany: async ({
        where,
        data,
      }: {
        where?: WhereClause
        data: { presetBatchLineId: number | null }
      }) => {
        let count = 0
        for (const row of state.dailyDreamRequests) {
          if (matchesWhere(row, where)) {
            row.presetBatchLineId = data.presetBatchLineId
            count += 1
          }
        }
        return { count }
      },
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.dailyDreamRequests, where, (victim) => {
          if (state.dailyDreamClaims.some((r) => r.requestId === victim.id)) {
            throw new Error('FK Restrict: DailyDreamClaim.requestId')
          }
          if (state.dailyDreamOutputs.some((r) => r.requestId === victim.id)) {
            throw new Error('FK Restrict: DailyDreamOutput.requestId')
          }
          if (state.dailyDreamPitches.some((r) => r.requestId === victim.id)) {
            throw new Error('FK Restrict: DailyDreamPitch.requestId')
          }
          if (state.dailyDreamFeedback.some((r) => r.requestId === victim.id)) {
            throw new Error('FK Restrict: DailyDreamFeedback.requestId')
          }
          if (state.dailyDreamComments.some((r) => r.requestId === victim.id)) {
            throw new Error('FK Restrict: DailyDreamComment.requestId')
          }
        }),
    },
    dailyDreamPitch: {
      findMany: async ({ where }: { where?: WhereClause }) =>
        state.dailyDreamPitches
          .filter((row) => matchesWhere(row, where))
          .map((row) => ({ id: row.id })),
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.dailyDreamPitches, where, (victim) => {
          if (
            state.dailyDreamPitchReactions.some((r) => r.pitchId === victim.id)
          ) {
            throw new Error('FK Restrict: DailyDreamPitchReaction.pitchId')
          }
        }),
    },
    dailyDreamOutput: {
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.dailyDreamOutputs, where, (victim) => {
          if (state.dailyDreamPitches.some((r) => r.outputId === victim.id)) {
            throw new Error('FK Restrict: DailyDreamPitch.outputId')
          }
        }),
    },
    dailyDreamClaim: {
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.dailyDreamClaims, where),
    },
    dailyDreamPitchReaction: {
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.dailyDreamPitchReactions, where),
    },
    dailyDreamFeedback: {
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.dailyDreamFeedback, where),
    },
    dailyDreamComment: {
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.dailyDreamComments, where),
    },
    dailyDreamPresetBatchLine: {
      findMany: async ({ where }: { where?: WhereClause }) =>
        state.dailyDreamPresetBatchLines
          .filter((row) => matchesWhere(row, where))
          .map((row) => ({ id: row.id })),
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.dailyDreamPresetBatchLines, where, (victim) => {
          if (
            state.dailyDreamRequests.some(
              (r) => r.presetBatchLineId === victim.id,
            )
          ) {
            throw new Error('FK Restrict: DailyDreamRequest.presetBatchLineId')
          }
        }),
    },
    dailyDreamPreset: {
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.dailyDreamPresets, where),
    },
    dailyDreamArtSet: {
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.dailyDreamArtSets, where),
    },
    dailyDreamRecipeRun: {
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.dailyDreamRecipeRuns, where),
    },
    serendipityCommand: {
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.serendipityCommands, where),
    },
    characterVoiceSetting: {
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.characterVoiceSettings, where),
    },
    chat: {
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.chats, where),
    },
    log: {
      deleteMany: async ({ where }: { where?: WhereClause }) =>
        deleteRows(state.logs, where),
    },
    user: {
      findUnique: async ({ where }: { where: { id: number } }) => {
        const user = state.users.find((row) => row.id === where.id)
        return user
          ? { email: user.email, brevoContactId: user.brevoContactId }
          : null
      },
      delete: async ({ where }: { where: { id: number } }) => {
        const userId = where.id
        const restrictChecks: Array<[string, { userId: number }[]]> = [
          ['DailyDreamRequest', state.dailyDreamRequests],
          ['DailyDreamPresetBatchLine', state.dailyDreamPresetBatchLines],
          ['DailyDreamPreset', state.dailyDreamPresets],
          ['DailyDreamArtSet', state.dailyDreamArtSets],
          ['DailyDreamFeedback', state.dailyDreamFeedback],
          ['DailyDreamPitchReaction', state.dailyDreamPitchReactions],
          ['DailyDreamComment', state.dailyDreamComments],
          ['DailyDreamRecipeRun', state.dailyDreamRecipeRuns],
          ['SerendipityCommand', state.serendipityCommands],
          ['CharacterVoiceSetting', state.characterVoiceSettings],
        ]
        for (const [model, rows] of restrictChecks) {
          if (rows.some((row) => row.userId === userId)) {
            throw new Error(`FK Restrict: ${model}.userId`)
          }
        }
        const index = state.users.findIndex((row) => row.id === userId)
        if (index === -1) throw new Error('User not found')
        return state.users.splice(index, 1)[0]
      },
    },
  }

  const db = {
    $transaction: async <T>(run: (client: typeof tx) => Promise<T>) => {
      const result = await run(tx)
      committed = true
      return result
    },
  }

  return { state, db, isCommitted: () => committed }
}

test('deleteUserWithOwnedData clears Restrict-linked tables, inbound chats, logs, and triggers Brevo cleanup after commit', async () => {
  const fixture = createRestrictEnforcingDb()
  const brevoCalls: Array<{
    target: BrevoContactTarget
    committedAtCall: boolean
  }> = []

  const counts = await deleteUserWithOwnedData(42, {
    db: fixture.db as never,
    deleteBrevoContact: async (target) => {
      brevoCalls.push({ target, committedAtCall: fixture.isCommitted() })
      return { deleted: true }
    },
    removeAccountChatFiles: async () => {},
  })

  assert.equal(counts.dailyDreamRequests, 1)
  assert.equal(counts.dailyDreamClaims, 1)
  assert.equal(counts.dailyDreamOutputs, 1)
  assert.equal(counts.dailyDreamPitches, 1)
  assert.equal(counts.dailyDreamPitchReactions, 2)
  assert.equal(counts.dailyDreamFeedback, 2)
  assert.equal(counts.dailyDreamComments, 2)
  assert.equal(counts.dailyDreamPresetBatchLines, 1)
  assert.equal(counts.dailyDreamPresets, 1)
  assert.equal(counts.dailyDreamArtSets, 1)
  assert.equal(counts.dailyDreamRecipeRuns, 1)
  assert.equal(counts.serendipityCommands, 1)
  assert.equal(counts.characterVoiceSettings, 1)
  assert.equal(counts.chats, 2)
  assert.equal(counts.logs, 1)

  assert.deepEqual(
    fixture.state.users.map((u) => u.id),
    [99],
  )
  assert.deepEqual(
    fixture.state.chats.map((c) => c.id),
    [3],
  )
  assert.deepEqual(
    fixture.state.logs.map((l) => l.id),
    [2, 3],
  )
  assert.deepEqual(
    fixture.state.dailyDreamRequests.map((r) => r.id),
    [102],
  )
  assert.deepEqual(fixture.state.dailyDreamPitchReactions, [
    { pitchId: 702, userId: 99 },
  ])
  assert.deepEqual(fixture.state.dailyDreamFeedback, [
    { requestId: 102, userId: 99 },
  ])
  assert.deepEqual(
    fixture.state.dailyDreamComments.map((c) => c.id),
    [803],
  )

  assert.deepEqual(brevoCalls, [
    {
      target: { email: 'alice+test@example.com', brevoContactId: '98765' },
      committedAtCall: true,
    },
  ])
})

test('deleteUserWithOwnedData completes DB deletion when Brevo cleanup throws and skips Brevo when transaction fails', async () => {
  const fixture = createRestrictEnforcingDb()
  const counts = await deleteUserWithOwnedData(42, {
    db: fixture.db as never,
    deleteBrevoContact: async () => {
      throw new Error('Brevo outage')
    },
    removeAccountChatFiles: async () => {},
  })

  assert.equal(counts.chats, 2)
  assert.equal(fixture.isCommitted(), true)
  assert.deepEqual(
    fixture.state.users.map((u) => u.id),
    [99],
  )

  let brevoCalledOnFailure = false
  await assert.rejects(() =>
    deleteUserWithOwnedData(777, {
      db: fixture.db as never,
      deleteBrevoContact: async () => {
        brevoCalledOnFailure = true
        return { deleted: true }
      },
      removeAccountChatFiles: async () => {},
    }),
  )
  assert.equal(brevoCalledOnFailure, false)
})

type RecordedFetchCall = {
  url: string
  method?: string
  headers?: HeadersInit
}

test('deleteBrevoContact removes by contact id, falls back to encoded email on 404, and never throws on outages', async () => {
  const calls: RecordedFetchCall[] = []

  const okById = await deleteBrevoContact(
    { brevoContactId: '42', email: 'alice+tag@example.com' },
    {
      apiKey: 'test-key',
      fetchFn: (async (input: string | URL | Request, init?: RequestInit) => {
        calls.push({
          url: String(input),
          method: init?.method,
          headers: init?.headers,
        })
        return new Response(null, { status: 204 })
      }) as typeof fetch,
    },
  )
  assert.deepEqual(okById, { deleted: true })
  assert.equal(calls.length, 1)
  assert.equal(calls[0]?.url, 'https://api.brevo.com/v3/contacts/42')
  assert.equal(calls[0]?.method, 'DELETE')
  assert.equal(
    (calls[0]?.headers as Record<string, string>)['api-key'],
    'test-key',
  )
  assert.equal(
    'content-type' in (calls[0]?.headers as Record<string, string>),
    false,
  )

  const fallbackUrls: string[] = []
  const okAfterFallback = await deleteBrevoContact(
    { brevoContactId: 'stale-id', email: 'alice+tag@example.com' },
    {
      apiKey: 'test-key',
      fetchFn: (async (input: string | URL | Request) => {
        const url = String(input)
        fallbackUrls.push(url)
        return new Response(null, {
          status: url.endsWith('/stale-id') ? 404 : 204,
        })
      }) as typeof fetch,
    },
  )
  assert.deepEqual(okAfterFallback, { deleted: true })
  assert.deepEqual(fallbackUrls, [
    'https://api.brevo.com/v3/contacts/stale-id',
    'https://api.brevo.com/v3/contacts/alice%2Btag%40example.com',
  ])

  const outageResult = await deleteBrevoContact(
    { email: 'alice@example.com' },
    {
      apiKey: 'test-key',
      fetchFn: (async () => {
        throw new Error('network down')
      }) as typeof fetch,
    },
  )
  assert.deepEqual(outageResult, { deleted: false })

  const warnings: unknown[][] = []
  const originalWarn = console.warn
  console.warn = (...args: unknown[]) => {
    warnings.push(args)
  }
  const serverErrorUrls: string[] = []
  try {
    const serverErrorResult = await deleteBrevoContact(
      { brevoContactId: '42', email: 'alice@example.com' },
      {
        apiKey: 'test-key',
        fetchFn: (async (input: string | URL | Request) => {
          serverErrorUrls.push(String(input))
          return new Response(null, { status: 503 })
        }) as typeof fetch,
      },
    )
    assert.deepEqual(serverErrorResult, { deleted: false })
  } finally {
    console.warn = originalWarn
  }
  assert.deepEqual(serverErrorUrls, ['https://api.brevo.com/v3/contacts/42'])
  assert.equal(warnings.length, 1)
  assert.match(String(warnings[0]?.[0] ?? ''), /503/)

  let skippedFetchCalled = false
  const noKeyResult = await deleteBrevoContact(
    { email: 'alice@example.com' },
    {
      apiKey: '',
      fetchFn: (async () => {
        skippedFetchCalled = true
        return new Response(null, { status: 204 })
      }) as typeof fetch,
    },
  )
  assert.deepEqual(noKeyResult, { deleted: false })
  assert.equal(skippedFetchCalled, false)

  const emptyResult = await deleteBrevoContact(
    { email: null, brevoContactId: null },
    { apiKey: 'test-key' },
  )
  assert.deepEqual(emptyResult, { deleted: false })
})
