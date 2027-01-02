import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  claimLoraTraining,
  completeLoraDownload,
  completeLoraTraining,
  failLoraTraining,
  LORA_DOWNLOAD_MAX_ATTEMPTS,
  LORA_TRAINING_ABANDONED_REASON,
  LORA_TRAINING_MAX_ATTEMPTS,
  recordLoraTrainingProgress,
  type LoraDownloadCompleteDb,
  type LoraTrainingClaimDb,
  type LoraTrainingCompleteDb,
  type LoraTrainingMutationDb,
} from '../server/utils/loraQueue'

type TrainingRow = {
  id: number
  status: string
  trigger: string
  version: number
  priority: number
  attempts: number
  claimedAt: Date | null
  claimedBy: string | null
  startedAt: Date | null
  finishedAt: Date | null
  updatedAt: Date | null
  outputFile: string | null
  resourceId: number | null
  error: string | null
  progress: string | null
  logTail: string | null
}

type ResourceRow = {
  id: number
  resourceType: string
  customLabel: string | null
  defaultTrigger: string | null
  triggerWords: string | null
  description: string | null
  loraCategory: string | null
  loraCategorySource: string | null
  loraTarget: string | null
  isMature: boolean
  isPublic: boolean
  isActive: boolean
}

type DownloadRow = {
  id: number
  status: 'PENDING' | 'CLAIMED' | 'DONE' | 'FAILED'
  resourceType: string
  attempts: number
  claimedAt: Date | null
  claimedBy: string | null
  resourceId: number | null
  error: string | null
}

function makeTraining(overrides: Partial<TrainingRow> = {}): TrainingRow {
  const now = new Date('2027-01-02T09:00:00.000Z')
  return {
    id: 1,
    status: 'PENDING',
    trigger: 'fernbot',
    version: 1,
    priority: 0,
    attempts: 0,
    claimedAt: null,
    claimedBy: null,
    startedAt: null,
    finishedAt: null,
    updatedAt: now,
    outputFile: null,
    resourceId: null,
    error: null,
    progress: null,
    logTail: null,
    ...overrides,
  }
}

function makeResource(overrides: Partial<ResourceRow> = {}): ResourceRow {
  return {
    id: 42,
    resourceType: 'LORA',
    customLabel: null,
    defaultTrigger: null,
    triggerWords: null,
    description: null,
    loraCategory: null,
    loraCategorySource: null,
    loraTarget: null,
    isMature: false,
    isPublic: true,
    isActive: false,
    ...overrides,
  }
}

function makeDownload(overrides: Partial<DownloadRow> = {}): DownloadRow {
  return {
    id: 10,
    status: 'CLAIMED',
    resourceType: 'LORA',
    attempts: 1,
    claimedAt: new Date('2027-01-02T09:00:00.000Z'),
    claimedBy: 'lora-import',
    resourceId: null,
    error: null,
    ...overrides,
  }
}

function matchesDateFilter(value: Date | null, filter: unknown): boolean {
  if (filter instanceof Date) {
    return value instanceof Date && value.getTime() === filter.getTime()
  }
  if (filter === null) return value === null
  if (filter && typeof filter === 'object' && 'lt' in filter) {
    const lt = (filter as { lt: Date }).lt
    return value instanceof Date && value.getTime() < lt.getTime()
  }
  return true
}

function matchesNumberFilter(value: number, filter: unknown): boolean {
  if (typeof filter === 'number') return value === filter
  if (filter && typeof filter === 'object') {
    if ('lt' in filter && !(value < (filter as { lt: number }).lt)) {
      return false
    }
    if ('gte' in filter && !(value >= (filter as { gte: number }).gte)) {
      return false
    }
  }
  return true
}

function matchesTrainingWhere(
  row: TrainingRow,
  where: Record<string, unknown>,
): boolean {
  for (const [key, expected] of Object.entries(where)) {
    if (expected === undefined) continue
    if (key === 'updatedAt' || key === 'claimedAt') {
      if (!matchesDateFilter(row[key], expected)) return false
      continue
    }
    if (key === 'attempts' || key === 'id') {
      if (!matchesNumberFilter(row[key], expected)) return false
      continue
    }
    if ((row as Record<string, unknown>)[key] !== expected) return false
  }
  return true
}

