import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sanitizeSaves, withSave } from '../arcade/saves'
import {
  CABINET_PREFERENCE_FIELDS,
  MASTERY_GAMES,
  SHOWDOWN_PREFS_KEY,
  RAINBOW_LOOK_KEY,
  CAMPAIGN_CLOUD_KEYS,
  masteryCloudKey,
  campaignKeysFor,
  cabinetPreferenceKey,
  cabinetPreferenceField,
  isCampaignCloudKey,
} from '../arcade/campaignCloudKeys'
import { readCabinetPreference } from '../arcade/cabinetPreferences'
import { HALL_GAMES, HALL_PREVIEW_GAMES } from '../arcade/games'
import { isArcadeCloudKey } from '../../server/utils/arcadeSaveCodec'
import {
  CHESSWEEPER_KEYS,
  CHESSWEEPER_PROFILE,
  CHESSWEEPER_CAMPAIGN,
} from '../chessweeper/accountSave'
import { parseArcadeCloudSave } from '../../server/utils/arcadeSaveCodec'
import {
  CampaignSlotCloud,
  type SlotCopy,
} from '../../stores/helpers/campaignSlotCloud'
import {
  RAINBOW_SAVE_GAME,
  RAINBOW_SLOT_COUNT,
  eraseRainbowSlot,
  rainbowSlotKey,
  rainbowSlotSaveFits,
  rainbowSlotSummary,
} from '../arcade/games/rainbowSaveSlots'

assert.equal(RAINBOW_SLOT_COUNT, 3)
assert.equal(rainbowSlotKey(0), RAINBOW_SAVE_GAME)
assert.equal(rainbowSlotKey(1), `${RAINBOW_SAVE_GAME}-s2`)
assert.equal(rainbowSlotKey(2), `${RAINBOW_SAVE_GAME}-s3`)
assert.equal(rainbowSlotKey(-1), null)
assert.equal(rainbowSlotKey(3), null)
assert.equal(rainbowSlotKey(0.5), null)
for (let index = 0; index < 3; index++)
  assert.ok(rainbowSlotKey(index)!.length <= 40)

const flight = {
  v: 1,
  checkpoint: { act: 4, frame: 1500 },
  medals: { 1: 'gold', 2: 'bronze' },
}
const original = sanitizeSaves({ [RAINBOW_SAVE_GAME]: flight })
assert.deepEqual(original[RAINBOW_SAVE_GAME], flight)
assert.equal(original[rainbowSlotKey(1)!], undefined)
const second = withSave(original, rainbowSlotKey(1)!, {
  ...flight,
  checkpoint: { act: 7, frame: 300 },
})
const third = withSave(second, rainbowSlotKey(2)!, {
  ...flight,
  checkpoint: { act: 2, frame: 0 },
})
const cleared = withSave(third, rainbowSlotKey(1)!, null)
assert.deepEqual(cleared[RAINBOW_SAVE_GAME], flight)
assert.equal(cleared[rainbowSlotKey(1)!], undefined)
const oversized = { payload: 'x'.repeat(9_000) }
assert.equal(
  withSave(third, rainbowSlotKey(1)!, oversized),
  third,
  'a rejected oversized checkpoint cannot overwrite another slot',
)
assert.equal((cleared[rainbowSlotKey(2)!] as typeof flight).checkpoint.act, 2)
assert.equal(rainbowSlotSummary(null), 'New flight')
assert.equal(rainbowSlotSummary(flight), 'Act 4 · 2 medals')
for (const invalid of [
  { checkpoint: { act: 0, frame: 0 }, medals: {} },
  { checkpoint: { act: 13, frame: 0 }, medals: {} },
  { checkpoint: { act: NaN, frame: 0 }, medals: {} },
  { checkpoint: null, medals: {} },
  { checkpoint: {}, medals: {} },
]) {
  assert.equal(
    rainbowSlotSummary(invalid as Parameters<typeof rainbowSlotSummary>[0]),
    'Flight needs recovery',
    'a damaged checkpoint must not crash the save picker or show a false Act',
  )
}
assert.equal(
  rainbowSlotSummary({
    checkpoint: { act: 3, frame: 0 },
    medals: null,
  } as unknown as Parameters<typeof rainbowSlotSummary>[0]),
  'Act 3 · 0 medals',
)
assert.equal(
  rainbowSlotSummary({ checkpoint: { act: 3, frame: 0 }, medals: [] }),
  'Act 3 · 0 medals',
)
assert.equal(rainbowSlotSaveFits(flight), true)
assert.equal(rainbowSlotSaveFits({ payload: 'x'.repeat(9_000) }), false)
assert.equal(
  rainbowSlotSaveFits({
    toJSON: () => {
      throw Error()
    },
  }),
  false,
)

