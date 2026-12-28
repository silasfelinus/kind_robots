import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRainbowPrincessPreview } from '../utils/arcade/games/rainbowPrincessPreview'
import { campaignKeysFor } from '../utils/arcade/campaignCloudKeys'
import { RAINBOW_SAVE_GAME as slug } from '../utils/arcade/games/rainbowSaveSlots'
import { emptyInput, type ArcadeGameOptions } from '../utils/arcade/types'
import {
  accountGameStorage,
  accountStorageKey,
  gameProgressOwner,
} from '../utils/gameSaves/accountStorage'
import {
  chooseGameSync,
  gameSaveDigest,
  parseGameSave,
  restoreGameSave,
  snapshotGameSave,
  type KeyedStorage,
} from '../utils/gameSaves/envelope'
import { gameSaveBySlug } from '../utils/gameSaves/registry'
import {
  claimQuest,
  emptyQuestState,
  questBoard,
  recordQuestMetric,
} from '../utils/quests/engine'
import { questBookBySlug, questStorageKey } from '../utils/quests/registry'

const instant = new Date('2026-12-28T10:00:00Z')
function storage(): KeyedStorage {
  const rows = new Map<string, string>()
  return {
    get length() {
      return rows.size
    },
    key: (index) => [...rows.keys()][index] ?? null,
    getItem: (key) => rows.get(key) ?? null,
    setItem(key, value) {
      rows.set(key, value)
    },
    removeItem(key) {
      rows.delete(key)
    },
  }
}
test('live engine emits quest actions once; attract mode does not', () => {
  function fly(demo: boolean) {
    const game = createRainbowPrincessPreview({
      demo,
      players: 1,
      rng: () => 0.5,
      difficulty: 'easy',
      sound: { play() {} },
      hiScore: 0,
      rainbowAuthoredWaves: true,
    } as ArcadeGameOptions)
    const results: string[] = []
    for (let i = 0; i < 7200 && !game.over; i++) {
      const input = emptyInput()
      input.held.a = true
      if (i % 100 < 25) input.held.up = true
      if (i % 100 > 50 && i % 100 < 75) input.held.down = true
      if (i % 9 === 0) input.pressed.b = true
      if (i % 15 === 0) input.pressed.a = true
      game.update(input)
      results.push(...game.drainQuestMetrics())
      assert.deepEqual(game.drainQuestMetrics(), [])
    }
    return results
  }
  const observed = fly(false)
  assert.ok(observed.includes('kitty-nova'), observed.join(', '))
  assert.equal(fly(true).length, 0)
})
test('board has every cadence and claims exactly once', () => {
  const book = questBookBySlug(slug)!
  assert.deepEqual(
    [book.daily.length, book.weekly.length, book.evergreen.length],
    [4, 4, 5],
  )
  const state = emptyQuestState(instant)
  const row = questBoard(book, state, instant).find(
    (r) => r.quest.metric === 'kitty-nova' && r.quest.target === 2,
  )!
  assert.ok(row)
  const receipt = claimQuest(
    book,
    recordQuestMetric(state, 'kitty-nova', 2, instant),
    row.quest.id,
    instant,
  )
  assert.equal(receipt.stars, row.quest.stars)
  assert.equal(claimQuest(book, receipt.state, row.quest.id, instant).stars, 0)
})
test('account quest backup restores across devices without copying guest or another owner', () => {
  const spec = gameSaveBySlug(slug)!
  const key = questStorageKey(slug)
  const first = storage()
  const second = storage()
  const account = gameProgressOwner(51)
  const guest = gameProgressOwner(null)
  const other = gameProgressOwner(52)
  const a = accountGameStorage(first, account)
  const b = accountGameStorage(second, account)
  first.setItem(accountStorageKey(guest, key), 'guest-only')
  first.setItem(accountStorageKey(other, key), 'other-only')
  const sample = JSON.stringify(
    recordQuestMetric(emptyQuestState(instant), 'act-clear', 1, instant),
  )
  a.setItem(key, sample)
  const remote = snapshotGameSave(spec, a, instant)
  assert.deepEqual(remote.data, { [key]: sample })
  const choose = () =>
    chooseGameSync({
      local: snapshotGameSave(spec, b, instant),
      remote,
      remoteRevision: 1,
      mark: null,
    })
  assert.equal(choose(), 'adopt')
  const backup = parseGameSave(spec, JSON.stringify(remote))
  restoreGameSave(spec, b, backup)
  assert.equal(
    gameSaveDigest(snapshotGameSave(spec, b, instant)),
    gameSaveDigest(remote),
  )
  assert.equal(accountGameStorage(second, guest).getItem(key), null)
  assert.equal(accountGameStorage(second, other).getItem(key), null)
  b.setItem(key, 'unsynced')
  assert.equal(choose(), 'conflict')
  restoreGameSave(spec, b, backup)
  assert.equal(b.getItem(key), sample)
  assert.equal(first.getItem(accountStorageKey(guest, key)), 'guest-only')
  assert.equal(first.getItem(accountStorageKey(other, key)), 'other-only')
  assert.equal(campaignKeysFor(slug).length, 7)
  assert.deepEqual(spec.keys, [key])
})