function applyTrainingData(row: TrainingRow, data: Record<string, unknown>) {
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue
    if (
      key === 'attempts' &&
      value &&
      typeof value === 'object' &&
      'increment' in value
    ) {
      row.attempts += (value as { increment: number }).increment
      continue
    }
    ;(row as Record<string, unknown>)[key] = value
  }
}

function createTrainingDb(
  initialRows: TrainingRow[],
  initialResources: ResourceRow[] = [],
  options: {
    failFirstTransactionWith?: unknown
    beforeCompleteUpdateMany?: (rows: TrainingRow[]) => void
    onResourceUpdate?: () => void
  } = {},
) {
  const rows = initialRows.map((row) => ({ ...row }))
  const resources = initialResources.map((resource) => ({ ...resource }))
  const isolationLevels: Array<string | undefined> = []
  let txCount = 0

  const loraTraining = {
    async findMany(args: {
      where: Record<string, unknown>
      orderBy?: { id?: 'asc' | 'desc' }
    }) {
      const matched = rows.filter((row) =>
        matchesTrainingWhere(row, args.where),
      )
      if (args.orderBy?.id === 'asc') {
        matched.sort((a, b) => a.id - b.id)
      }
      return matched.map((row) => ({ ...row }))
    },
    async findFirst(args: {
      where: Record<string, unknown>
      orderBy?:
        | { id?: 'asc' | 'desc' }
        | Array<{ priority?: 'desc' | 'asc'; id?: 'asc' | 'desc' }>
    }) {
      const matched = rows.filter((row) =>
        matchesTrainingWhere(row, args.where),
      )
      if (Array.isArray(args.orderBy)) {
        matched.sort((a, b) => b.priority - a.priority || a.id - b.id)
      } else if (args.orderBy?.id === 'asc') {
        matched.sort((a, b) => a.id - b.id)
      }
      return matched[0] ? { ...matched[0] } : null
    },
    async findUnique(args: { where: { id: number } }) {
      const found = rows.find((row) => row.id === args.where.id)
      return found ? { ...found } : null
    },
    async findUniqueOrThrow(args: { where: { id: number } }) {
      const found = rows.find((row) => row.id === args.where.id)
      if (!found) throw new Error(`Training ${args.where.id} not found`)
      return { ...found }
    },
    async updateMany(args: {
      where: Record<string, unknown>
      data: Record<string, unknown>
    }) {
      if (args.data.status === 'DONE' && options.beforeCompleteUpdateMany) {
        options.beforeCompleteUpdateMany(rows)
      }
      let count = 0
      for (const row of rows) {
        if (matchesTrainingWhere(row, args.where)) {
          applyTrainingData(row, args.data)
          count += 1
        }
      }
      return { count }
    },
  }

  const resource = {
    async findUnique(args: { where: { id: number } }) {
      const found = resources.find((entry) => entry.id === args.where.id)
      return found ? { ...found } : null
    },
    async update(args: {
      where: { id: number }
      data: Record<string, unknown>
    }) {
      options.onResourceUpdate?.()
      const found = resources.find((entry) => entry.id === args.where.id)
      if (!found) throw new Error(`Resource ${args.where.id} not found`)
      Object.assign(found, args.data)
      return { ...found }
    },
  }

  const db = {
    loraTraining,
    resource,
    async $transaction<T>(
      fn: (tx: {
        loraTraining: typeof loraTraining
        resource: typeof resource
      }) => Promise<T>,
      txOptions?: { isolationLevel?: string; timeout?: number },
    ): Promise<T> {
      isolationLevels.push(txOptions?.isolationLevel)
      txCount += 1
      if (txCount === 1 && options.failFirstTransactionWith) {
        throw options.failFirstTransactionWith
      }
      const rowSnapshot = rows.map((row) => ({ ...row }))
      const resourceSnapshot = resources.map((entry) => ({ ...entry }))
      try {
        return await fn({ loraTraining, resource })
      } catch (error) {
        rows.splice(0, rows.length, ...rowSnapshot)
        resources.splice(0, resources.length, ...resourceSnapshot)
        throw error
      }
    },
  }

  return { db, rows, resources, isolationLevels }
}

