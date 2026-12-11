// Shared save and load: utils/gameSaves, server/utils/gameSaves.ts and the
// /api/game-saves/[game] routes.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  isExpectedRevision,
  readAccountSave,
  writeAccountSave,
  type AccountSaveRow,
  type AccountSaveTable,
} from '../../server/utils/gameSaves'
import { ORIGIN_GATES_KEY } from '../cometAcademy/originGates'
import {
  GAME_SAVE_KIND,
  chooseGameSync,
  gameSaveDigest,
  gameSyncMarkKey,
  isEmptyGameSave,
  parseGameSave,
  readGameSyncMark,
  restoreGameSave,
  snapshotGameSave,
  type KeyedStorage,
} from '../gameSaves/envelope'
import {
  DEFAULT_GAME_SAVE_BYTES,
  GAME_SAVES,
  gameSaveAccountSlug,
  gameSaveBySlug,
  gameSaveOwnsKey,
} from '../gameSaves/registry'
import { questStorageKey } from '../quests/registry'
import { MEMORY_PROGRESS_KEYS } from '../memoryDungeon/resetProgress'
import {
  SF_CITY_SAVE_KEY,
  sfNewCitySave,
  sfParseCitySave,
} from '../superfamous/citySave'
import {
  SF_LEGACY_SAVE_KEY,
  sfNewLegacySave,
  sfParseLegacySave,
} from '../superfamous/legacySave'
import { sfStarterDeal, sfHandCandidates } from '../superfamous/starter'
import { parseSfSettings } from '../superfamous/frontEnd'
import { ZUZU } from '../shiftingLands/characters'
import {
  newJourneyLedgerV10,
  restoreJourneyLedgerV10,
  stepJourneyLedgerV10,
} from '../shiftingLands/saveLedgerV10'
import {
  AUTO_KEY as EOD_AUTO_KEY,
  EMPEROR_STORAGE_KEYS,
  SAVE_SLOT_COUNT as EOD_SLOT_COUNT,
  slotKey as eodSlotKey,
} from '../emperorOfDust/fortress/storageKeys'
import {
  SLOT_COUNT as EOD_SAVES_SLOT_COUNT,
  decodeBook as decodeEodBook,
  decodeSlot as decodeEodSlot,
  encodeBook as encodeEodBook,
  encodeSlot as encodeEodSlot,
  newBook as newEodBook,
  recordDawn as recordEodDawn,
  updateCurrent as updateEodCurrent,
} from '../emperorOfDust/fortress/saves'
import {
  assignQuest as assignEodQuest,
  audiencesToday as eodAudiencesToday,
  chooseAudienceOption as chooseEodOption,
  createRun as createEodRun,
  finishDay as finishEodDay,
  isOver as eodIsOver,
  optionBlockers as eodOptionBlockers,
  optionVisible as eodOptionVisible,
} from '../emperorOfDust/fortress/engine'
import { questDef as eodQuestDef } from '../emperorOfDust/fortress/content'

function memoryStorage(seed: Record<string, string> = {}): KeyedStorage & {
  dump(): Record<string, string>
} {
  const box = new Map(Object.entries(seed))
  return {
    get length() {
      return box.size
    },
    key: (index) => [...box.keys()][index] ?? null,
    getItem: (key) => box.get(key) ?? null,
    setItem: (key, value) => void box.set(key, value),
    removeItem: (key) => void box.delete(key),
    dump: () => Object.fromEntries(box),
  }
}
const NOW = new Date('2026-12-02T04:00:00.000Z')

