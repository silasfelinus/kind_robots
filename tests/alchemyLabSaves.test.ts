import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { AccountSaveTable } from '../server/utils/gameSaves'
import { joinLab, readLab } from '../server/utils/alchemyLabSaves'
import {
  foundSet,
  freshProgress,
  type LabProgress,
  mix,
  recordMix,
  recordSmash,
  totals,
} from '../utils/alchemyLab'

type Row = { payload: string; revision: number; updatedAt: Date }

function accounts(beforeWrite: (rows: Map<string, Row>) => void = () => {}) {
  const rows = new Map<string, Row>()
  const table: AccountSaveTable = {
    async findUnique({ where: { userId_gameSlug: key } }) {
      return rows.get(`${key.userId}/${key.gameSlug}`) ?? null
    },
    async create({ data }) {
      beforeWrite(rows)
      const key = `${data.userId}/${data.gameSlug}`
      if (rows.has(key)) throw Object.assign(new Error(), { code: 'P2002' })
      rows.set(key, {
        payload: data.payload,
        revision: 0,
        updatedAt: new Date(),
      })
    },
    async updateMany({ where, data }) {
      beforeWrite(rows)
      const row = rows.get(`${where.userId}/${where.gameSlug}`)
      if (row?.revision !== where.revision) return { count: 0 }
      row.payload = data.payload
      row.revision += 1
      return { count: 1 }
    },
  }
  return { rows, table }
}

function play(
  progress: LabProgress,
  device: string,
  ...pairs: [string, string][]
): LabProgress {
  return pairs.reduce(
    (now, [first, second], index) =>
      recordMix(now, mix(first, second, foundSet(now)), device, 1000 + index),
    progress,
  )
}

test('found on the phone, waiting on the shelf in the headset', async () => {
  const { table } = accounts()
  const phone = play(freshProgress(), 'phone', ['fire', 'water'])
  await joinLab(table, 7, phone)
  const headset = await joinLab(
    table,
    7,
    play(freshProgress(), 'headset', ['earth', 'water']),
  )
  assert.ok(headset && 'steam' in headset.progress.found)
  const { progress, revision } = await readLab(table, 7)
  assert.equal(foundSet(progress).size, 6)
  assert.equal(totals(progress).mixes, 2)
  assert.equal(revision, 1)
  assert.equal((await readLab(table, 8)).revision, null)
  assert.equal(foundSet((await readLab(table, 8)).progress).size, 4)
})

test('sending the same thing twice writes once', async () => {
  const { table } = accounts()
  const progress = play(freshProgress(), 'phone', ['fire', 'water'])
  await joinLab(table, 7, progress)
  assert.equal((await joinLab(table, 7, progress))?.revision, 0)
})

test('two devices saving in the same instant both keep their globes', async () => {
  let raced = false
  const { rows, table } = accounts((stored) => {
    if (raced) return
    raced = true
    stored.set('7/alchemy-lab', {
      payload: JSON.stringify(
        play(freshProgress(), 'headset', ['earth', 'water']),
      ),
      revision: 0,
      updatedAt: new Date(),
    })
  })
  const saved = await joinLab(
    table,
    7,
    play(freshProgress(), 'phone', ['fire', 'water']),
  )
  assert.ok(saved)
  assert.ok('steam' in saved.progress.found && 'mud' in saved.progress.found)
  assert.equal(rows.get('7/alchemy-lab')?.revision, 1)
})

test('starting over reaches every device, and nothing old comes back', async () => {
  const { table } = accounts()
  const old = play(freshProgress(), 'phone', ['fire', 'water'])
  await joinLab(table, 7, old)
  await joinLab(table, 7, freshProgress(1))
  const late = await joinLab(table, 7, recordSmash(old, 'headset'))
  assert.equal(late?.progress.era, 1)
  assert.equal(foundSet(late!.progress).size, 4)
})

test('a forged or damaged save adds nothing', async () => {
  const { rows, table } = accounts()
  await joinLab(table, 7, play(freshProgress(), 'phone', ['fire', 'water']))
  const forged = {
    version: 1,
    era: 0,
    found: { owner: { at: 1, by: 'laboratory+time-loop' } },
  }
  const saved = await joinLab(table, 7, forged)
  assert.ok(saved && !('owner' in saved.progress.found))
  assert.ok('steam' in saved.progress.found)
  rows.get('7/alchemy-lab')!.payload = '{{{'
  assert.equal(foundSet((await readLab(table, 7)).progress).size, 4)
})