function createDownloadDb(
  initialRows: DownloadRow[],
  options: { beforeUpdateMany?: (rows: DownloadRow[]) => void } = {},
) {
  const rows = initialRows.map((row) => ({ ...row }))
  const downloadRequest = {
    async findUnique(args: { where: { id: number } }) {
      const found = rows.find((row) => row.id === args.where.id)
      return found ? { ...found } : null
    },
    async findUniqueOrThrow(args: { where: { id: number } }) {
      const found = rows.find((row) => row.id === args.where.id)
      if (!found) throw new Error(`Download ${args.where.id} not found`)
      return { ...found }
    },
    async updateMany(args: {
      where: Record<string, unknown>
      data: Record<string, unknown>
    }) {
      options.beforeUpdateMany?.(rows)
      let count = 0
      for (const row of rows) {
        const matches = Object.entries(args.where).every(([key, expected]) => {
          if (expected === undefined) return true
          if (key === 'claimedAt') {
            return matchesDateFilter(row.claimedAt, expected)
          }
          return (row as Record<string, unknown>)[key] === expected
        })
        if (matches) {
          Object.assign(row, args.data)
          count += 1
        }
      }
      return { count }
    },
  }

  return { db: { downloadRequest }, rows }
}

test('same-agent re-poll releases abandoned TRAINING row before claiming next work', async () => {
  const claimedAt = new Date('2027-01-02T08:50:00.000Z')
  const now = new Date('2027-01-02T09:00:00.000Z')
  const { db, rows, isolationLevels } = createTrainingDb([
    makeTraining({
      id: 1,
      status: 'TRAINING',
      priority: 1,
      attempts: 1,
      claimedAt,
      claimedBy: 'render-box-1',
      updatedAt: claimedAt,
    }),
    makeTraining({
      id: 2,
      status: 'PENDING',
      priority: 10,
      attempts: 0,
      updatedAt: claimedAt,
    }),
  ])

  const result = await claimLoraTraining(
    db as unknown as LoraTrainingClaimDb,
    'render-box-1',
    () => now,
  )

  assert.equal(isolationLevels[0], 'Serializable')
  assert.equal(result.status, 'claimed')
  if (result.status !== 'claimed') return
  assert.deepEqual(result.releasedIds, [1])
  assert.equal(result.training.id, 2)
  assert.equal(result.training.status, 'TRAINING')
  assert.equal(result.training.attempts, 1)

  const released = rows.find((row) => row.id === 1)!
  assert.equal(released.status, 'PENDING')
  assert.equal(released.claimedAt, null)
  assert.equal(released.claimedBy, null)
  assert.equal(released.attempts, 1)
  assert.ok(released.error?.includes(LORA_TRAINING_ABANDONED_REASON))

  assert.equal(rows.filter((row) => row.status === 'TRAINING').length, 1)
})

test('same-agent re-poll marks abandoned TRAINING row FAILED once attempts are exhausted', async () => {
  const claimedAt = new Date('2027-01-02T08:55:00.000Z')
  const now = new Date('2027-01-02T09:00:00.000Z')
  const { db, rows } = createTrainingDb([
    makeTraining({
      id: 1,
      status: 'TRAINING',
      priority: 10,
      attempts: LORA_TRAINING_MAX_ATTEMPTS,
      claimedAt,
      claimedBy: 'render-box-1',
      updatedAt: claimedAt,
    }),
    makeTraining({
      id: 2,
      status: 'PENDING',
      priority: 1,
      attempts: 0,
      updatedAt: claimedAt,
    }),
  ])

  const result = await claimLoraTraining(
    db as unknown as LoraTrainingClaimDb,
    'render-box-1',
    () => now,
  )

  assert.equal(result.status, 'claimed')
  if (result.status !== 'claimed') return
  assert.equal(result.training.id, 2)

  const failed = rows.find((row) => row.id === 1)!
  assert.equal(failed.status, 'FAILED')
  assert.equal(failed.claimedAt, null)
  assert.equal(failed.claimedBy, null)
  assert.deepEqual(failed.finishedAt, now)
})