// --- Registry: slugs fit the account column and name real keys.
assert.ok(Object.keys(GAME_SAVES).length >= 2)
for (const spec of Object.values(GAME_SAVES)) {
  assert.equal(gameSaveBySlug(spec.slug), spec)
  assert.ok(
    gameSaveAccountSlug(spec.slug).length <= 40,
    spec.slug + ' fits ArcadeCabinetSave.gameSlug',
  )
  assert.ok(spec.keys.length > 0)
  assert.ok(
    gameSaveOwnsKey(spec, questStorageKey(spec.slug)),
    spec.slug + ' carries its quest progress',
  )
  for (const prefix of spec.prefixes ?? [])
    assert.ok(prefix.length >= 12, 'a prefix must be specific to one game')
}
assert.equal(gameSaveBySlug('toString'), null)
assert.equal(
  gameSaveBySlug('kr-arcade'),
  null,
  'arcade cabinets are out of scope',
)
assert.equal(gameSaveAccountSlug('comet-city-academy'), 'gs:comet-city-academy')
const prom = gameSaveBySlug('comet-city-academy')!
const tactics = gameSaveBySlug('every-villain-tactics')!
assert.ok(gameSaveOwnsKey(prom, 'comet-city-academy-slice-v1'))
assert.ok(gameSaveOwnsKey(prom, ORIGIN_GATES_KEY))
assert.ok(gameSaveOwnsKey(tactics, 'kr-every-villain-tactics:save:slot-2'))
assert.ok(gameSaveOwnsKey(tactics, 'kr-every-villain-tactics:crossfire:v1'))
assert.equal(gameSaveOwnsKey(tactics, 'comet-city-academy-slice-v1'), false)
assert.equal(
  gameSaveOwnsKey(tactics, gameSyncMarkKey(tactics.slug)),
  false,
  'the sync mark describes a device and is never part of a save',
)
assert.equal(gameSaveOwnsKey(prom, gameSyncMarkKey(prom.slug)), false)

// --- Snapshot takes the game's keys and nothing else.
const device = memoryStorage({
  'comet-city-academy-slice-v1': '{"day":4}',
  'comet-city-academy-yearbook-v1': '{}',
  'kr-every-villain-tactics:save:auto': '{"kind":"evt"}',
  'some-other-game': 'private',
  token: 'never-in-a-save',
})
const promSave = snapshotGameSave(prom, device, NOW)
assert.deepEqual(Object.keys(promSave.data), [
  'comet-city-academy-slice-v1',
  'comet-city-academy-yearbook-v1',
])
assert.equal(promSave.kind, GAME_SAVE_KIND)
assert.equal(promSave.game, 'comet-city-academy')
assert.equal(promSave.savedAt, NOW.toISOString())
assert.deepEqual(Object.keys(snapshotGameSave(tactics, device, NOW).data), [
  'kr-every-villain-tactics:save:auto',
])
assert.equal(
  isEmptyGameSave(snapshotGameSave(prom, memoryStorage(), NOW)),
  true,
)

// --- Parse: round trip, and everything that is not this game's save is refused.
assert.deepEqual(parseGameSave(prom, JSON.stringify(promSave)), promSave)
assert.deepEqual(parseGameSave(prom, promSave), promSave)
const refuse = (source: unknown, why: string) =>
  assert.throws(() => parseGameSave(prom, source), Error, why)
refuse(null, 'nothing')
refuse('{not json', 'broken text')
refuse([promSave], 'an array')
refuse({ ...promSave, kind: 'other' }, 'another kind of file')
refuse({ ...promSave, version: 2 }, 'a future version')
refuse({ ...promSave, game: 'every-villain-tactics' }, "another game's save")
refuse({ ...promSave, savedAt: 'yesterday' }, 'no real time')
refuse({ ...promSave, data: [] }, 'no data object')
refuse(
  { ...promSave, data: { ...promSave.data, token: 'x' } },
  'a key the game does not own',
)
refuse(
  { ...promSave, data: { 'comet-city-academy-slice-v1': { day: 4 } } },
  'a value that is not text',
)
refuse(
  {
    ...promSave,
    data: {
      'comet-city-academy-slice-v1': 'x'.repeat(DEFAULT_GAME_SAVE_BYTES),
    },
  },
  'an oversized save',
)
assert.throws(
  () => parseGameSave(tactics, promSave),
  /another game/,
  'one game can never load another game into its keys',
)

// --- Restore makes the device match the save and leaves other keys alone.
const other = memoryStorage({
  'comet-city-academy-slice-v1': '{"day":20}',
  'comet-city-academy-dossiers-v1': '["old"]',
  'kr-every-villain-tactics:save:auto': '{"kind":"evt"}',
  'some-other-game': 'private',
})
restoreGameSave(prom, other, promSave)
assert.deepEqual(other.dump(), {
  'comet-city-academy-slice-v1': '{"day":4}',
  'comet-city-academy-yearbook-v1': '{}',
  'kr-every-villain-tactics:save:auto': '{"kind":"evt"}',
  'some-other-game': 'private',
})
assert.equal(
  gameSaveDigest(snapshotGameSave(prom, other, new Date(0))),
  gameSaveDigest(promSave),
  'the digest ignores when a snapshot was taken',
)
assert.notEqual(
  gameSaveDigest(promSave),
  gameSaveDigest({ ...promSave, data: { ...promSave.data, extra: '1' } }),
)