// Erasing a slot's flight log (t-044) clears only that slot's checkpoint and Hangar.
{
  const keys = [0, 1, 2].map((slot) => rainbowSlotKey(slot)!)
  const saves = {
    [keys[0]!]: { checkpoint: { act: 4 } },
    [keys[1]!]: { checkpoint: { act: 7 } },
    'save-the-plumber': { level: 3 },
  }
  const hangars = ['h0', 'h1', 'h2']
  const erased = eraseRainbowSlot(saves, hangars, 1, () => 'fresh')
  assert.deepEqual(erased.saves, {
    [keys[0]!]: { checkpoint: { act: 4 } },
    'save-the-plumber': { level: 3 },
  })
  assert.deepEqual(erased.hangars, ['h0', 'fresh', 'h2'])
  assert.deepEqual(hangars, ['h0', 'h1', 'h2'], 'the input is not mutated')
  assert.ok(keys[1]! in saves, 'the input record still holds slot 2')
  const empty = eraseRainbowSlot(saves, hangars, 2, () => 'fresh')
  assert.deepEqual(empty.saves, saves, 'an empty slot erases to itself')
  const bad = eraseRainbowSlot(saves, hangars, 5, () => 'fresh')
  assert.deepEqual(bad.saves, saves)
  assert.deepEqual(bad.hangars, hangars, 'no slot outside the three')
}

const root = new URL('../../', import.meta.url)
const store = readFileSync(new URL('stores/arcadeStore.ts', root), 'utf8')
const page = readFileSync(
  new URL('pages/play/rainbow-bullet-hell-space-princess.vue', root),
  'utf8',
)
assert.match(
  store,
  /game === RAINBOW_SAVE_GAME\s+\? rainbowSlotKey\(rainbowSlot\.value\)/,
)
assert.match(store, /rainbowSlot: rainbowSlot\.value/)
assert.match(page, /aria-label="Campaign save slots"/)
assert.match(
  page,
  /cabinetMounted\.value = false\s+await nextTick\(\)\s+arcadeStore\.setRainbowSlot/,
)
assert.match(page, /:key="rainbowSlot"/)
// The page asks twice before erasing and remounts the cabinet around it, as a slot switch does.
assert.match(
  page,
  /if \(!eraseArmed\.value\) \{\s+eraseArmed\.value = true\s+return\s+\}/,
)
assert.match(
  page,
  /cabinetMounted\.value = false\s+await nextTick\(\)\s+arcadeStore\.eraseRainbowFlightLog\(\)/,
)
assert.match(store, /function eraseRainbowFlightLog\(\)/)
console.log(
  'rainbow save slots: legacy slot kept, three isolated records, safe cabinet switch',
)