test('claim retries on Serializable write conflict (P2034) and respects single-GPU slot', async () => {
  const now = new Date('2027-01-02T09:00:00.000Z')
  const { db, rows } = createTrainingDb(
    [
      makeTraining({ id: 1, status: 'PENDING', priority: 5 }),
      makeTraining({ id: 2, status: 'PENDING', priority: 1 }),
    ],
    [],
    { failFirstTransactionWith: { code: 'P2034' } },
  )

  const first = await claimLoraTraining(
    db as unknown as LoraTrainingClaimDb,
    'render-box-1',
    () => now,
  )
  assert.equal(first.status, 'claimed')
  if (first.status !== 'claimed') return
  assert.equal(first.training.id, 1)

  const second = await claimLoraTraining(
    db as unknown as LoraTrainingClaimDb,
    'render-box-2',
    () => now,
  )
  assert.equal(second.status, 'busy')
  if (second.status !== 'busy') return
  assert.equal(second.running.id, 1)
  assert.equal(second.running.claimedBy, 'render-box-1')
  assert.equal(rows.filter((row) => row.status === 'TRAINING').length, 1)
})

test('completeLoraTraining atomically updates LoraTraining and Resource, and rolls back on CAS miss', async () => {
  const claimedAt = new Date('2027-01-02T08:40:00.000Z')
  const now = new Date('2027-01-02T09:00:00.000Z')
  const resourceUpdate = {
    customLabel: 'Fernbot v1',
    defaultTrigger: 'fernbot',
    triggerWords: 'fernbot, robot',
    description: 'Site LoRA',
    loraCategory: 'CHARACTER' as const,
    loraCategorySource: 'HUMAN' as const,
    loraTarget: 'BOTH' as const,
    isMature: false,
    isPublic: false as const,
    isActive: true as const,
  }

  const staleFixture = createTrainingDb(
    [
      makeTraining({
        id: 1,
        status: 'TRAINING',
        attempts: 1,
        claimedAt,
        claimedBy: 'render-box-1',
      }),
    ],
    [makeResource({ id: 42 })],
    {
      beforeCompleteUpdateMany(currentRows) {
        currentRows[0]!.status = 'CANCELLED'
        currentRows[0]!.claimedAt = null
        currentRows[0]!.claimedBy = null
      },
    },
  )

  await assert.rejects(
    () =>
      completeLoraTraining(
        staleFixture.db as unknown as LoraTrainingCompleteDb,
        {
          id: 1,
          expectedClaim: {
            status: 'TRAINING',
            claimedAt,
            claimedBy: 'render-box-1',
            attempts: 1,
            outputFile: null,
          },
          resourceId: 42,
          resourceUpdate,
          outputFile: 'fernbot_v1.safetensors',
        },
        () => now,
      ),
    (error: unknown) => (error as { statusCode?: number }).statusCode === 409,
  )

  assert.equal(staleFixture.rows[0]!.status, 'CANCELLED')
  assert.equal(staleFixture.resources[0]!.customLabel, null)
  assert.equal(staleFixture.resources[0]!.isActive, false)

  const rollbackFixture = createTrainingDb(
    [
      makeTraining({
        id: 1,
        status: 'TRAINING',
        attempts: 1,
        claimedAt,
        claimedBy: 'render-box-1',
      }),
    ],
    [makeResource({ id: 42 })],
    {
      onResourceUpdate() {
        throw new Error('Simulated Resource update error')
      },
    },
  )

  await assert.rejects(
    () =>
      completeLoraTraining(
        rollbackFixture.db as unknown as LoraTrainingCompleteDb,
        {
          id: 1,
          expectedClaim: {
            status: 'TRAINING',
            claimedAt,
            claimedBy: 'render-box-1',
            attempts: 1,
            outputFile: null,
          },
          resourceId: 42,
          resourceUpdate,
        },
        () => now,
      ),
    /Simulated Resource update error/,
  )
  assert.equal(rollbackFixture.rows[0]!.status, 'TRAINING')

  const okFixture = createTrainingDb(
    [
      makeTraining({
        id: 1,
        status: 'TRAINING',
        attempts: 1,
        claimedAt,
        claimedBy: 'render-box-1',
      }),
    ],
    [makeResource({ id: 42 })],
  )
  const completed = await completeLoraTraining(
    okFixture.db as unknown as LoraTrainingCompleteDb,
    {
      id: 1,
      expectedClaim: {
        status: 'TRAINING',
        claimedAt,
        claimedBy: 'render-box-1',
        attempts: 1,
        outputFile: null,
      },
      resourceId: 42,
      resourceUpdate,
      outputFile: 'fernbot_v1.safetensors',
    },
    () => now,
  )
  assert.equal(completed.status, 'DONE')
  assert.equal(completed.resourceId, 42)
  assert.equal(okFixture.resources[0]!.customLabel, 'Fernbot v1')
  assert.equal(okFixture.resources[0]!.isActive, true)
})

