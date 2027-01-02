import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  BOUNTY_MANA_FULFILLER,
  BOUNTY_MANA_POSTER,
  claimPromptBounty,
  fulfillPromptBounty,
  type PromptBountyClaimArgs,
  type PromptBountyFulfillArgs,
  type PromptBountyRecord,
} from '../server/utils/promptBounty'

type ManaEntry = {
  userId: number
  amount: number
  reason: string
  refId: string
  note: string
}

type KarmaEntry = {
  userId: number
  reason: string
  refId: string
}

type FakeTx = {
  id: number
  prompts: Map<number, PromptBountyRecord>
  manaLedger: ManaEntry[]
  karmaLedger: KarmaEntry[]
}

function createTransactionalHarness(initialPrompts: PromptBountyRecord[]) {
  let committedPrompts = new Map<number, PromptBountyRecord>(
    initialPrompts.map((p) => [p.id, { ...p }]),
  )
  let committedMana: ManaEntry[] = []
  let committedKarma: KarmaEntry[] = []
  let txCounter = 0
  let txTail: Promise<void> = Promise.resolve()

  const matchesClaimWhere = (
    row: PromptBountyRecord,
    where: PromptBountyClaimArgs['where'],
  ): boolean => {
    if (row.id !== where.id) return false
    if (row.isBounty !== where.isBounty) return false
    if (row.bountyStatus !== where.bountyStatus) return false
    return where.OR.some((branch) => {
      if (branch.userId === null) return row.userId === null
      return row.userId !== null && row.userId !== branch.userId.not
    })
  }

  const matchesFulfillWhere = (
    row: PromptBountyRecord,
    where: PromptBountyFulfillArgs['where'],
  ): boolean => {
    if (row.id !== where.id) return false
    if (row.isBounty !== where.isBounty) return false
    return where.bountyStatus.in.some((status) => status === row.bountyStatus)
  }

  return {
    getPrompt: (id: number) => {
      const row = committedPrompts.get(id)
      return row ? { ...row } : null
    },
    setPrompt: (prompt: PromptBountyRecord) => {
      committedPrompts.set(prompt.id, { ...prompt })
    },
    get manaLedger() {
      return committedMana
    },
    get karmaLedger() {
      return committedKarma
    },
    findPrompt: async (id: number) => {
      const row = committedPrompts.get(id)
      return row ? { ...row } : null
    },
    runInTransaction: async <TResult>(
      fn: (tx: FakeTx) => Promise<TResult>,
    ): Promise<TResult> => {
      const prev = txTail
      let release!: () => void
      txTail = new Promise<void>((resolve) => {
        release = resolve
      })

      await prev
      try {
        const stagedPrompts = new Map<number, PromptBountyRecord>(
          Array.from(committedPrompts.entries()).map(([k, v]) => [k, { ...v }]),
        )
        const stagedMana = [...committedMana]
        const stagedKarma = [...committedKarma]
        const tx: FakeTx = {
          id: ++txCounter,
          prompts: stagedPrompts,
          manaLedger: stagedMana,
          karmaLedger: stagedKarma,
        }

        const result = await fn(tx)
        committedPrompts = stagedPrompts
        committedMana = stagedMana
        committedKarma = stagedKarma
        return result
      } finally {
        release()
      }
    },
    claimPromptInTx: async (tx: FakeTx, args: PromptBountyClaimArgs) => {
      const existing = tx.prompts.get(args.where.id)
      if (!existing || !matchesClaimWhere(existing, args.where)) {
        return { count: 0 }
      }
      tx.prompts.set(args.where.id, { ...existing, ...args.data })
      return { count: 1 }
    },
    fulfillPromptInTx: async (tx: FakeTx, args: PromptBountyFulfillArgs) => {
      const existing = tx.prompts.get(args.where.id)
      if (!existing || !matchesFulfillWhere(existing, args.where)) {
        return { count: 0 }
      }
      tx.prompts.set(args.where.id, { ...existing, ...args.data })
      return { count: 1 }
    },
    findPromptOrThrowInTx: async (tx: FakeTx, id: number) => {
      const existing = tx.prompts.get(id)
      if (!existing) throw new Error('Record not found.')
      return { ...existing }
    },
    applyMana: async (args: {
      userId: number
      amount: number
      reason: 'BOUNTY_REWARD'
      refId: string
      note: string
      tx: FakeTx
    }) => {
      assert.ok(args.tx, 'applyMana must receive transaction client')
      args.tx.manaLedger.push({
        userId: args.userId,
        amount: args.amount,
        reason: args.reason,
        refId: args.refId,
        note: args.note,
      })
    },
    awardKarma: async (args: {
      userId: number
      reason: 'BOUNTY_CLAIMED' | 'BOUNTY_FULFILLED'
      refId: string
      tx: FakeTx
    }) => {
      assert.ok(args.tx, 'awardKarma must receive transaction client')
      args.tx.karmaLedger.push({
        userId: args.userId,
        reason: args.reason,
        refId: args.refId,
      })
    },
  }
}

