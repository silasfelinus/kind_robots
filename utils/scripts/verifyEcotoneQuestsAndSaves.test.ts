import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, chooseEvent, createRun, restoreRun } from '../ecotone/engine'
import { ecotoneQuestProgress } from '../ecotone/questMetrics'
import { EVENTS } from '../ecotone/story'
import {
  chooseGameSync,
  parseGameSave,
  restoreGameSave,
  snapshotGameSave,
  type KeyedStorage,
} from '../gameSaves/envelope'
import { gameSaveBySlug } from '../gameSaves/registry'
import { readQuestState, recordEvergreenReceipt } from '../quests/engine'
import { questBookBySlug, questStorageKey } from '../quests/registry'

const now = new Date('2026-12-27T20:00:00Z')
const storage = (): KeyedStorage => {
  const values = new Map<string, string>()
  return {
    get length() {
      return values.size
    },
    key: (index) => [...values.keys()][index] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    },
    removeItem: (key) => {
      values.delete(key)
    },
  }
}

test('Ecotone real opening transition registers once even when replayed after undo', () => {
  const opened = createRun(1127, 'reporter')
  const selected = chooseEvent(opened, EVENTS[0]!.id)
  const reopened = chooseEvent(opened, EVENTS[1]!.id)
  const first = ecotoneQuestProgress(opened, selected)!
  const second = ecotoneQuestProgress(opened, reopened)!
  assert.deepEqual(first.metrics, ['route-chosen'])
  assert.equal(first.receipt, second.receipt)
  assert.equal(ecotoneQuestProgress(selected, selected), null)
  assert.equal(ecotoneQuestProgress(null, selected), null)
  assert.equal(ecotoneQuestProgress(selected, advance(selected)), null)
  const seed = readQuestState(null, now)
  const earned = recordEvergreenReceipt(seed, first.receipt, first.metrics, now)
  assert.equal(earned.evergreen.counts['route-chosen'], 1)
  assert.equal(
    recordEvergreenReceipt(earned, second.receipt, second.metrics, now),
    earned,
  )

  const book = questBookBySlug('ecotone')!
  assert.deepEqual(
    [book.daily.length, book.weekly.length, book.evergreen.length],
    [4, 4, 5],
  )
  const targets = new Set(book.evergreen.map(({ metric }) => metric))
  assert.ok(
    [...book.daily, ...book.weekly].every(({ metric }) => targets.has(metric)),
  )
})

test('Ecotone save carries the real journey, slots, collections, preferences and quests across devices', () => {
  const spec = gameSaveBySlug('ecotone')!
  const first = storage()
  const second = storage()
  const localRun = advance(
    chooseEvent(createRun(1127, 'reporter'), EVENTS[0]!.id),
  )
  const runKey = 'kr.ecotone.run.v1'
  for (const key of spec.keys) first.setItem(key, '{}')
  first.setItem(runKey, JSON.stringify(localRun))
  first.setItem(
    'kr.ecotone.manual-saves.v1',
    JSON.stringify([{ slot: 1, state: localRun }]),
  )
  first.setItem(
    questStorageKey('ecotone'),
    JSON.stringify(readQuestState(null, now)),
  )
  first.setItem('never-part-of-save', 'secret')
  const account = snapshotGameSave(spec, first, now)
  assert.equal(Object.keys(account.data).length, 9)
  assert.equal(account.data['never-part-of-save'], undefined)
  assert.equal(
    chooseGameSync({
      local: snapshotGameSave(spec, second, now),
      remote: account,
      remoteRevision: 1,
      mark: null,
    }),
    'adopt',
  )
  second.setItem(runKey, JSON.stringify(createRun(2222, 'reporter')))
  second.setItem('never-part-of-save', 'keep this')
  assert.equal(
    chooseGameSync({
      local: snapshotGameSave(spec, second, now),
      remote: account,
      remoteRevision: 1,
      mark: null,
    }),
    'conflict',
  )
  assert.equal(restoreRun(JSON.parse(second.getItem(runKey)!))?.seed, 2222)
  restoreGameSave(spec, second, parseGameSave(spec, JSON.stringify(account)))
  assert.equal(restoreRun(JSON.parse(second.getItem(runKey)!))?.seed, 1127)
  assert.equal(second.getItem('never-part-of-save'), 'keep this')
  assert.throws(() => parseGameSave(spec, { ...account, game: 'other-game' }))
})