test('failLoraTraining enforces CAS on active TRAINING claim and rejects non-active claims with 409', async () => {
  const claimedAt = new Date('2027-01-02T08:40:00.000Z')
  const now = new Date('2027-01-02T09:00:00.000Z')

  const doneFixture = createTrainingDb([
    makeTraining({ id: 1, status: 'DONE', attempts: 1 }),
  ])
  await assert.rejects(
    () =>
      failLoraTraining(
        doneFixture.db as unknown as LoraTrainingMutationDb,
        {
          id: 1,
          expectedClaim: {
            status: 'DONE',
            claimedAt: null,
            claimedBy: null,
            attempts: 1,
          },
          errorMessage: 'late error',
          retryable: true,
        },
        () => now,
      ),
    (error: unknown) => (error as { statusCode?: number }).statusCode === 409,
  )

  const reclaimedFixture = createTrainingDb([
    makeTraining({
      id: 1,
      status: 'TRAINING',
      attempts: 2,
      claimedAt: new Date('2027-01-02T08:59:00.000Z'),
      claimedBy: 'render-box-2',
    }),
  ])
  await assert.rejects(
    () =>
      failLoraTraining(
        reclaimedFixture.db as unknown as LoraTrainingMutationDb,
        {
          id: 1,
          expectedClaim: {
            status: 'TRAINING',
            claimedAt,
            claimedBy: 'render-box-1',
            attempts: 1,
          },
          errorMessage: 'stale worker error',
          retryable: false,
        },
        () => now,
      ),
    (error: unknown) => (error as { statusCode?: number }).statusCode === 409,
  )
  assert.equal(reclaimedFixture.rows[0]!.status, 'TRAINING')
  assert.equal(reclaimedFixture.rows[0]!.claimedBy, 'render-box-2')

  const retryFixture = createTrainingDb([
    makeTraining({
      id: 1,
      status: 'TRAINING',
      attempts: 1,
      claimedAt,
      claimedBy: 'render-box-1',
    }),
  ])
  const retried = await failLoraTraining(
    retryFixture.db as unknown as LoraTrainingMutationDb,
    {
      id: 1,
      expectedClaim: {
        status: 'TRAINING',
        claimedAt,
        claimedBy: 'render-box-1',
        attempts: 1,
      },
      errorMessage: 'GPU busy',
      retryable: true,
    },
    () => now,
  )
  assert.equal(retried.status, 'PENDING')
  assert.equal(retried.retry, true)
  assert.equal(retryFixture.rows[0]!.status, 'PENDING')
  assert.equal(retryFixture.rows[0]!.claimedBy, null)
})