function getStatusCode(error: unknown): number | undefined {
  return typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    typeof (error as { statusCode: unknown }).statusCode === 'number'
    ? (error as { statusCode: number }).statusCode
    : undefined
}

test('concurrent claims produce one winner (200) and one conflict (409) with single karma award', async () => {
  const harness = createTransactionalHarness([
    {
      id: 10,
      isBounty: true,
      bountyStatus: 'OPEN',
      userId: 1,
      claimerId: null,
    },
  ])

  let readsArrived = 0
  let releaseReads!: () => void
  const bothRead = new Promise<void>((resolve) => {
    releaseReads = resolve
  })

  const synchronizedFindPrompt = async (id: number) => {
    const prompt = await harness.findPrompt(id)
    readsArrived += 1
    if (readsArrived === 2) releaseReads()
    await bothRead
    return prompt
  }

  const results = await Promise.allSettled([
    claimPromptBounty({
      promptId: 10,
      userId: 2,
      findPrompt: synchronizedFindPrompt,
      runInTransaction: harness.runInTransaction,
      claimPromptInTx: harness.claimPromptInTx,
      findPromptOrThrowInTx: harness.findPromptOrThrowInTx,
      awardKarma: harness.awardKarma,
    }),
    claimPromptBounty({
      promptId: 10,
      userId: 3,
      findPrompt: synchronizedFindPrompt,
      runInTransaction: harness.runInTransaction,
      claimPromptInTx: harness.claimPromptInTx,
      findPromptOrThrowInTx: harness.findPromptOrThrowInTx,
      awardKarma: harness.awardKarma,
    }),
  ])

  const fulfilled = results.filter(
    (r): r is PromiseFulfilledResult<PromptBountyRecord> =>
      r.status === 'fulfilled',
  )
  const rejected = results.filter(
    (r): r is PromiseRejectedResult => r.status === 'rejected',
  )

  assert.equal(fulfilled.length, 1)
  assert.equal(rejected.length, 1)
  assert.equal(getStatusCode(rejected[0]?.reason), 409)

  const winner = fulfilled[0]?.value
  assert.ok(winner)
  assert.equal(winner.bountyStatus, 'CLAIMED')
  assert.equal(winner.claimerId, 2)
  assert.deepEqual(harness.getPrompt(10), winner)
  assert.deepEqual(harness.karmaLedger, [
    { userId: 2, reason: 'BOUNTY_CLAIMED', refId: '10' },
  ])
})

test('claim allows bounties with null poster userId and blocks self-claim', async () => {
  const harness = createTransactionalHarness([
    {
      id: 11,
      isBounty: true,
      bountyStatus: 'OPEN',
      userId: null,
      claimerId: null,
    },
    {
      id: 12,
      isBounty: true,
      bountyStatus: 'OPEN',
      userId: 5,
      claimerId: null,
    },
  ])

  const claimed = await claimPromptBounty({
    promptId: 11,
    userId: 5,
    findPrompt: harness.findPrompt,
    runInTransaction: harness.runInTransaction,
    claimPromptInTx: harness.claimPromptInTx,
    findPromptOrThrowInTx: harness.findPromptOrThrowInTx,
    awardKarma: harness.awardKarma,
  })
  assert.equal(claimed.bountyStatus, 'CLAIMED')
  assert.equal(claimed.claimerId, 5)
  assert.equal(harness.karmaLedger.length, 1)

  await assert.rejects(
    () =>
      claimPromptBounty({
        promptId: 12,
        userId: 5,
        findPrompt: harness.findPrompt,
        runInTransaction: harness.runInTransaction,
        claimPromptInTx: harness.claimPromptInTx,
        findPromptOrThrowInTx: harness.findPromptOrThrowInTx,
        awardKarma: harness.awardKarma,
      }),
    (error) => getStatusCode(error) === 400,
  )
  assert.equal(harness.getPrompt(12)?.bountyStatus, 'OPEN')
  assert.equal(harness.karmaLedger.length, 1)
})