// --- Sync marks belong to one player on one device.
const digest = gameSaveDigest(promSave)
const markText = JSON.stringify({ user: 7, revision: 3, digest })
assert.deepEqual(readGameSyncMark(markText, 7), {
  user: 7,
  revision: 3,
  digest,
})
assert.equal(readGameSyncMark(markText, 8), null, "another player's mark")
assert.equal(readGameSyncMark('{bad', 7), null)
assert.equal(readGameSyncMark(null, 7), null)
assert.equal(
  readGameSyncMark(JSON.stringify({ user: 7, revision: 'x', digest }), 7),
  null,
)

// --- The reconcile decision never drops progress silently.
const empty = snapshotGameSave(prom, memoryStorage(), NOW)
const changed = {
  ...promSave,
  data: { ...promSave.data, 'comet-city-academy-slice-v1': '{"day":9}' },
}
const decide = (input: Parameters<typeof chooseGameSync>[0]) =>
  chooseGameSync(input)
assert.equal(
  decide({ local: empty, remote: null, remoteRevision: null, mark: null }),
  'same',
  'nothing anywhere',
)
assert.equal(
  decide({ local: promSave, remote: null, remoteRevision: null, mark: null }),
  'upload',
  'guest progress becomes the first account save',
)
assert.equal(
  decide({ local: empty, remote: promSave, remoteRevision: 0, mark: null }),
  'adopt',
  'a fresh device takes the account save',
)
assert.equal(
  decide({ local: promSave, remote: promSave, remoteRevision: 0, mark: null }),
  'same',
)
assert.equal(
  decide({ local: changed, remote: promSave, remoteRevision: 0, mark: null }),
  'conflict',
  'two devices that never met: the player chooses',
)
const mark = { user: 7, revision: 2, digest }
assert.equal(
  decide({ local: changed, remote: promSave, remoteRevision: 2, mark }),
  'upload',
  'only this device moved on',
)
assert.equal(
  decide({ local: promSave, remote: changed, remoteRevision: 3, mark }),
  'adopt',
  'only the account moved on',
)
assert.equal(
  decide({
    local: changed,
    remote: { ...promSave, data: {} },
    remoteRevision: 3,
    mark,
  }),
  'conflict',
  'both moved on',
)

// --- Account rows: compare-and-swap, tested against an in-memory table.
function memoryTable(): AccountSaveTable & {
  rows: Map<string, AccountSaveRow>
} {
  const rows = new Map<string, AccountSaveRow>()
  const id = (userId: number, gameSlug: string) => userId + '|' + gameSlug
  return {
    rows,
    findUnique: async ({ where }) =>
      rows.get(
        id(where.userId_gameSlug.userId, where.userId_gameSlug.gameSlug),
      ) ?? null,
    create: async ({ data }) => {
      const key = id(data.userId, data.gameSlug)
      if (rows.has(key))
        throw Object.assign(new Error('unique'), { code: 'P2002' })
      rows.set(key, { payload: data.payload, revision: 0, updatedAt: NOW })
    },
    updateMany: async ({ where, data }) => {
      const row = rows.get(id(where.userId, where.gameSlug))
      if (!row || row.revision !== where.revision) return { count: 0 }
      row.payload = data.payload
      row.revision += data.revision.increment
      return { count: 1 }
    },
  }
}
const isRevision = (value: unknown) => isExpectedRevision(value)
assert.ok(isRevision(null) && isRevision(0) && isRevision(12))
assert.ok(!isRevision(-1) && !isRevision(1.5) && !isRevision('1'))
assert.ok(!isRevision(undefined) && !isRevision(Number.MAX_VALUE))

