import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createMatch } from '../utils/bogWitch/engine'
import {
  advanceBogProgress,
  BOG_WITCH_SAVE_KEYS,
  emptyBogProgress,
  readBogProgress,
} from '../utils/bogWitch/progress'
import {
  accountGameStorage,
  gameProgressOwner,
} from '../utils/gameSaves/accountStorage'
import {
  chooseGameSync,
  parseGameSave,
  restoreGameSave,
  snapshotGameSave,
  type KeyedStorage,
} from '../utils/gameSaves/envelope'
import { gameSaveBySlug } from '../utils/gameSaves/registry'

function device(): KeyedStorage {
  const rows = new Map<string, string>()
  return {
    get length() {
      return rows.size
    },
    key: (index) => [...rows.keys()][index] ?? null,
    getItem: (key) => rows.get(key) ?? null,
    setItem: (key, value) => void rows.set(key, value),
    removeItem: (key) => void rows.delete(key),
  }
}

const now = new Date('2026-12-29T20:00:00Z')

test('Bog Witch account save round-trips a match, options and collection', () => {
  const spec = gameSaveBySlug('bog-witch')!
  assert.equal(spec.accountScoped, true)
  const first = device()
  const second = device()
  const owner = gameProgressOwner(42)
  const a = accountGameStorage(first, owner)
  const b = accountGameStorage(second, owner)
  const guest = accountGameStorage(first, gameProgressOwner(null))
  const other = accountGameStorage(first, gameProgressOwner(43))
  const { match, setup, progress } = BOG_WITCH_SAVE_KEYS
  const state = createMatch({ seed: 22, names: ['You', 'Granny'] }).state
  const savedMatch = JSON.stringify({ version: 1, match: state })
  a.setItem(match, savedMatch)
  a.setItem(setup, JSON.stringify({ pace: 'quick' }))
  a.setItem(progress, JSON.stringify(emptyBogProgress()))
  guest.setItem(match, 'guest-only')
  other.setItem(match, 'other-only')
  const remote = snapshotGameSave(spec, a, now)
  const choose = () =>
    chooseGameSync({
      local: snapshotGameSave(spec, b, now),
      remote,
      remoteRevision: 1,
      mark: null,
    })
  assert.equal(choose(), 'adopt')
  restoreGameSave(spec, b, parseGameSave(spec, JSON.stringify(remote)))
  assert.equal(b.getItem(match), savedMatch)
  assert.equal(b.getItem(setup), a.getItem(setup))
  assert.equal(b.getItem(progress), a.getItem(progress))
  b.setItem(setup, 'different')
  assert.equal(choose(), 'conflict')
  a.removeItem(match)
  restoreGameSave(spec, b, snapshotGameSave(spec, a, now))
  assert.equal(b.getItem(match), null)
  assert.equal(guest.getItem(match), 'guest-only')
  assert.equal(other.getItem(match), 'other-only')
  assert.equal(accountGameStorage(second, 'guest').getItem(match), null)
})

test('only the human collects cards and a completed match counts once', () => {
  const { state } = createMatch({ seed: 22, names: ['You', 'Granny'] })
  const ending = structuredClone(state)
  ending.phase = 'over'
  ending.winners = [0]
  ending.witches[0]!.renown = 19
  const paid = state.witches[0]!.pouch
  const result = advanceBogProgress(emptyBogProgress(), state, ending, [
    { type: 'claim', seat: 0, card: 'his-royal-toadness', paid },
    { type: 'claim', seat: 1, card: 'the-inconvenient-boot', paid },
    { type: 'claim', seat: 0, card: 'his-royal-toadness', paid },
  ])
  assert.deepEqual(result, {
    version: 1,
    games: 1,
    wins: 1,
    bestRenown: 19,
    collectedCards: ['his-royal-toadness'],
  })
  assert.deepEqual(advanceBogProgress(result, ending, ending, []), result)
  assert.deepEqual(readBogProgress(JSON.parse(JSON.stringify(result))), result)
  assert.deepEqual(readBogProgress({ version: 99 }), emptyBogProgress())
})