test('failed claim karma write rolls back bounty status transition', async () => {
  const harness = createTransactionalHarness([
    {
      id: 13,
      isBounty: true,
      bountyStatus: 'OPEN',
      userId: 1,
      claimerId: null,
    },
  ])

  await assert.rejects(
    () =>
      claimPromptBounty({
        promptId: 13,
        userId: 2,
        findPrompt: harness.findPrompt,
        runInTransaction: harness.runInTransaction,
        claimPromptInTx: harness.claimPromptInTx,
        findPromptOrThrowInTx: harness.findPromptOrThrowInTx,
        awardKarma: async () => {
          throw new Error('karma ledger write failed')
        },
      }),
    /karma ledger write failed/,
  )

  assert.equal(harness.getPrompt(13)?.bountyStatus, 'OPEN')
  assert.equal(harness.getPrompt(13)?.claimerId, null)
  assert.equal(harness.karmaLedger.length, 0)
})

test('concurrent fulfills produce one winner (200) and one conflict (409) with single reward set', async () => {
  const harness = createTransactionalHarness([
    {
      id: 20,
      isBounty: true,
      bountyStatus: 'CLAIMED',
      userId: 1,
      claimerId: 2,
    },
  ])

  let readsArrived = 0
  let releaseReads!: () => void
  const bothRead = new Promise<void>((resolve) => {
    releaseReads = resolve
  })

  const synchronizedFindPrompt = async (id: number) => {
    const prompt = await harness.findPrompt(id)
    readsArrived += 1
    if (readsArrived === 2) releaseReads()
    await bothRead
    return prompt
  }

  const results = await Promise.allSettled([
    fulfillPromptBounty({
      promptId: 20,
      userId: 2,
      isAdmin: false,
      findPrompt: synchronizedFindPrompt,
      runInTransaction: harness.runInTransaction,
      fulfillPromptInTx: harness.fulfillPromptInTx,
      findPromptOrThrowInTx: harness.findPromptOrThrowInTx,
      applyMana: harness.applyMana,
      awardKarma: harness.awardKarma,
    }),
    fulfillPromptBounty({
      promptId: 20,
      userId: 1,
      isAdmin: false,
      findPrompt: synchronizedFindPrompt,
      runInTransaction: harness.runInTransaction,
      fulfillPromptInTx: harness.fulfillPromptInTx,
      findPromptOrThrowInTx: harness.findPromptOrThrowInTx,
      applyMana: harness.applyMana,
      awardKarma: harness.awardKarma,
    }),
  ])

  const fulfilled = results.filter(
    (r): r is PromiseFulfilledResult<PromptBountyRecord> =>
      r.status === 'fulfilled',
  )
  const rejected = results.filter(
    (r): r is PromiseRejectedResult => r.status === 'rejected',
  )

  assert.equal(fulfilled.length, 1)
  assert.equal(rejected.length, 1)
  assert.equal(getStatusCode(rejected[0]?.reason), 409)

  assert.equal(harness.getPrompt(20)?.bountyStatus, 'FULFILLED')
  assert.deepEqual(harness.manaLedger, [
    {
      userId: 2,
      amount: BOUNTY_MANA_FULFILLER,
      reason: 'BOUNTY_REWARD',
      refId: '20',
      note: 'bounty fulfilled — house award',
    },
    {
      userId: 1,
      amount: BOUNTY_MANA_POSTER,
      reason: 'BOUNTY_REWARD',
      refId: '20',
      note: 'bounty poster reward — house award',
    },
  ])
  assert.deepEqual(harness.karmaLedger, [
    { userId: 2, reason: 'BOUNTY_FULFILLED', refId: '20' },
  ])
})

test('failed poster mana write rolls back fulfill status and earlier fulfiller rewards', async () => {
  const harness = createTransactionalHarness([
    {
      id: 21,
      isBounty: true,
      bountyStatus: 'CLAIMED',
      userId: 1,
      claimerId: 2,
    },
  ])

  let manaCalls = 0
  await assert.rejects(
    () =>
      fulfillPromptBounty({
        promptId: 21,
        userId: 2,
        isAdmin: false,
        findPrompt: harness.findPrompt,
        runInTransaction: harness.runInTransaction,
        fulfillPromptInTx: harness.fulfillPromptInTx,
        findPromptOrThrowInTx: harness.findPromptOrThrowInTx,
        applyMana: async (args) => {
          manaCalls += 1
          if (manaCalls === 2) {
            throw new Error('poster mana write failed')
          }
          await harness.applyMana(args)
        },
        awardKarma: harness.awardKarma,
      }),
    /poster mana write failed/,
  )

  assert.equal(harness.getPrompt(21)?.bountyStatus, 'CLAIMED')
  assert.equal(harness.manaLedger.length, 0)
  assert.equal(harness.karmaLedger.length, 0)
})

