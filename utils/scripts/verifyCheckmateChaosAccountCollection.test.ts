import assert from 'node:assert/strict'
import { STARTER_DECKS } from '../checkmateChaos/cards'
import {
  COLLECTION_SLUG,
  executeCollectionCommand,
  loadCollection,
  parseCollectionRequest,
} from '../../server/utils/checkmateChaosCollection'
import type {
  AccountSaveTable,
  AccountSaveRow,
} from '../../server/utils/gameSaves'

const rows = new Map<string, AccountSaveRow>()
const key = (user: number, slug: string) => user + ':' + slug
const table: AccountSaveTable = {
  async findUnique({ where }) {
    const { userId, gameSlug } = where.userId_gameSlug
    return rows.get(key(userId, gameSlug)) ?? null
  },
  async create({ data }) {
    const id = key(data.userId, data.gameSlug)
    if (rows.has(id))
      throw Object.assign(new Error('Duplicate'), { code: 'P2002' })
    rows.set(id, { payload: data.payload, revision: 0, updatedAt: new Date() })
  },
  async updateMany({ where, data }) {
    const id = key(where.userId, where.gameSlug)
    const row = rows.get(id)
    if (!row || row.revision !== where.revision) return { count: 0 }
    rows.set(id, {
      payload: data.payload,
      revision: row.revision + 1,
      updatedAt: new Date(),
    })
    return { count: 1 }
  },
}

async function verify() {
  const [first, again] = await Promise.all([
    loadCollection(table, 21),
    loadCollection(table, 21),
  ])
  assert.deepEqual(first, again)
  assert.equal(rows.size, 1)
  assert.equal(first.state.coins, 100)
  await assert.rejects(loadCollection(table, 10))
  const input = parseCollectionRequest({
    expectedRevision: 0,
    requestId: 'pack-1',
    command: { kind: 'open' },
  })
  const [a, b] = await Promise.all([
    executeCollectionCommand(table, 21, input, () => 0),
    executeCollectionCommand(table, 21, input, () => 0),
  ])
  assert.deepEqual(a.receipt, b.receipt)
  assert.equal(a.state.coins, 0)
  assert.equal(b.state.revision, 1)
  assert.equal(a.receipt.cards?.length, 5)
  const id = a.receipt.cards![0]!
  assert.equal(a.state.owned[id], 5)
  const sell = parseCollectionRequest({
    expectedRevision: 1,
    requestId: 'sale-1',
    command: { kind: 'sell', cardId: id, count: 2 },
  })
  const sold = await executeCollectionCommand(table, 21, sell)
  assert.equal(sold.state.owned[id], 3)
  assert.deepEqual(
    (await executeCollectionCommand(table, 21, sell)).receipt,
    sold.receipt,
  )
  await assert.rejects(
    executeCollectionCommand(table, 21, { ...sell, requestId: 'other' }),
  )
  await assert.rejects(
    executeCollectionCommand(table, 21, { ...sell, command: { kind: 'open' } }),
  )
  const saved = await executeCollectionCommand(
    table,
    21,
    parseCollectionRequest({
      expectedRevision: 2,
      requestId: 'deck-1',
      command: {
        kind: 'save-deck',
        deckId: 'starter',
        cards: STARTER_DECKS[0].cards,
      },
    }),
  )
  assert.equal(saved.state.revision, 3)
  assert.equal(saved.decks.starter?.length, 15)
  assert.throws(() =>
    parseCollectionRequest({
      expectedRevision: 3,
      requestId: 'x',
      command: { kind: 'reward', coins: 999 },
    }),
  )
  assert.throws(() =>
    parseCollectionRequest({
      expectedRevision: 3,
      requestId: 'x',
      command: { kind: 'remove-deck', deckId: '__proto__' },
    }),
  )
  assert.equal((await loadCollection(table, 22)).state.coins, 100)
  assert.equal(rows.get(key(21, COLLECTION_SLUG))?.revision, 3)
  const awardRequest = (
    requestId: string,
    expectedRevision: number,
    awardId = 'booster-beginner',
  ) =>
    parseCollectionRequest({
      requestId,
      expectedRevision,
      command: { kind: 'claim-award', awardId, coins: 99999 },
    })
  await assert.rejects(
    executeCollectionCommand(table, 22, awardRequest('unearned', 0)),
  )
  await assert.rejects(
    executeCollectionCommand(
      table,
      21,
      awardRequest('unearned-collector', 3, 'collector'),
    ),
  )
  const [award, replay] = await Promise.all([
    executeCollectionCommand(table, 21, awardRequest('award-1', 3)),
    executeCollectionCommand(table, 21, awardRequest('award-1', 3)),
  ])
  assert.equal(award.receipt.coins, 25)
  assert.equal(award.state.coins, saved.state.coins + 25)
  assert.deepEqual(award.claimedAwards, ['booster-beginner'])
  assert.deepEqual(replay.receipt, award.receipt)
  await assert.rejects(
    executeCollectionCommand(table, 21, awardRequest('award-again', 4)),
  )
  assert.equal((await loadCollection(table, 22)).state.coins, 100)
  // Evict ordinary receipts while preserving the one-time award ledger.
  const row = rows.get(key(21, COLLECTION_SLUG))!
  const stored = JSON.parse(row.payload)
  stored.receipts = []
  rows.set(key(21, COLLECTION_SLUG), {
    ...row,
    payload: JSON.stringify(stored),
  })
  await assert.rejects(
    executeCollectionCommand(table, 21, awardRequest('award-fresh', 4)),
  )
  assert.equal((await loadCollection(table, 21)).state.coins, award.state.coins)
  console.log(
    'Checkmate Chaos authenticated collection CAS and award fixtures passed',
  )
}
verify().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