test('recordLoraTrainingProgress refuses to overwrite a reclaimed or cancelled training', async () => {
  const claimedAt = new Date('2027-01-02T08:40:00.000Z')
  const fixture = createTrainingDb([
    makeTraining({
      id: 1,
      status: 'CANCELLED',
      attempts: 1,
      claimedAt: null,
      claimedBy: null,
      progress: '{"phase":"cancelled"}',
    }),
  ])

  const result = await recordLoraTrainingProgress(
    fixture.db as unknown as LoraTrainingMutationDb,
    {
      id: 1,
      expectedClaim: {
        status: 'TRAINING',
        claimedAt,
        claimedBy: 'render-box-1',
        attempts: 1,
      },
      progress: '{"phase":"training","step":5}',
      logTail: 'late log',
    },
  )

  assert.deepEqual(result, { cancelled: true, status: 'CANCELLED' })
  assert.equal(fixture.rows[0]!.progress, '{"phase":"cancelled"}')
  assert.equal(fixture.rows[0]!.logTail, null)
})

test('completeLoraDownload enforces CAS and retries retryable failures until MAX_ATTEMPTS', async () => {
  const doneFixture = createDownloadDb([
    makeDownload({ id: 10, status: 'DONE', attempts: 1, resourceId: 7 }),
  ])
  await assert.rejects(
    () =>
      completeLoraDownload(
        doneFixture.db as unknown as LoraDownloadCompleteDb,
        {
          id: 10,
          ok: false,
          resourceId: null,
          errorText: 'duplicate failure',
        },
      ),
    (error: unknown) => (error as { statusCode?: number }).statusCode === 409,
  )
  assert.equal(doneFixture.rows[0]!.status, 'DONE')
  assert.equal(doneFixture.rows[0]!.resourceId, 7)

  const racedFixture = createDownloadDb(
    [makeDownload({ id: 11, status: 'CLAIMED', attempts: 1 })],
    {
      beforeUpdateMany(currentRows) {
        currentRows[0]!.attempts = 2
        currentRows[0]!.claimedAt = new Date('2027-01-02T09:25:00.000Z')
        currentRows[0]!.claimedBy = 'lora-import-2'
      },
    },
  )
  await assert.rejects(
    () =>
      completeLoraDownload(
        racedFixture.db as unknown as LoraDownloadCompleteDb,
        {
          id: 11,
          ok: true,
          resourceId: 99,
          errorText: null,
        },
      ),
    (error: unknown) => (error as { statusCode?: number }).statusCode === 409,
  )
  assert.equal(racedFixture.rows[0]!.status, 'CLAIMED')
  assert.equal(racedFixture.rows[0]!.claimedBy, 'lora-import-2')

  const retryableFixture = createDownloadDb([
    makeDownload({ id: 12, status: 'CLAIMED', attempts: 1 }),
  ])
  const retryResult = await completeLoraDownload(
    retryableFixture.db as unknown as LoraDownloadCompleteDb,
    {
      id: 12,
      ok: false,
      resourceId: null,
      errorText: 'transient 502',
    },
  )
  assert.equal(retryResult.requeued, true)
  assert.equal(retryResult.request.status, 'PENDING')
  assert.equal(retryResult.request.error, 'transient 502')
  assert.equal(retryResult.request.claimedAt, null)
  assert.equal(retryResult.request.claimedBy, null)

  const exhaustedFixture = createDownloadDb([
    makeDownload({
      id: 13,
      status: 'CLAIMED',
      attempts: LORA_DOWNLOAD_MAX_ATTEMPTS,
    }),
  ])
  const exhaustedResult = await completeLoraDownload(
    exhaustedFixture.db as unknown as LoraDownloadCompleteDb,
    {
      id: 13,
      ok: false,
      resourceId: null,
      errorText: 'still failing',
    },
  )
  assert.equal(exhaustedResult.requeued, false)
  assert.equal(exhaustedResult.request.status, 'FAILED')

  const finalFlagFixture = createDownloadDb([
    makeDownload({ id: 14, status: 'CLAIMED', attempts: 1 }),
  ])
  const finalResult = await completeLoraDownload(
    finalFlagFixture.db as unknown as LoraDownloadCompleteDb,
    {
      id: 14,
      ok: false,
      resourceId: null,
      errorText: '404 model removed',
      final: true,
    },
  )
  assert.equal(finalResult.requeued, false)
  assert.equal(finalResult.request.status, 'FAILED')
})
