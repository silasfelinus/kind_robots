import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  CampaignSlotCloud,
  type CampaignSlotConflict,
  type SlotCopy,
} from '../stores/helpers/campaignSlotCloud'
import { createRainbowPrincessPreview } from '../utils/arcade/games/rainbowPrincessPreview'
import type { RainbowSave } from '../utils/arcade/games/rainbowLoadouts'
import { rainbowSlotKey } from '../utils/arcade/games/rainbowSaveSlots'
import { rainbowHangarKey } from '../utils/arcade/campaignCloudKeys'
import { emptyInput, type ArcadeGameOptions } from '../utils/arcade/types'
import { parseArcadeCloudSave } from '../server/utils/arcadeSaveCodec'
import {
  makeRainbowFlightBackup,
  parseRainbowFlightBackup,
} from '../utils/arcade/games/rainbowFlightBackup'

test('native campaign sync holds competing flight copies until a fenced choice and round-trips a portable slot', async () => {
  const records = new Map<string, SlotCopy>()
  let network = true
  let now = Date.parse('2026-12-28T14:00:00Z')
  const token = (id: string) => 'account-' + id
  function device() {
    const backing = new Map<string, { dirty: boolean }>(),
      visible = new Map<string, unknown>()
    const conflicts = new Map<string, CampaignSlotConflict>()
    const cloud = new CampaignSlotCloud({
      read: (owner, key) => backing.get(owner + ':' + key),
      write: (owner, key, copy) =>
        backing.set(owner + ':' + key, structuredClone(copy)),
      changed: (key, save) => visible.set(key, structuredClone(save)),
      get: async (token, key) => {
        if (!network) throw Error('offline')
        return records.get(token + ':' + key) ?? null
      },
      put: async (token, key, save, expectedRevision) => {
        if (!network) throw Error('offline')
        const k = token + ':' + key
        const old = records.get(k)
        assert.equal(old?.revision ?? null, expectedRevision)
        const checked = await parseArcadeCloudSave(key, save)
        assert.ok(checked)
        const ack = {
          updatedAt: new Date(now).toISOString(),
          revision: (old?.revision ?? -1) + 1,
        }
        records.set(k, { ...ack, save: checked })
        return ack
      },
      changedConflict(key, conflict) {
        if (conflict) conflicts.set(key, conflict)
        else conflicts.delete(key)
      },
      now: () => now,
    })
    return { cloud, backing, visible, conflicts }
  }
  const a = device(),
    b = device(),
    c = device()
  const flight = rainbowSlotKey(2)!,
    hangar = rainbowHangarKey(2)!
  const game = createRainbowPrincessPreview({
    demo: false,
    players: 1,
    rng: () => 0.5,
    difficulty: 'easy',
    sound: { play() {} },
    hiScore: 0,
    rainbowAuthoredWaves: true,
  } as ArcadeGameOptions)
  let fixture: RainbowSave | undefined
  for (let i = 0; i < 5500 && !game.over; i++) {
    const input = emptyInput()
    input.held.a = true
    if (i % 100 < 25) input.held.up = true
    if (i % 100 > 50 && i % 100 < 75) input.held.down = true
    if (i % 15 === 0) input.pressed.a = true
    game.update(input)
    if (game.save && !fixture)
      fixture = structuredClone(game.save) as RainbowSave
  }
  assert.ok(fixture && fixture.checkpoint.frame > 0)
  const locker = {
    v: 1,
    medals: { 1: 'gold', 2: 'gold', 3: 'silver' },
    upgrades: ['shield'],
    callSign: 'PRISM',
    paints: [0, 1, 0, 0],
  }
  a.cloud.select('51')
  a.cloud.record('51', token('51'), flight, fixture)
  a.cloud.record('51', token('51'), hangar, locker)
  await Promise.all([
    a.cloud.sync('51', token('51'), flight),
    a.cloud.sync('51', token('51'), hangar),
  ])
  b.cloud.select('51')
  await Promise.all([
    b.cloud.sync('51', token('51'), flight),
    b.cloud.sync('51', token('51'), hangar),
  ])
  assert.equal(
    (b.visible.get(flight) as RainbowSave).checkpoint.frame,
    fixture.checkpoint.frame,
  )
  assert.deepEqual(b.visible.get(hangar), locker)
  assert.equal(b.cloud.load('51', rainbowSlotKey(1)!), undefined)
  c.cloud.select('52')
  await c.cloud.sync('52', token('52'), flight)
  assert.equal(c.visible.has(flight), false)
  c.cloud.select('guest')
  assert.deepEqual(c.cloud.load('guest', flight, fixture), fixture)
  assert.equal(records.has(token('guest') + ':' + flight), false)
  now += 5000
  network = false
  const newer = {
    ...fixture,
    checkpoint: {
      ...fixture.checkpoint,
      score: fixture.checkpoint.score + 100,
    },
  }
  a.cloud.record('51', token('51'), flight, newer)
  await a.cloud.sync('51', token('51'), flight)
  assert.equal(a.backing.get('51:' + flight)?.dirty, true)
  network = true
  await a.cloud.sync('51', token('51'), flight)
  await b.cloud.sync('51', token('51'), flight)
  assert.equal(
    (b.visible.get(flight) as RainbowSave).checkpoint.score,
    newer.checkpoint.score,
  )
  now += 5000
  network = false
  const offline = {
    ...fixture,
    checkpoint: {
      ...fixture.checkpoint,
      score: fixture.checkpoint.score + 200,
    },
  }
  a.cloud.record('51', token('51'), flight, offline)
  await a.cloud.sync('51', token('51'), flight)
  network = true
  now += 5000
  const account = {
    ...fixture,
    checkpoint: {
      ...fixture.checkpoint,
      score: fixture.checkpoint.score + 300,
    },
  }
  b.cloud.record('51', token('51'), flight, account)
  await b.cloud.sync('51', token('51'), flight)
  await a.cloud.sync('51', token('51'), flight)

  const conflict = a.conflicts.get(flight)!
  assert.equal(
    (conflict.device as RainbowSave).checkpoint.score,
    offline.checkpoint.score,
  )
  assert.equal(
    (conflict.account?.save as RainbowSave).checkpoint.score,
    account.checkpoint.score,
  )
  assert.equal(
    (a.visible.get(flight) as RainbowSave).checkpoint.score,
    offline.checkpoint.score,
  )
  assert.equal(a.backing.get('51:' + flight)?.dirty, true)
  const backup = makeRainbowFlightBackup(
    2,
    conflict.device,
    b.visible.get(hangar),
  )
  assert.ok(backup)
  assert.deepEqual(parseRainbowFlightBackup(JSON.stringify(backup)), backup)
  assert.equal(
    parseRainbowFlightBackup(JSON.stringify({ ...backup, flight: { v: 1 } })),
    null,
  )
  assert.equal(parseRainbowFlightBackup(' '.repeat(18000)), null)

  now += 5000
  const raced = {
    ...account,
    checkpoint: { ...account.checkpoint, score: account.checkpoint.score + 1 },
  }
  b.cloud.record('51', token('51'), flight, raced)
  await b.cloud.sync('51', token('51'), flight)
  assert.equal(
    await a.cloud.resolve(
      '51',
      token('51'),
      flight,
      'device',
      conflict.account!.revision,
    ),
    false,
  )
  assert.equal(
    (records.get(token('51') + ':' + flight)?.save as RainbowSave).checkpoint
      .score,
    raced.checkpoint.score,
  )
  assert.equal(
    (a.visible.get(flight) as RainbowSave).checkpoint.score,
    offline.checkpoint.score,
  )
  assert.equal(
    await a.cloud.resolve(
      '52',
      token('52'),
      flight,
      'device',
      a.conflicts.get(flight)!.account!.revision,
    ),
    false,
  )
  assert.equal(
    await a.cloud.resolve(
      '51',
      token('51'),
      flight,
      'device',
      a.conflicts.get(flight)!.account!.revision,
    ),
    true,
  )
  assert.equal(
    (records.get(token('51') + ':' + flight)?.save as RainbowSave).checkpoint
      .score,
    offline.checkpoint.score,
  )
  assert.equal(a.conflicts.has(flight), false)

  await b.cloud.sync('51', token('51'), flight)
  now += 5000
  network = false
  b.cloud.record('51', token('51'), flight, newer)
  await b.cloud.sync('51', token('51'), flight)
  network = true
  now += 5000
  a.cloud.record('51', token('51'), flight, raced)
  await a.cloud.sync('51', token('51'), flight)
  await b.cloud.sync('51', token('51'), flight)
  assert.ok(b.conflicts.has(flight))
  let blockRead = false
  let readStarted: () => void = () => {}
  let releaseRead: () => void = () => {}
  const started = new Promise<void>((resolve) => {
    readStarted = resolve
  })
  const release = new Promise<void>((resolve) => {
    releaseRead = resolve
  })
  const returning = new CampaignSlotCloud({
    read: (owner, key) => b.backing.get(owner + ':' + key),
    write: (owner, key, copy) => b.backing.set(owner + ':' + key, copy),
    async get(bearer, key) {
      if (blockRead) {
        readStarted()
        await release
      }
      return records.get(bearer + ':' + key) ?? null
    },
    put: async () => {
      throw new Error('Taking the account copy never uploads')
    },
    changed(key, value) {
      b.visible.set(key, value)
    },
    changedConflict(key, value) {
      if (value) b.conflicts.set(key, value)
      else b.conflicts.delete(key)
    },
    now: () => now,
  })
  returning.select('51')
  assert.equal(
    (returning.load('51', flight) as RainbowSave).checkpoint.score,
    newer.checkpoint.score,
  )
  await returning.sync('51', token('51'), flight)
  blockRead = true
  const staleAccountChoice = returning.resolve(
    '51',
    token('51'),
    flight,
    'account',
    b.conflicts.get(flight)!.account!.revision,
  )
  await started
  returning.select('52')
  blockRead = false
  releaseRead()
  assert.equal(await staleAccountChoice, false)
  assert.equal(b.backing.get('51:' + flight)?.dirty, true)
  assert.equal(b.backing.has('52:' + flight), false)
  returning.select('51')
  returning.load('51', flight)
  await returning.sync('51', token('51'), flight)
  assert.equal(
    await returning.resolve(
      '51',
      token('51'),
      flight,
      'account',
      b.conflicts.get(flight)!.account!.revision,
    ),
    true,
  )
  assert.equal(
    (b.visible.get(flight) as RainbowSave).checkpoint.score,
    raced.checkpoint.score,
  )
  assert.equal(b.backing.get('51:' + flight)?.dirty, false)
  assert.deepEqual(b.visible.get(hangar), locker)
})

test('unrelated Arcade saves keep their existing cache format and newest-copy policy', async () => {
  const key = 'zuzu-ghost-trail'
  const old = {
    save: { label: 'device' },
    updatedAt: '2026-12-27T10:00:00Z',
    dirty: true,
  }
  const remote = {
    save: { label: 'account' },
    updatedAt: '2026-12-28T10:00:00Z',
    revision: 3,
  }
  const writes: unknown[] = []
  const cloud = new CampaignSlotCloud({
    read: () => old,
    write: (_owner, _key, copy) => {
      writes.push(JSON.parse(JSON.stringify(copy)))
    },
    get: async () => remote,
    put: async () => {
      throw new Error('The older device copy should not upload')
    },
    changed() {},
    changedConflict() {
      assert.fail('Other Arcade games must not acquire this conflict policy')
    },
    now: () => Date.parse(remote.updatedAt),
  })
  cloud.select('51')
  cloud.load('51', key)
  await cloud.sync('51', 'fixture-account', key)
  assert.deepEqual(writes.at(-1), {
    save: remote.save,
    updatedAt: remote.updatedAt,
    dirty: false,
  })
})