test('fulfill credits the live claimer when an open bounty is claimed before fulfill enters its transaction', async () => {
  const harness = createTransactionalHarness([
    {
      id: 22,
      isBounty: true,
      bountyStatus: 'OPEN',
      userId: 1,
      claimerId: null,
    },
  ])

  let claimFirst = false
  const racingFindPrompt = async (id: number) => {
    const snapshot = await harness.findPrompt(id)
    if (!claimFirst) {
      claimFirst = true
      await claimPromptBounty({
        promptId: id,
        userId: 2,
        findPrompt: harness.findPrompt,
        runInTransaction: harness.runInTransaction,
        claimPromptInTx: harness.claimPromptInTx,
        findPromptOrThrowInTx: harness.findPromptOrThrowInTx,
        awardKarma: harness.awardKarma,
      })
    }
    return snapshot
  }

  const updated = await fulfillPromptBounty({
    promptId: 22,
    userId: 1,
    isAdmin: false,
    findPrompt: racingFindPrompt,
    runInTransaction: harness.runInTransaction,
    fulfillPromptInTx: harness.fulfillPromptInTx,
    findPromptOrThrowInTx: harness.findPromptOrThrowInTx,
    applyMana: harness.applyMana,
    awardKarma: harness.awardKarma,
  })

  assert.equal(updated.bountyStatus, 'FULFILLED')
  assert.equal(updated.claimerId, 2)
  assert.deepEqual(harness.manaLedger, [
    {
      userId: 2,
      amount: BOUNTY_MANA_FULFILLER,
      reason: 'BOUNTY_REWARD',
      refId: '22',
      note: 'bounty fulfilled — house award',
    },
    {
      userId: 1,
      amount: BOUNTY_MANA_POSTER,
      reason: 'BOUNTY_REWARD',
      refId: '22',
      note: 'bounty poster reward — house award',
    },
  ])
  assert.deepEqual(harness.karmaLedger, [
    { userId: 2, reason: 'BOUNTY_CLAIMED', refId: '22' },
    { userId: 2, reason: 'BOUNTY_FULFILLED', refId: '22' },
  ])
})

test('fulfill rolls back with 403 if caller loses authorization before transaction commits', async () => {
  const harness = createTransactionalHarness([
    {
      id: 23,
      isBounty: true,
      bountyStatus: 'CLAIMED',
      userId: 1,
      claimerId: 2,
    },
  ])

  const staleFindPrompt = async (id: number) => {
    const snapshot = await harness.findPrompt(id)
    harness.setPrompt({
      id: 23,
      isBounty: true,
      bountyStatus: 'CLAIMED',
      userId: 1,
      claimerId: 9,
    })
    return snapshot
  }

  await assert.rejects(
    () =>
      fulfillPromptBounty({
        promptId: 23,
        userId: 2,
        isAdmin: false,
        findPrompt: staleFindPrompt,
        runInTransaction: harness.runInTransaction,
        fulfillPromptInTx: harness.fulfillPromptInTx,
        findPromptOrThrowInTx: harness.findPromptOrThrowInTx,
        applyMana: harness.applyMana,
        awardKarma: harness.awardKarma,
      }),
    (error) => getStatusCode(error) === 403,
  )

  assert.equal(harness.getPrompt(23)?.bountyStatus, 'CLAIMED')
  assert.equal(harness.getPrompt(23)?.claimerId, 9)
  assert.equal(harness.manaLedger.length, 0)
  assert.equal(harness.karmaLedger.length, 0)
})

test('poster self-fulfilling an open bounty receives fulfiller reward without duplicate poster bonus', async () => {
  const harness = createTransactionalHarness([
    {
      id: 24,
      isBounty: true,
      bountyStatus: 'OPEN',
      userId: 1,
      claimerId: null,
    },
  ])

  const updated = await fulfillPromptBounty({
    promptId: 24,
    userId: 1,
    isAdmin: false,
    findPrompt: harness.findPrompt,
    runInTransaction: harness.runInTransaction,
    fulfillPromptInTx: harness.fulfillPromptInTx,
    findPromptOrThrowInTx: harness.findPromptOrThrowInTx,
    applyMana: harness.applyMana,
    awardKarma: harness.awardKarma,
  })

  assert.equal(updated.bountyStatus, 'FULFILLED')
  assert.deepEqual(harness.manaLedger, [
    {
      userId: 1,
      amount: BOUNTY_MANA_FULFILLER,
      reason: 'BOUNTY_REWARD',
      refId: '24',
      note: 'bounty fulfilled — house award',
    },
  ])
  assert.deepEqual(harness.karmaLedger, [
    { userId: 1, reason: 'BOUNTY_FULFILLED', refId: '24' },
  ])
})