void (async () => {
  const table = memoryTable()
  const slug = gameSaveAccountSlug(prom.slug)
  assert.equal(await readAccountSave(table, 7, slug), null)
  assert.deepEqual(await writeAccountSave(table, 7, slug, 'first', null), {
    ok: true,
    revision: 0,
  })
  assert.deepEqual(
    await writeAccountSave(table, 7, slug, 'second device', null),
    { ok: false, reason: 'conflict' },
    'a second device cannot create over the first',
  )
  assert.deepEqual(await writeAccountSave(table, 7, slug, 'next', 0), {
    ok: true,
    revision: 1,
  })
  assert.deepEqual(
    await writeAccountSave(table, 7, slug, 'stale', 0),
    { ok: false, reason: 'conflict' },
    'a stale revision never overwrites',
  )
  assert.equal((await readAccountSave(table, 7, slug))!.payload, 'next')
  assert.equal(
    await readAccountSave(table, 8, slug),
    null,
    'rows are per player',
  )
  assert.deepEqual(await writeAccountSave(table, 8, slug, 'theirs', null), {
    ok: true,
    revision: 0,
  })
  assert.equal((await readAccountSave(table, 7, slug))!.payload, 'next')
  await assert.rejects(
    writeAccountSave(
      {
        ...table,
        create: async () => {
          throw new Error('database down')
        },
      },
      9,
      slug,
      'x',
      null,
    ),
    /database down/,
    'only a duplicate row is a conflict; other failures surface',
  )

  // Superfamous uses actual replayable City and Legacy journals, not dummy
  // payloads. Exercise the account row, a second device and stale revision.
  const sf = gameSaveBySlug('superfamous')!
  const sfSlug = gameSaveAccountSlug(sf.slug)
  const citySave = sfNewCitySave(432, 2, 1)
  citySave.picks = [sfHandCandidates(sfStarterDeal(432, 2)[0]!)[0]!]
  citySave.draft = {
    round: 1,
    seat: 0,
    allocations: [{ id: 'training', tokens: 1, armor: 0 }],
    investment: {},
    selected: 'training',
    readMode: null,
    readTarget: null,
    readLane: null,
  }
  const legacySave = sfNewLegacySave(432, citySave.picks[0]!)
  legacySave.events.push({
    type: 'command',
    seat: 0,
    command: {
      type: 'seal',
      allocations: [{ id: 'training', tokens: 1, armor: 0 }],
    },
  })
  const cityBefore = sfParseCitySave(JSON.stringify(citySave))
  const legacyBefore = sfParseLegacySave(JSON.stringify(legacySave))
  assert.ok(cityBefore?.game && cityBefore.save.draft)
  assert.ok(legacyBefore?.run.game.match.bids[0])
  const settingsKey = 'kr-superfamous-settings-v1'
  const settings = {
    music: 15,
    effects: 35,
    textSize: 'large',
    reducedMotion: true,
    highContrast: true,
    skin: 'emerald',
    readingPace: 'slow',
  }
  const originalDevice = memoryStorage({
    [SF_CITY_SAVE_KEY]: JSON.stringify(citySave),
    [SF_LEGACY_SAVE_KEY]: JSON.stringify(legacySave),
    [settingsKey]: JSON.stringify(settings),
    'comet-city-academy-slice-v1': 'predecessor',
    token: 'never exported',
  })
  const original = snapshotGameSave(sf, originalDevice, NOW)
  assert.deepEqual(
    Object.keys(original.data).sort(),
    [SF_CITY_SAVE_KEY, SF_LEGACY_SAVE_KEY, settingsKey].sort(),
  )
  assert.equal(
    chooseGameSync({
      local: original,
      remote: null,
      remoteRevision: null,
      mark: null,
    }),
    'upload',
  )
  assert.deepEqual(
    await writeAccountSave(table, 7, sfSlug, JSON.stringify(original), null),
    { ok: true, revision: 0 },
  )
  const row = (await readAccountSave(table, 7, sfSlug))!
  assert.equal(await readAccountSave(table, 8, sfSlug), null)
  const account = parseGameSave(sf, row.payload)
  const secondDevice = memoryStorage({
    'comet-city-academy-slice-v1': 'other predecessor',
    token: 'other token',
  })
  assert.equal(
    chooseGameSync({
      local: snapshotGameSave(sf, secondDevice, NOW),
      remote: account,
      remoteRevision: row.revision,
      mark: null,
    }),
    'adopt',
  )
  restoreGameSave(sf, secondDevice, account)
  assert.deepEqual(
    sfParseCitySave(secondDevice.getItem(SF_CITY_SAVE_KEY)),
    cityBefore,
  )
  assert.deepEqual(
    sfParseLegacySave(secondDevice.getItem(SF_LEGACY_SAVE_KEY)),
    legacyBefore,
  )
  assert.deepEqual(parseSfSettings(secondDevice.getItem(settingsKey)), settings)
  assert.equal(
    secondDevice.getItem('comet-city-academy-slice-v1'),
    'other predecessor',
  )
  assert.equal(secondDevice.getItem('token'), 'other token')
  const sfMark = {
    user: 7,
    revision: row.revision,
    digest: gameSaveDigest(account),
  }
  secondDevice.setItem(settingsKey, JSON.stringify({ ...settings, music: 20 }))
  const newer = snapshotGameSave(sf, secondDevice, NOW)
  assert.deepEqual(
    await writeAccountSave(table, 7, sfSlug, JSON.stringify(newer), 0),
    { ok: true, revision: 1 },
  )
  originalDevice.setItem(
    settingsKey,
    JSON.stringify({ ...settings, effects: 45 }),
  )
  const divergent = snapshotGameSave(sf, originalDevice, NOW)
  assert.equal(
    chooseGameSync({
      local: divergent,
      remote: newer,
      remoteRevision: 1,
      mark: sfMark,
    }),
    'conflict',
  )
  assert.deepEqual(
    await writeAccountSave(table, 7, sfSlug, JSON.stringify(divergent), 0),
    { ok: false, reason: 'conflict' },
  )
  assert.equal(
    (await readAccountSave(table, 7, sfSlug))!.payload,
    JSON.stringify(newer),
  )
  console.log('Superfamous cross-device journals and settings: OK')

  // --- The routes use the shared pieces and the store owns the browser side.
  const read = (path: string) =>
    readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
  for (const method of ['get', 'put']) {
    const route = read('server/api/game-saves/[game].' + method + '.ts')
    assert.match(route, /gameSaveBySlug\(getRouterParam\(event, 'game'\)/)
    assert.match(route, /requireHumanApiUser\(event\)/)
    assert.match(route, /user\.isGuest \|\| user\.id === 10/)
    assert.match(route, /gameSaveAccountSlug\(spec\.slug\)/)
    assert.match(route, /parseGameSave\(spec, /)
    assert.match(route, /'Cache-Control', 'private, no-store'/)
  }
  const put = read('server/api/game-saves/[game].put.ts')
  assert.match(put, /isExpectedRevision\(input\.expectedRevision\)/)
  assert.match(put, /statusCode: 409/)
  const store = read('stores/gameSaveStore.ts')
  assert.match(store, /chooseGameSync\(/)
  assert.match(store, /phase: 'conflict'/)
  assert.match(store, /'\/api\/game-saves\/' \+ spec\.slug/)
  assert.doesNotMatch(
    store,
    /choice === 'conflict'[\s\S]{0,200}restoreGameSave/,
    'a conflict never restores on its own',
  )
  const sfPage = read('pages/play/superfamous.vue')
  assert.ok(
    sfPage.indexOf("await gameSaves.prepare('superfamous')") <
      sfPage.indexOf('store.load(true)'),
  )
  assert.ok(sfPage.includes("gameSaves.watch('superfamous')"))
  assert.ok(sfPage.includes("gameSaves.unwatch('superfamous')"))
  assert.ok(
    read('components/superfamous/superfamous-settings.vue').includes(
      '<kr-save-panel game="superfamous" />',
    ),
  )
  assert.ok(
    read('components/superfamous/superfamous-city-versus.vue').includes(
      'legacyStore.load(true)',
    ),
  )
  const panel = read('components/saves/kr-save-panel.vue')
  assert.match(panel, /saves\.resolve\(props\.game, 'device'\)/)
  assert.match(panel, /saves\.resolve\(props\.game, 'account'\)/)
  assert.doesNotMatch(panel, /localStorage/, 'the store owns storage')

  console.log('Shared game saves verified.')
})()

const memory = gameSaveBySlug('memory-dungeon')!
assert.deepEqual(memory.keys, [
  ...MEMORY_PROGRESS_KEYS,
  questStorageKey('memory-dungeon'),
])
const memoryValues = Object.fromEntries(
  memory.keys.map((key) => [key, JSON.stringify({ key })]),
)
const memoryDevice = memoryStorage({
  ...memoryValues,
  'other-game': 'preserve',
  token: 'private',
})
const memoryEnvelope = snapshotGameSave(memory, memoryDevice, NOW)
const freshMemoryDevice = memoryStorage({ 'other-game': 'preserve' })
assert.equal(
  chooseGameSync({
    local: snapshotGameSave(memory, freshMemoryDevice, NOW),
    remote: memoryEnvelope,
    remoteRevision: 1,
    mark: null,
  }),
  'adopt',
)
restoreGameSave(
  memory,
  freshMemoryDevice,
  parseGameSave(memory, JSON.stringify(memoryEnvelope)),
)
assert.deepEqual(freshMemoryDevice.dump(), {
  'other-game': 'preserve',
  ...memoryValues,
})
assert.equal(
  gameSaveDigest(snapshotGameSave(memory, freshMemoryDevice, NOW)),
  gameSaveDigest(memoryEnvelope),
)
const differentMemoryDevice = memoryStorage({
  [MEMORY_PROGRESS_KEYS[0]]: 'different',
})
assert.equal(
  chooseGameSync({
    local: snapshotGameSave(memory, differentMemoryDevice, NOW),
    remote: memoryEnvelope,
    remoteRevision: 1,
    mark: null,
  }),
  'conflict',
)
const memoryPage = readFileSync('components/pages/memory-dungeon.vue', 'utf8')
assert.ok(
  memoryPage.indexOf("await saves.prepare('memory-dungeon')") <
    memoryPage.lastIndexOf('world.hydrate()'),
)
assert.ok(memoryPage.includes('v-if="!progressReady"'))
assert.ok(memoryPage.includes("saves.watch('memory-dungeon')"))
assert.ok(memoryPage.includes("saves.unwatch('memory-dungeon')"))
assert.ok(
  readFileSync('components/pages/memory-dungeon-launcher.vue', 'utf8').includes(
    '<KrSavePanel game="memory-dungeon" />',
  ),
)

// Zuzu: Shifting Lands (t-054): the journey ledger, every older ledger the
// game still reads, the Homestead workshop, both scrapbooks, presentation and
// quest progress travel together; a second device restores a ledger the
// game's own loader accepts.
{
  const lands = gameSaveBySlug('zuzu-shifting-lands')!
  for (const key of [
    'kr.shiftingLands.journeyLedger.v10',
    'kr.shiftingLands.journeyLedger.v3',
    'kr.shiftingLands.authoredJourney.v2',
    'kr.shiftingLands.homestead.v1',
    'kr.shiftingLands.personalEndings.v1',
    'kr.shiftingLands.sharedEndings.v1',
    'kr.shiftingLands.presentation.v1',
    questStorageKey('zuzu-shifting-lands'),
  ])
    assert.ok(gameSaveOwnsKey(lands, key), key)
  assert.equal(gameSaveOwnsKey(lands, 'kr.playbook.run-reviews.v1'), false)
  assert.equal(
    gameSaveOwnsKey(lands, gameSyncMarkKey('zuzu-shifting-lands')),
    false,
  )
  const journey = stepJourneyLedgerV10(newJourneyLedgerV10(25, ZUZU), {
    type: 'TRAVEL',
    locationId: 'old-well',
  })
  assert.equal(journey.actions.length, 1, 'a journey under way')
  const device = memoryStorage({
    'kr.shiftingLands.journeyLedger.v10': JSON.stringify(journey),
    'kr.shiftingLands.presentation.v1': '{"reducedMotion":true}',
    [questStorageKey('zuzu-shifting-lands')]: '{"version":1}',
    'comet-city-academy-slice-v1': 'not this game',
  })
  const envelope = snapshotGameSave(lands, device, NOW)
  assert.deepEqual(Object.keys(envelope.data).sort(), [
    'kr-quests:zuzu-shifting-lands',
    'kr.shiftingLands.journeyLedger.v10',
    'kr.shiftingLands.presentation.v1',
  ])
  const other = memoryStorage({ 'comet-city-academy-slice-v1': 'keep' })
  assert.equal(
    chooseGameSync({
      local: snapshotGameSave(lands, other, NOW),
      remote: envelope,
      remoteRevision: 0,
      mark: null,
    }),
    'adopt',
  )
  restoreGameSave(lands, other, parseGameSave(lands, JSON.stringify(envelope)))
  const carried = restoreJourneyLedgerV10(
    JSON.parse(other.getItem('kr.shiftingLands.journeyLedger.v10')!),
  )
  assert.deepEqual(carried, journey)
  assert.equal(other.getItem('comet-city-academy-slice-v1'), 'keep')

  const page = readFileSync('pages/play/zuzu-shifting-lands.vue', 'utf8')
  assert.ok(
    page.indexOf("await gameSaves.prepare('zuzu-shifting-lands')") <
      page.indexOf('game.initialize()'),
  )
  assert.ok(
    page.indexOf("await gameSaves.prepare('zuzu-shifting-lands')") <
      page.indexOf('progressReady.value = true'),
  )
  assert.match(page, /v-if="!progressReady"/)
  assert.ok(page.includes("gameSaves.watch('zuzu-shifting-lands')"))
  assert.ok(page.includes("gameSaves.unwatch('zuzu-shifting-lands')"))
  assert.ok(
    readFileSync(
      'components/shifting-lands-journey-board.vue',
      'utf8',
    ).includes('<kr-save-panel game="zuzu-shifting-lands" />'),
  )
  console.log('Zuzu: Shifting Lands shared save: OK')
}

// --- Shifting Desks (Downward Mobility) shares its save (shifting-desks/t-060).
{
  const desks = gameSaveBySlug('shifting-desks')!
  assert.ok(desks, 'Shifting Desks registers its save')
  const deskOwners =
    readFileSync('stores/shiftingDesksStore.ts', 'utf8') +
    readFileSync('utils/shiftingDesks/preferences.ts', 'utf8') +
    readFileSync('utils/shiftingDesks/artStyles.ts', 'utf8')
  for (const key of desks.keys)
    assert.ok(
      key === questStorageKey('shifting-desks') ||
        deskOwners.includes("'" + key + "'"),
      key + ' is a key the game really writes',
    )
  for (const key of deskOwners.match(/'shifting-desks-[a-z-]+-v\d+'/g) ?? [])
    assert.ok(
      gameSaveOwnsKey(desks, key.slice(1, -1)),
      key + ' travels with the shared save',
    )
  const deskDevice = memoryStorage({
    'shifting-desks-run-v1': '{"version":6}',
    'shifting-desks-endings-v1': '["whistleblower"]',
    'shifting-desks-rewards-v1': '{"runs":[]}',
    'shifting-desks-settings-v1': '{"textSize":"large"}',
    [questStorageKey('shifting-desks')]: '{"version":1}',
    'kr.shiftingLands.homestead.v1': 'another game',
  })
  const deskSave = snapshotGameSave(desks, deskDevice, NOW)
  assert.equal(Object.keys(deskSave.data).length, 5)
  assert.equal(deskSave.data['kr.shiftingLands.homestead.v1'], undefined)
  const deskOther = memoryStorage({
    'shifting-desks-run-v1': '{"version":6,"other":true}',
    'shifting-desks-envelope-opened-v1': 'stale-seed',
  })
  restoreGameSave(
    desks,
    deskOther,
    parseGameSave(desks, JSON.stringify(deskSave)),
  )
  assert.deepEqual(deskOther.dump(), deskSave.data)
  const deskPage = readFileSync('pages/play/shifting-desks.vue', 'utf8')
  assert.ok(
    deskPage.indexOf("await gameSaves.prepare('shifting-desks')") <
      deskPage.indexOf('store.load()'),
  )
  assert.ok(
    deskPage.indexOf("await gameSaves.prepare('shifting-desks')") <
      deskPage.indexOf('loadArtStylePreference()'),
    'the art edition comes back with the save',
  )
  assert.ok(deskPage.includes("gameSaves.watch('shifting-desks')"))
  assert.ok(deskPage.includes("gameSaves.unwatch('shifting-desks')"))
  assert.ok(
    readFileSync(
      'components/shifting-desks/shifting-desks-settings.vue',
      'utf8',
    ).includes('<kr-save-panel game="shifting-desks" />'),
  )
}

// --- Emperor of Dust (t-076): every progress key, and a finished reign fits.
{
  const eod = gameSaveBySlug('emperor-of-dust')!
  assert.deepEqual(eod.keys, [
    ...EMPEROR_STORAGE_KEYS,
    questStorageKey('emperor-of-dust'),
  ])
  assert.equal(EOD_SLOT_COUNT, EOD_SAVES_SLOT_COUNT, 'every Chronicle slot')
  for (const key of [
    'kr-emperor-of-dust-fortress-auto-v3',
    'kr-emperor-of-dust-fortress-slot-0-v3',
    'kr-emperor-of-dust-fortress-slot-2-v3',
    'kr-emperor-of-dust-codex-v1',
    'kr-emperor-of-dust-relic-vault-v1',
    'kr-emperor-of-dust-legacy-v1',
    'kr-emperor-of-dust-scrapbook-v1',
    'kr-emperor-of-dust-intro-seen-v1',
    'kr-emperor-of-dust-text-speed',
    'kr-emperor-of-dust-reading-v1',
  ])
    assert.ok(gameSaveOwnsKey(eod, key), key)
  assert.equal(
    gameSaveOwnsKey(eod, 'kr-emperor-of-dust-fortress-slot-3-v3'),
    false,
  )
  const store = readFileSync('stores/emperorFortressStore.ts', 'utf8')
  assert.doesNotMatch(
    store,
    /'kr-emperor-of-dust-/,
    'the store takes every key from storageKeys.ts, so none escapes the save',
  )

  // Play a whole 50-day reign: hear each petition, send parties, end days.
  let run = createEodRun(7)
  let book = newEodBook(run)
  while (!eodIsOver(run)) {
    for (const audience of eodAudiencesToday(run)) {
      let beat: string | undefined
      for (let step = 0; step < 6; step++) {
        if (run.audiencesHeard.includes(audience.id)) break
        const options = beat
          ? (audience.beats?.find((entry) => entry.id === beat)?.options ?? [])
          : audience.options
        const pick = options.find(
          (option) =>
            eodOptionVisible(run, option) &&
            eodOptionBlockers(run, option).length === 0,
        )
        if (!pick) break
        const result = chooseEodOption(run, audience.id, pick.id)
        run = result.run
        beat = result.next
        if (!beat) break
      }
    }
    const busy = new Set(run.active.flatMap((quest) => quest.party))
    for (const entry of run.board) {
      const quest = eodQuestDef(entry.questId)
      const free = run.roster
        .filter(
          (state) => !state.dead && !state.departed && !busy.has(state.id),
        )
        .map((state) => state.id)
      if (!quest || free.length < quest.party.min) continue
      try {
        run = assignEodQuest(run, entry.questId, free.slice(0, quest.party.min))
        free.slice(0, quest.party.min).forEach((id) => busy.add(id))
      } catch {
        // Requirements this simple policy does not meet.
      }
    }
    book = updateEodCurrent(book, run)
    run = finishEodDay(run).run
    book = recordEodDawn(book, run)
  }
  const finished = encodeEodBook(book)
  assert.ok(finished.length > DEFAULT_GAME_SAVE_BYTES / 8, 'a real reign')
  // The worst case: the autosave and all three slots each hold that reign.
  const full = memoryStorage({
    [EOD_AUTO_KEY]: finished,
    ...Object.fromEntries(
      Array.from({ length: EOD_SLOT_COUNT }, (_, slot) => [
        eodSlotKey(slot),
        encodeEodSlot('Day 51', book, NOW),
      ]),
    ),
    [questStorageKey('emperor-of-dust')]: '{"version":1}',
    'kr-emperor-of-dust-intro-seen-v1': '1',
  })
  const envelope = snapshotGameSave(eod, full, NOW)
  assert.ok(
    JSON.stringify(envelope).length > DEFAULT_GAME_SAVE_BYTES,
    'four finished reigns outgrow the default limit',
  )
  const parsed = parseGameSave(eod, JSON.stringify(envelope))
  const device = memoryStorage({ 'kr-emperor-of-dust-codex-v1': 'stale' })
  restoreGameSave(eod, device, parsed)
  assert.equal(device.getItem('kr-emperor-of-dust-codex-v1'), null)
  assert.equal(decodeEodBook(device.getItem(EOD_AUTO_KEY))?.current.day, 51)
  assert.equal(
    decodeEodSlot(device.getItem(eodSlotKey(2)))?.book.current.day,
    51,
  )

  const page = readFileSync('pages/play/emperor-of-dust.vue', 'utf8')
  assert.ok(
    page.indexOf("await gameSaves.prepare('emperor-of-dust')") <
      page.indexOf('court.load()'),
    'the account is read before the fortress loads',
  )
  assert.ok(page.includes("gameSaves.watch('emperor-of-dust')"))
  assert.ok(page.includes("gameSaves.unwatch('emperor-of-dust')"))
  assert.ok(
    readFileSync('components/EmperorFortressPreferences.vue', 'utf8').includes(
      '<kr-save-panel game="emperor-of-dust"',
    ),
  )
  assert.ok(
    readFileSync('components/EmperorFortressSplash.vue', 'utf8').includes(
      '<kr-save-panel\n        v-if="saveConflict"',
    ),
    'a conflict is put to the player on the front screen',
  )
  console.log('Emperor of Dust shared save: OK')
}