async function verifyPreferences() {
  const keys = MASTERY_GAMES.flatMap((game) =>
    CABINET_PREFERENCE_FIELDS.map((field) =>
      cabinetPreferenceKey(game, field)!,
    ),
  )
  assert.equal(new Set(keys).size, keys.length)
  for (const key of keys) {
    assert.ok(key.length <= 40 && isCampaignCloudKey(key))
    assert.ok(cabinetPreferenceField(key))
  }
  assert.equal(cabinetPreferenceKey('not-a-cabinet', 'style'), null)
  assert.equal(cabinetPreferenceField('ps-not-a-cabinet'), null)
  assert.equal(readCabinetPreference('style', { v: 1, value: 'invalid' }), null)
  assert.equal(readCabinetPreference('opening', { v: 1, value: false }), null)
  const difficulty = cabinetPreferenceKey('quilt-quest', 'difficulty')!
  const style = cabinetPreferenceKey('quilt-quest', 'style')!
  const opening = cabinetPreferenceKey('quilt-quest', 'opening')!
  assert.deepEqual(
    await parseArcadeCloudSave(difficulty, { v: 1, value: 'hard' }),
    { v: 1, value: 'hard' },
  )
  assert.deepEqual(await parseArcadeCloudSave(style, { v: 1, value: null }), {
    v: 1,
    value: null,
  })
  assert.equal(
    await parseArcadeCloudSave(opening, { v: 1, value: 'true' }),
    null,
  )
  const showdown = {
    v: 1,
    renderStyle: 'pixel',
    easySpecials: true,
    mode: 'arcade',
    cpuLevel: 'hard',
    fighters: ['zuzu', 'coyote-vagrant'],
    dummy: 'block',
    infiniteMeter: false,
    infiniteHealth: true,
  }
  assert.ok(campaignKeysFor('zuzu-showdown').includes(SHOWDOWN_PREFS_KEY))
  assert.deepEqual(
    await parseArcadeCloudSave(SHOWDOWN_PREFS_KEY, {
      ...showdown,
      muted: true,
    }),
    showdown,
  )
  assert.equal(
    await parseArcadeCloudSave(SHOWDOWN_PREFS_KEY, {
      ...showdown,
      fighters: ['unknown', 'zuzu'],
    }),
    null,
  )
  assert.equal(
    await parseArcadeCloudSave(SHOWDOWN_PREFS_KEY, {
      ...showdown,
      cpuLevel: 'invalid',
    }),
    null,
  )
  assert.deepEqual(campaignKeysFor('chessweeper-triple'), CHESSWEEPER_KEYS)
  const classicProfile = {
    v: 1,
    records: {},
    endings: ['sugar:mate'],
    achievements: ['first'],
    visited: ['sugar'],
    runs: 1,
    history: [],
  }
  assert.deepEqual(
    await parseArcadeCloudSave(CHESSWEEPER_PROFILE, {
      ...classicProfile,
      achievements: ['first', 'bogus'],
      settings: { sound: false },
    }),
    classicProfile,
  )
  assert.equal(await parseArcadeCloudSave(CHESSWEEPER_PROFILE, { v: 2 }), null)
  const classicCampaign = {
    v: 1,
    worlds: {
      sugar: { chapter: 2, cleared: false, mastery: 3, pact: 1, best: 500 },
    },
  }
  assert.deepEqual(
    await parseArcadeCloudSave(CHESSWEEPER_CAMPAIGN, classicCampaign),
    classicCampaign,
  )
  assert.equal(
    await parseArcadeCloudSave('chessweeper-run-sugar', {
      version: 1,
      savedAt: 1,
      state: {},
    }),
    null,
  )
  assert.equal(await parseArcadeCloudSave('chessweeper-run-unknown', {}), null)
  const board = Array(128).fill('.')
  board[4] = 'k'
  board[116] = 'K'
  const squares = Array.from({ length: 128 }, (_, i) => i).filter(
    (i) => !(i & 0x88),
  )
  const classicRun = {
    version: 1,
    savedAt: 100,
    state: {
      seed: 0xffffffff,
      rngState: 123,
      turns: 2,
      score: -10,
      humanActions: 1,
      dashCooldown: 0,
      sugar: 0,
      freeze: 0,
      multiplier: 1,
      wager: 0,
      wagerTicks: 0,
      dashArmed: false,
      dashReady: true,
      lastStandUsed: false,
      firstProbeUsed: false,
      chess: { b: board, t: 1, c: 0, ep: -1, half: 1, full: 2 },
      mines: { $set: [32] },
      shown: { $set: [0] },
      flags: { $set: [] },
      exploded: { $set: [] },
      counts: Object.fromEntries(squares.map((i) => [i, 0])),
      hp: { '1': 3, '-1': 3 },
      discs: Array.from({ length: 4 }, (_, i) => ({
        id: i + 1,
        x: i,
        y: 2,
        dx: 1,
        dy: -1,
        active: i < 2,
      })),
      mode: 'move',
      selected: -1,
      protectedAt: -1,
      promotion: null,
      last: null,
      busy: false,
      over: false,
      ended: '',
      feed: ['Ready'],
    },
  }
  assert.deepEqual(
    await parseArcadeCloudSave('chessweeper-run-sugar', classicRun),
    classicRun,
  )
  assert.equal(
    await parseArcadeCloudSave('chessweeper-run-sugar', {
      ...classicRun,
      state: { ...classicRun.state, mines: { $set: [8] } },
    }),
    null,
  )
  assert.ok(campaignKeysFor(RAINBOW_SAVE_GAME).includes(RAINBOW_LOOK_KEY))
  assert.deepEqual(
    await parseArcadeCloudSave(RAINBOW_LOOK_KEY, { v: 1, value: 'classic' }),
    { v: 1, value: 'classic' },
  )
  assert.equal(
    await parseArcadeCloudSave(RAINBOW_LOOK_KEY, { v: 1, value: 'unknown' }),
    null,
  )
  // Every cabinet on the actual hall shelf has an explicit progress policy.
  // The fixed account allowlist and runtime registry must not drift apart.
  const catalog = [...HALL_GAMES, ...HALL_PREVIEW_GAMES].map((game) => game.slug)
  assert.equal(new Set(catalog).size, catalog.length)
  assert.deepEqual([...catalog].sort(), [...MASTERY_GAMES].sort())
  assert.equal(new Set(CAMPAIGN_CLOUD_KEYS).size, CAMPAIGN_CLOUD_KEYS.length)
  const scoreOnly = new Set([
    'kind-pinball',
    'zuzu-pinball',
    'crate-stack-shuffle',
    'lamp-lighter-run',
    'dune-digger-dash',
  ])
  for (const game of catalog) {
    const masteryKey = masteryCloudKey(game)!
    assert.ok(isArcadeCloudKey(masteryKey), game + ': mastery')
    for (const field of CABINET_PREFERENCE_FIELDS)
      assert.ok(isArcadeCloudKey(cabinetPreferenceKey(game, field)!), game + ': ' + field)
    if (game === 'save-the-plumber' || game === 'superkate-spectrum') {
      assert.ok(isArcadeCloudKey(game), game + ': special account save')
    } else if (!scoreOnly.has(game)) {
      const keys = campaignKeysFor(game)
      assert.ok(keys.length > 0, game + ': native progress')
      assert.ok(keys.every(isArcadeCloudKey), game + ': account allowlist')
    } else assert.deepEqual(campaignKeysFor(game), [])
  }
  const remote = new Map<string, SlotCopy>()
  let tick = 1000
  const device = () => {
    const cache = new Map<string, unknown>()
    return new CampaignSlotCloud({
      read: (owner, key) => cache.get(owner + ':' + key),
      write: (owner, key, copy) => {
        cache.set(owner + ':' + key, copy)
      },
      get: async (token, key) => remote.get(token + ':' + key) ?? null,
      put: async (token, key, save, revision) => {
        const id = token + ':' + key
        assert.equal(revision, remote.get(id)?.revision ?? null)
        const copy = {
          save,
          revision: (revision ?? 0) + 1,
          updatedAt: new Date(++tick).toISOString(),
        }
        remote.set(id, copy)
        return copy
      },
      changed: () => {},
      now: () => ++tick,
    })
  }
  const first = device(),
    second = device()
  first.select('alice')
  first.record('alice', 'alice', difficulty, { v: 1, value: 'hard' })
  await first.sync('alice', 'alice', difficulty)
  first.record('alice', 'alice', opening, { v: 1, value: true })
  await first.sync('alice', 'alice', opening)
  second.select('alice')
  second.record('alice', 'alice', style, { v: 1, value: 'hd' })
  await second.sync('alice', 'alice', style)
  await second.sync('alice', 'alice', difficulty)
  await second.sync('alice', 'alice', opening)
  assert.deepEqual(second.load('alice', difficulty), { v: 1, value: 'hard' })
  assert.deepEqual(second.load('alice', opening), { v: 1, value: true })
  await first.sync('alice', 'alice', style)
  assert.deepEqual(first.load('alice', style), { v: 1, value: 'hd' })
  first.record('alice', 'alice', SHOWDOWN_PREFS_KEY, showdown)
  await first.sync('alice', 'alice', SHOWDOWN_PREFS_KEY)
  await second.sync('alice', 'alice', SHOWDOWN_PREFS_KEY)
  assert.deepEqual(second.load('alice', SHOWDOWN_PREFS_KEY), showdown)
  first.record('alice', 'alice', CHESSWEEPER_PROFILE, classicProfile)
  first.record('alice', 'alice', CHESSWEEPER_CAMPAIGN, classicCampaign)
  await first.sync('alice', 'alice', CHESSWEEPER_PROFILE)
  await first.sync('alice', 'alice', CHESSWEEPER_CAMPAIGN)
  await second.sync('alice', 'alice', CHESSWEEPER_PROFILE)
  await second.sync('alice', 'alice', CHESSWEEPER_CAMPAIGN)
  assert.deepEqual(second.load('alice', CHESSWEEPER_PROFILE), classicProfile)
  assert.deepEqual(second.load('alice', CHESSWEEPER_CAMPAIGN), classicCampaign)
  first.record('alice', 'alice', 'chessweeper-run-sugar', classicRun)
  await first.sync('alice', 'alice', 'chessweeper-run-sugar')
  await second.sync('alice', 'alice', 'chessweeper-run-sugar')
  assert.deepEqual(second.load('alice', 'chessweeper-run-sugar'), classicRun)
  assert.equal(second.load('alice', 'chessweeper-run-ashen'), undefined)
  second.record('alice', null, CHESSWEEPER_PROFILE, {
    ...classicProfile,
    endings: ['ashen:arena'],
    achievements: ['winner'],
    visited: ['ashen'],
  })
  await second.sync('alice', 'alice', CHESSWEEPER_PROFILE)
  await first.sync('alice', 'alice', CHESSWEEPER_PROFILE)
  assert.deepEqual(
    (first.load('alice', CHESSWEEPER_PROFILE) as typeof classicProfile).endings,
    ['ashen:arena', 'sugar:mate'],
  )
  second.record('alice', 'alice', 'chessweeper-run-sugar', null)
  await second.sync('alice', 'alice', 'chessweeper-run-sugar')
  await first.sync('alice', 'alice', 'chessweeper-run-sugar')
  assert.equal(first.load('alice', 'chessweeper-run-sugar'), undefined)
  first.record('alice', 'alice', RAINBOW_LOOK_KEY, { v: 1, value: 'classic' })
  await first.sync('alice', 'alice', RAINBOW_LOOK_KEY)
  await second.sync('alice', 'alice', RAINBOW_LOOK_KEY)
  assert.deepEqual(second.load('alice', RAINBOW_LOOK_KEY), { v: 1, value: 'classic' })
  second.select('bob')
  await second.sync('bob', 'bob', RAINBOW_LOOK_KEY)
  assert.equal(second.load('bob', RAINBOW_LOOK_KEY), undefined)
  await second.sync('bob', 'bob', CHESSWEEPER_PROFILE)
  assert.equal(second.load('bob', CHESSWEEPER_PROFILE), undefined)
  await second.sync('bob', 'bob', SHOWDOWN_PREFS_KEY)
  assert.equal(second.load('bob', SHOWDOWN_PREFS_KEY), undefined)
  await second.sync('bob', 'bob', style)
  assert.equal(second.load('bob', style), undefined)
  second.select('alice')
  assert.deepEqual(second.load('alice', style), { v: 1, value: 'hd' })
  second.record('alice', 'alice', style, { v: 1, value: null })
  await second.sync('alice', 'alice', style)
  await first.sync('alice', 'alice', style)
  assert.deepEqual(first.load('alice', style), { v: 1, value: null })
  console.log(
    'Arcade preferences: allowlisted independent records, two-device restoration and account isolation',
  )
}
void verifyPreferences().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
