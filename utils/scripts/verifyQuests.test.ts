import {
  deepheartOnlineOutcome,
  deepheartOnlineQuestCredit,
} from '../deepheart/onlineQuestOutcome'
import {
  emptyVersusDelta,
  versusProgress,
  versusQuestMetrics,
} from '../deepheart/versusProgress'
import { DEEPHEART_CURRENT_COMPETITIVE_RULES as deepheartRules } from '../deepheart/deckbuilding/competitiveDelve'
import { DEEPHEART_QUESTS } from '../quests/books/deepheart'
import { ZUZU } from '../shiftingLands/characters'
import { journeyQuestMetrics } from '../shiftingLands/journeyQuests'
import {
  newJourneyLedgerV10,
  restoreJourneyLedgerV10,
  stepJourneyLedgerV10,
} from '../shiftingLands/saveLedgerV10'
import type { JourneyActionV9 } from '../shiftingLands/saveLedgerV9'
import { createMatch } from '../multiplayer/match'
// Shared daily, weekly and evergreen quests: utils/quests.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  claimQuest,
  emptyQuestState,
  msUntilQuestReset,
  offeredQuests,
  questBoard,
  questBookProblems,
  questDayKey,
  questWeekKey,
  readQuestState,
  recordQuestMetric,
  recordEvergreenReceipt,
  rollQuestState,
} from '../quests/engine'
import {
  QUEST_BOOKS,
  questBookBySlug,
  questStorageKey,
} from '../quests/registry'
import type { QuestBook } from '../quests/types'
import {
  readPlumberFile,
  reconcilePlumberSaves,
  validPlumberCloudSave,
} from '../arcade/games/savePlumberSave'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput } from '../arcade/types'
import {
  createVoyageBackup,
  parseVoyageBackup,
} from '../gameOfCaptains/voyageBackup'

// --- Every registered book is well formed and offers all three cadences.
assert.ok(Object.keys(QUEST_BOOKS).length >= 2)
for (const book of Object.values(QUEST_BOOKS)) {
  assert.deepEqual(questBookProblems(book), [], book.game)
  assert.equal(questBookBySlug(book.game), book)
  assert.ok(book.daily.length > 3, book.game + ' rotates its dailies')
  assert.ok(book.weekly.length > 3, book.game + ' rotates its weeklies')
  assert.ok(book.evergreen.length >= 5)
}
assert.equal(questBookBySlug('constructor'), null)
assert.equal(
  questBookBySlug('kr-arcade'),
  null,
  'arcade cabinets are out of scope',
)
assert.equal(
  questStorageKey('comet-city-academy'),
  'kr-quests:comet-city-academy',
)
assert.deepEqual(
  questBookProblems({
    game: 'x',
    title: 'X',
    daily: [
      {
        id: 'a',
        title: 'A',
        description: 'd',
        metric: 'm',
        target: 0,
        stars: 1,
      },
      {
        id: 'a',
        title: 'A',
        description: 'd',
        metric: 'm',
        target: 1,
        stars: 0,
      },
    ],
    weekly: [],
    evergreen: [],
  }),
  [
    'a has no reachable target',
    'duplicate id a',
    'a awards no stars',
    'daily pool is smaller than the number offered',
    'weekly pool is smaller than the number offered',
    'no evergreen quests',
  ],
)

// --- Days and weeks turn over at midnight Pacific, weeks on Monday.
const at = (iso: string) => new Date(iso)
// 2026-12-01 23:59 PST is 2026-12-02 07:59 UTC.
assert.equal(questDayKey(at('2026-12-02T07:59:59Z')), '2026-12-01')
assert.equal(questDayKey(at('2026-12-02T08:00:00Z')), '2026-12-02')
// Summer: PDT is UTC-7.
assert.equal(questDayKey(at('2026-07-01T06:59:59Z')), '2026-06-30')
assert.equal(questDayKey(at('2026-07-01T07:00:00Z')), '2026-07-01')
// Monday 2026-11-30 starts a week; Sunday 2026-12-06 ends it.
assert.equal(questWeekKey(at('2026-11-30T08:00:00Z')), 'W-2026-11-30')
assert.equal(questWeekKey(at('2026-12-02T20:00:00Z')), 'W-2026-11-30')
assert.equal(questWeekKey(at('2026-12-07T07:59:59Z')), 'W-2026-11-30')
assert.equal(questWeekKey(at('2026-12-07T08:00:00Z')), 'W-2026-12-07')
assert.equal(questWeekKey(at('2027-01-01T20:00:00Z')), 'W-2026-12-28')
assert.equal(msUntilQuestReset('daily', at('2026-12-02T07:59:59Z')), 1000)
assert.equal(msUntilQuestReset('daily', at('2026-12-02T08:00:00Z')), 86_400_000)
// Wednesday noon Pacific: 12h to midnight plus four more days to Monday.
assert.equal(
  msUntilQuestReset('weekly', at('2026-12-02T20:00:00Z')),
  (12 * 3600 + 4 * 86_400) * 1000,
)
assert.equal(
  msUntilQuestReset('evergreen', at('2026-12-02T20:00:00Z')),
  Infinity,
)

// --- The offer is the same everywhere for a day and changes across days.
const prom = questBookBySlug('comet-city-academy')!
const noon = at('2026-12-02T20:00:00Z')
const today = offeredQuests(prom, 'daily', noon)
assert.equal(today.length, 3)
assert.equal(new Set(today.map((quest) => quest.id)).size, 3)
assert.deepEqual(
  offeredQuests(prom, 'daily', at('2026-12-02T09:00:00Z')),
  today,
)
assert.deepEqual(offeredQuests(prom, 'evergreen', noon), [...prom.evergreen])
const offers = new Set<string>()
const seen = new Set<string>()
for (let day = 0; day < 28; day++) {
  const picks = offeredQuests(
    prom,
    'daily',
    new Date(noon.getTime() + day * 86_400_000),
  )
  offers.add(picks.map((quest) => quest.id).join(','))
  for (const quest of picks) seen.add(quest.id)
}
assert.ok(offers.size > 5, 'the daily offer rotates')
assert.equal(
  seen.size,
  prom.daily.length,
  'every daily quest comes up in a month',
)
assert.equal(offeredQuests(prom, 'weekly', noon).length, 3)

// --- Recording counts once for the day, the week and for good.
const book: QuestBook = {
  game: 'test-game',
  title: 'Test',
  daily: [
    {
      id: 'd1',
      title: 'D1',
      description: 'x',
      metric: 'win',
      target: 2,
      stars: 1,
    },
    {
      id: 'd2',
      title: 'D2',
      description: 'x',
      metric: 'play',
      target: 1,
      stars: 1,
    },
    {
      id: 'd3',
      title: 'D3',
      description: 'x',
      metric: 'win',
      target: 1,
      stars: 2,
    },
  ],
  weekly: [
    {
      id: 'w1',
      title: 'W1',
      description: 'x',
      metric: 'win',
      target: 3,
      stars: 3,
    },
    {
      id: 'w2',
      title: 'W2',
      description: 'x',
      metric: 'play',
      target: 2,
      stars: 3,
    },
    {
      id: 'w3',
      title: 'W3',
      description: 'x',
      metric: 'boss',
      target: 1,
      stars: 3,
    },
  ],
  evergreen: [
    {
      id: 'e1',
      title: 'E1',
      description: 'x',
      metric: 'win',
      target: 4,
      stars: 5,
    },
  ],
}
assert.deepEqual(questBookProblems(book), [])
let state = emptyQuestState(noon)
assert.equal(recordQuestMetric(state, 'win', 0, noon), state)
assert.equal(recordQuestMetric(state, 'win', -3, noon), state)
assert.equal(recordQuestMetric(state, '', 1, noon), state)
assert.equal(recordQuestMetric(state, 'win', Number.NaN, noon), state)
state = recordQuestMetric(state, 'win', 1, noon)
state = recordQuestMetric(state, 'win', 1, noon)
assert.equal(state.daily.counts.win, 2)
assert.equal(state.weekly.counts.win, 2)
assert.equal(state.evergreen.counts.win, 2)
const row = (id: string, s = state, when = noon) =>
  questBoard(book, s, when).find((entry) => entry.quest.id === id)!
assert.deepEqual(
  [row('d1').progress, row('d1').complete, row('d1').claimed],
  [2, true, false],
)
assert.deepEqual([row('w1').progress, row('w1').complete], [2, false])
assert.deepEqual([row('e1').progress, row('e1').complete], [2, false])
assert.equal(row('d2').progress, 0)

// --- Claiming: once, only when finished, only when on offer.
let claim = claimQuest(book, state, 'w1', noon)
assert.equal(claim.stars, 0, 'an unfinished quest pays nothing')
claim = claimQuest(book, state, 'nope', noon)
assert.equal(claim.stars, 0)
claim = claimQuest(book, state, 'd1', noon)
assert.equal(claim.stars, 1)
assert.equal(claim.state.stars, 1)
state = claim.state
assert.equal(row('d1').claimed, true)
assert.equal(claimQuest(book, state, 'd1', noon).stars, 0, 'no double claim')
claim = claimQuest(book, state, 'd3', noon)
assert.equal(claim.stars, 2)
state = claim.state
assert.equal(state.stars, 3)

// --- Tomorrow: the day is new, the week and the evergreen tally carry on.
const tomorrow = new Date(noon.getTime() + 86_400_000)
const rolled = rollQuestState(state, tomorrow)
assert.equal(rollQuestState(state, noon), state, 'same day, same object')
assert.deepEqual(rolled.daily, {
  key: questDayKey(tomorrow),
  counts: {},
  claimed: [],
})
assert.equal(rolled.weekly.counts.win, 2)
assert.equal(rolled.evergreen.counts.win, 2)
assert.equal(rolled.stars, 3)
assert.equal(
  row('d1', state, tomorrow).claimed,
  false,
  'a daily can be earned again',
)
state = recordQuestMetric(state, 'win', 2, tomorrow)
assert.equal(state.daily.counts.win, 2)
assert.equal(state.weekly.counts.win, 4)
assert.equal(row('w1', state, tomorrow).complete, true)
assert.equal(row('e1', state, tomorrow).complete, true)
state = claimQuest(book, state, 'e1', tomorrow).state
assert.equal(state.stars, 8)
// Next week: weekly resets, evergreen claims stay claimed.
const nextWeek = new Date(noon.getTime() + 7 * 86_400_000)
const later = rollQuestState(state, nextWeek)
assert.deepEqual(later.weekly.counts, {})
assert.equal(row('e1', later, nextWeek).claimed, true)
assert.equal(claimQuest(book, later, 'e1', nextWeek).stars, 0)

// --- Stored state is sanitized and survives a round trip.
assert.deepEqual(
  readQuestState(JSON.stringify(state), tomorrow),
  rollQuestState(state, tomorrow),
)
assert.deepEqual(readQuestState('{bad', noon), emptyQuestState(noon))
assert.deepEqual(readQuestState(null, noon), emptyQuestState(noon))
const dirty = readQuestState(
  {
    daily: {
      key: questDayKey(noon),
      counts: { win: 'lots', play: 2.9, x: -1 },
      claimed: ['d2', 'd2', 5],
    },
    weekly: { key: 'W-1999-01-04', counts: { win: 99 }, claimed: ['w1'] },
    evergreen: { counts: { win: 1e12 }, claimed: 'all' },
    stars: -5,
  },
  noon,
)
assert.deepEqual(dirty.daily.counts, { play: 2 })
assert.deepEqual(dirty.daily.claimed, ['d2'])
assert.deepEqual(dirty.weekly.counts, {}, 'a window from another week is over')
assert.equal(dirty.evergreen.counts.win, 1_000_000)
assert.deepEqual(dirty.evergreen.claimed, [])
assert.equal(dirty.stars, 0)

// --- The two adopted games report the metrics their books watch.
const read = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const sources: Record<string, string> = {
  'comet-city-academy': read('stores/cometAcademyStore.ts'),
  'every-villain-tactics': read('stores/everyVillainTacticsStore.ts'),
  'tarot-studio': read('stores/tarotReaderStore.ts'),
  'game-of-captains': read('stores/gameOfCaptainsStore.ts'),
  'emperor-of-dust': read('stores/emperorFortressStore.ts'),
  'crystal-street': read('utils/crystalStreet/questMetrics.ts'),
  'checkmate-chaos':
    read('server/utils/checkmateChaosCollection.ts') +
    read('server/utils/checkmateChaosQuestCredit.ts') +
    read('utils/checkmateChaos/playVerification.ts'),
  'save-the-plumber': read('utils/arcade/games/savePlumberPreview.ts'),
  'zuzu-shifting-lands':
    read('stores/shiftingLandsJourneyStore.ts') +
    read('utils/shiftingLands/journeyQuests.ts'),
  deepheart:
    read('stores/deepheartStore.ts') +
    read('utils/deepheart/versusProgress.ts') +
    read('utils/deepheart/onlineQuestOutcome.ts'),
}
for (const [game, source] of Object.entries(sources)) {
  const watched = questBookBySlug(game)!
  const metrics = new Set(
    [...watched.daily, ...watched.weekly, ...watched.evergreen].map(
      (quest) => quest.metric,
    ),
  )
  for (const metric of metrics)
    assert.ok(
      source.includes("'" + metric + "'"),
      game + ' never reports ' + metric,
    )
}
const board = read('components/quests/kr-quest-board.vue')
assert.match(board, /quests\.claim\(props\.game, /)
assert.match(board, /data-testid="quest-board"/)
assert.doesNotMatch(board, /localStorage/, 'the store owns storage')
const questStore = read('stores/questStore.ts')
assert.match(questStore, /questStorageKey\(game\)/)

// Plumber's account file carries the shared quest state across slots and
// midnight. Its save validator must accept yesterday's unrolled state.
{
  const plumber = questBookBySlug('save-the-plumber')!
  assert.equal(plumber.daily.length, 4)
  assert.equal(plumber.weekly.length, 4)
  assert.equal(plumber.evergreen.length, 5)
  const prior = readPlumberFile(null)
  const original = emptyQuestState(noon)
  const base = { ...prior, quests: original }
  const left = {
    ...base,
    quests: recordQuestMetric(original, 'token-gained', 5, noon),
  }
  const right = {
    ...base,
    quests: recordQuestMetric(original, 'token-gained', 7, noon),
  }
  assert.ok(validPlumberCloudSave(left))
  assert.deepEqual(readPlumberFile(JSON.parse(JSON.stringify(left))), left)
  const merged = reconcilePlumberSaves(left, right, base)
  assert.equal(merged.status, 'merged')
  if (merged.status === 'merged') {
    assert.equal(merged.save.quests?.evergreen.counts['token-gained'], 12)
    assert.ok(validPlumberCloudSave(merged.save))
  }
  assert.match(
    read('pages/play/save-the-plumber.vue'),
    /<kr-quest-board[\s\S]*?game="save-the-plumber"/,
  )
  const arcade = read('stores/arcadeStore.ts')
  assert.match(arcade, /plumberQuests\.restore\(PLUMBER_SLUG, save\.quests\)/)
  assert.match(arcade, /plumberQuests\.snapshot\(PLUMBER_SLUG\)/)

  // Real campaign collision events, not an injected quest metric.
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
  })
  run.loadStage(1)
  run.mode = 'play'
  run.foes = []
  const gear = run.gear!
  run.hero = { x: gear.x, y: gear.y - HERO_TALL / 2, vx: 0, vy: 0 }
  for (let i = 0; i < 3; i++) run.update(emptyInput())
  assert.ok(gear.taken)
  assert.equal(run.save?.quests?.evergreen.counts['gear-found'], 1)
  const goal = run.goal!
  run.hero = { x: goal.x, y: goal.y - HERO_TALL, vx: 0, vy: 0 }
  for (let i = 0; i < 3; i++) run.update(emptyInput())
  assert.equal(run.save?.quests?.evergreen.counts['course-clear'], 1)
  assert.equal(run.save?.quests?.evergreen.counts['hitless-clear'], 1)
}

const tarot = questBookBySlug('tarot-studio')!
assert.equal(tarot.daily.length, 4)
assert.equal(tarot.weekly.length, 4)
assert.equal(tarot.evergreen.length, 5)
const tarotSource = sources['tarot-studio']!
assert.match(tarotSource, /quests.snapshot\(TAROT_QUEST_GAME\)/)
assert.match(tarotSource, /quests.restore\(TAROT_QUEST_GAME, save.quests\)/)
assert.match(
  read('pages/play/tarot.vue'),
  /<kr-quest-board[\s\S]*?game="tarot-studio"/,
)

const couch = questBookBySlug('game-of-captains')!
assert.equal(couch.daily.length, 4)
assert.equal(couch.weekly.length, 4)
assert.equal(couch.evergreen.length, 5)
assert.match(
  read('pages/play/game-of-captains.vue'),
  /<kr-quest-board game="game-of-captains"/,
)
const couchSource = sources['game-of-captains']!
assert.match(couchSource, /quests.snapshot\(QUEST_GAME\)/)
assert.match(couchSource, /quests.restore\(QUEST_GAME, imported.quests\)/)
assert.match(
  couchSource,
  /before.phase === 'briefing' && run.value.phase === 'transit'/,
)
assert.match(
  couchSource,
  /before.phase === 'decision' && run.value.phase === 'debrief'/,
)
assert.match(
  couchSource,
  /before.phase === 'finale' && run.value.phase === 'ending'/,
)
const backupNow = noon
const couchState = recordQuestMetric(
  emptyQuestState(backupNow),
  'mission-launched',
  2,
  backupNow,
)
assert.deepEqual(
  parseVoyageBackup(
    createVoyageBackup(null, [], backupNow, couchState),
    backupNow,
  ).quests,
  couchState,
)
assert.equal(
  parseVoyageBackup(createVoyageBackup(null, [], backupNow), backupNow).quests,
  undefined,
  'legacy backups do not reset quest progress',
)

assert.equal(
  parseVoyageBackup(
    JSON.stringify({
      ...JSON.parse(createVoyageBackup(null, [], backupNow)),
      quests: [],
    }),
    backupNow,
  ).quests,
  undefined,
  'malformed optional quest data does not erase device progress',
)

const deepheart = questBookBySlug('deepheart')!
assert.equal(deepheart.daily.length, 6)
assert.equal(deepheart.weekly.length, 6)
assert.equal(deepheart.evergreen.length, 9)
assert.match(sources.deepheart!, /quests\.snapshot\(QUEST_GAME\)/)
assert.match(sources.deepheart!, /quests\.restore\(QUEST_GAME, backup.quests\)/)

// The Lantern Ledger opens from the Collections screen (Silas, 2026-12-06 PT:
// one Collections link instead of title buttons for every collectable).
const deepheartCollections = read(
  'components/deepheart/deepheart-collections.vue',
)
const deepheartMenu = read('components/deepheart/deepheart-quest-menu.vue')
assert.match(deepheartCollections, /<DeepheartQuestMenu\b/)
assert.match(deepheartMenu, /<kr-quest-board game="deepheart"/)
assert.match(deepheartMenu, /dialog\.value\.showModal\(\)/)
assert.match(deepheartMenu, /@close="opened = false"/)
assert.match(deepheartMenu, /dialog\?\.close\(\)/)
assert.doesNotMatch(deepheartMenu, /localStorage/)

// Deepheart quests are all earned in Versus (deepheart/t-032): no quest
// names Classic Solo or Solo Delve, and every metric has a source.
const deepheartQuests = [
  ...DEEPHEART_QUESTS.daily,
  ...DEEPHEART_QUESTS.weekly,
  ...DEEPHEART_QUESTS.evergreen,
]
for (const quest of deepheartQuests)
  assert.doesNotMatch(quest.description, /classic|solo/i, quest.id)
const cpuStart = createMatch(
  {
    id: 'quest-local',
    game: deepheartRules.game,
    rulesVersion: deepheartRules.rulesVersion,
    contentVersion: deepheartRules.contentVersion,
    seed: 55,
    seats: [
      { id: 'human', kind: 'human', userId: 1 },
      { id: 'cpu-1', kind: 'cpu' },
    ],
  },
  deepheartRules,
)
const noModeCredit = emptyVersusDelta()
assert.equal(versusProgress(null, cpuStart).started, 1)
assert.deepEqual(versusProgress(cpuStart, cpuStart), noModeCredit)
const cpuFinished = structuredClone(cpuStart)
cpuFinished.revision = 1
cpuFinished.events = [
  {
    revision: 1,
    seatId: 'cpu-1',
    requestId: 'cpu-1',
    command: { type: 'hero', id: 'oona' },
  },
]
cpuFinished.state.finished = true
assert.equal(versusProgress(cpuStart, cpuFinished).finished, 1)
assert.deepEqual(versusProgress(cpuFinished, cpuFinished), noModeCredit)
assert.deepEqual(versusProgress(null, cpuFinished), noModeCredit)
const localMetrics = new Set(
  versusQuestMetrics({
    ...noModeCredit,
    started: 1,
    finished: 1,
    victories: 1,
    monsters: 1,
    bosses: ['king'],
    renown: 1,
    rooms: ['camp'],
    upgrades: 1,
  }).map(([metric]) => metric),
)
const onlineMetrics = new Set(
  deepheartOnlineQuestCredit({
    id: 'm',
    game: 'deepheart',
    status: 'finished',
    seatId: 'seat-0',
    completedOutcome: 'win',
  })!.metrics,
)
for (const quest of deepheartQuests)
  assert.ok(
    localMetrics.has(quest.metric) || onlineMetrics.has(quest.metric),
    quest.id + ' has no source for ' + quest.metric,
  )
assert.match(sources.deepheart!, /versusProgress\(previous, state\)/)

const finishedOnline = {
  id: 'online-1',
  game: 'deepheart',
  status: 'finished',
  seatId: 'seat-0',
  result: { winners: ['seat-0'] },
}
assert.equal(deepheartOnlineOutcome(finishedOnline), 'win')
assert.equal(
  deepheartOnlineOutcome({ ...finishedOnline, seatId: 'seat-1' }),
  'completed',
)
assert.equal(
  deepheartOnlineOutcome({ ...finishedOnline, status: 'resigned' }),
  null,
)
assert.equal(
  deepheartOnlineOutcome({ ...finishedOnline, game: 'game-of-captains' }),
  null,
)
assert.equal(deepheartOnlineOutcome({ ...finishedOnline, result: null }), null)
const credit = deepheartOnlineQuestCredit({
  ...finishedOnline,
  completedOutcome: 'win',
})!
assert.equal(
  deepheartOnlineQuestCredit({ ...finishedOnline, completedOutcome: null }),
  null,
)
assert.equal(
  deepheartOnlineQuestCredit({
    ...finishedOnline,
    status: 'playing',
    completedOutcome: 'win',
  }),
  null,
)
let onlineQuestState = recordEvergreenReceipt(
  emptyQuestState(noon),
  credit.receipt,
  credit.metrics,
  noon,
)
assert.equal(onlineQuestState.evergreen.counts['online-delve-victory'], 1)
assert.equal(onlineQuestState.evergreen.counts['online-delve-finished'], 1)
assert.deepEqual(onlineQuestState.daily.counts, {})
assert.deepEqual(onlineQuestState.weekly.counts, {})
onlineQuestState = readQuestState(JSON.stringify(onlineQuestState), tomorrow)
assert.equal(
  recordEvergreenReceipt(
    onlineQuestState,
    credit.receipt,
    credit.metrics,
    tomorrow,
  ),
  onlineQuestState,
)
assert.equal(onlineQuestState.receipts?.length, 1)
const lossCredit = deepheartOnlineQuestCredit({
  ...finishedOnline,
  seatId: 'seat-1',
  completedOutcome: 'completed',
})!
const afterLoss = recordEvergreenReceipt(
  onlineQuestState,
  lossCredit.receipt,
  lossCredit.metrics,
  tomorrow,
)
assert.equal(afterLoss.evergreen.counts['online-delve-finished'], 2)
assert.equal(afterLoss.evergreen.counts['online-delve-victory'], 1)
assert.match(deepheartMenu, /recordOnlineQuestOutcomes\(response.data\)/)
console.log('Shared quests verified.')

const memoryQuestBook = questBookBySlug('memory-dungeon')!
assert.deepEqual(questBookProblems(memoryQuestBook), [])
let memoryQuests = emptyQuestState(noon)
for (const metric of [
  'classic-started',
  'classic-pair',
  'classic-floor',
  'classic-challenge',
]) {
  memoryQuests = recordQuestMetric(memoryQuests, metric, 1, noon)
  assert.equal(memoryQuests.daily.counts[metric], 1)
  assert.equal(memoryQuests.weekly.counts[metric], 1)
  assert.equal(memoryQuests.evergreen.counts[metric], 1)
  assert.ok(
    readFileSync('components/pages/memory-dungeon.vue', 'utf8').includes(
      "quests.record('memory-dungeon', '" + metric + "')",
    ),
  )
}
for (let i = 1; i <= 12; i++) {
  const id = 'realm:e' + String(i).padStart(2, '0')
  memoryQuests = recordEvergreenReceipt(
    memoryQuests,
    id,
    ['realm-completed'],
    noon,
  )
  memoryQuests = recordEvergreenReceipt(
    memoryQuests,
    id,
    ['realm-completed'],
    noon,
  )
}
assert.equal(memoryQuests.evergreen.counts['realm-completed'], 12)
memoryQuests = recordQuestMetric(memoryQuests, 'story-choice', 1, noon)
assert.equal(memoryQuests.daily.counts['story-choice'], 1)
assert.ok(
  readFileSync(
    'components/memory-dungeon/memory-dungeon-choice-hand.vue',
    'utf8',
  ).includes("quests.record('memory-dungeon', 'story-choice')"),
  'Every campaign world plays story choices through the shared hand',
)
const memoryRestored = readQuestState(JSON.stringify(memoryQuests), noon)
assert.equal(memoryRestored.evergreen.counts['realm-completed'], 12)
const memoryClaim = claimQuest(
  memoryQuestBook,
  memoryRestored,
  'ever-realities',
  noon,
)
assert.equal(memoryClaim.stars, 12)
assert.equal(
  claimQuest(memoryQuestBook, memoryClaim.state, 'ever-realities', noon).stars,
  0,
)
assert.ok(
  readFileSync('components/pages/memory-dungeon-launcher.vue', 'utf8').includes(
    '<KrQuestBoard game="memory-dungeon" />',
  ),
)

const sfBook = questBookBySlug('superfamous')!
assert.ok(sfBook)
let sfState = emptyQuestState(noon)
for (const metric of [
  'bid-sealed',
  'round-completed',
  'npc-recruited',
  'act-completed',
  'career-completed',
  'villain-stopped',
])
  sfState = recordQuestMetric(sfState, metric, 20, noon)
const sfRows = questBoard(sfBook, sfState, noon)
assert.ok(sfRows.every((row) => row.complete))
const sfClaim = claimQuest(sfBook, sfState, 'ever-career', noon)
assert.equal(sfClaim.stars, 6)
assert.equal(claimQuest(sfBook, sfClaim.state, 'ever-career', noon).stars, 0)
assert.deepEqual(
  readQuestState(JSON.stringify(sfClaim.state), noon),
  sfClaim.state,
)
console.log('Superfamous shared quest book: OK')

// Zuzu: Shifting Lands (t-054). A real journey played through the game's own
// reducer reports every metric its book watches, each from the step that
// earned it; restoring the same ledger reports nothing.
{
  const book = questBookBySlug('zuzu-shifting-lands')!
  assert.ok(book.daily.length >= 4 && book.weekly.length >= 4)
  assert.ok(book.evergreen.length >= 5)
  const watched = new Set(
    [...book.daily, ...book.weekly, ...book.evergreen].map((q) => q.metric),
  )
  // Seed 1, Zuzu: three Homestead cards, a failed then a paid trial, the
  // Crossing and the Tablelands, then the cave court scouted and passed.
  const played: JourneyActionV9[] = [
    { type: 'TRAVEL', locationId: 'wayside-refuge' },
    { type: 'CHOOSE', choiceId: 'strike-the-bell' },
    { type: 'TRAVEL', locationId: 'old-well' },
    { type: 'CHOOSE', choiceId: 'give-the-mother-your-place' },
    { type: 'TRAVEL', locationId: 'border-farm' },
    { type: 'CHOOSE', choiceId: 'speak-for-the-family' },
    { type: 'TRIAL', choiceId: 'tribute' },
    { type: 'TRIAL', choiceId: 'tribute' },
    { type: 'TRAVEL', locationId: 'dry-delta' },
    { type: 'CHOOSE', choiceId: 'pay-her-fee-for-a-family' },
    { type: 'TRAVEL', locationId: 'ferry-landing' },
    { type: 'CHOOSE', choiceId: 'repair-the-rudder' },
    { type: 'TRAVEL', locationId: 'trading-post' },
    { type: 'CHOOSE', choiceId: 'ask-to-read-the-sheet' },
    { type: 'TRIAL', choiceId: 'tribute' },
    { type: 'TRAVEL', locationId: 'canyon-trail' },
    { type: 'CHOOSE', choiceId: 'decode-the-banner-knots' },
    { type: 'TRAVEL', locationId: 'canyon-camp' },
    { type: 'CHOOSE', choiceId: 'watch-the-camp-boss' },
    { type: 'TRAVEL', locationId: 'quarry' },
    { type: 'CHOOSE', choiceId: 'take-his-silence-money' },
    { type: 'TRIAL', choiceId: 'confront' },
    { type: 'TRAVEL', locationId: 'stone-hollow' },
    { type: 'CHOOSE', choiceId: 'speak-the-oath-back-to-him' },
    { type: 'TRAVEL', locationId: 'cave-mouth' },
    { type: 'CHOOSE', choiceId: 'hold-the-lamp-for-her' },
    { type: 'TRAVEL', locationId: 'underground-crossroads' },
    { type: 'CHOOSE', choiceId: 'let-the-families-decide' },
    { type: 'PREPARE' },
    { type: 'TRIAL', choiceId: 'scout' },
  ]
  let ledger = newJourneyLedgerV10(1, ZUZU)
  let quests = emptyQuestState(noon)
  const totals: Record<string, number> = {}
  for (const action of played) {
    const next = stepJourneyLedgerV10(ledger, action)
    assert.notEqual(next, ledger, action.type + ' is a legal step')
    // A current journey can scout: the surveyed route stays shut until the
    // traveler pays for it, and paying is what the daily counts.
    if (action.type === 'PREPARE')
      assert.equal(
        stepJourneyLedgerV10(ledger, { type: 'TRIAL', choiceId: 'scout' }),
        ledger,
        'the scouted route opens only after PREPARE',
      )
    const metrics = journeyQuestMetrics(ledger, next)
    if (action.type === 'TRAVEL') assert.deepEqual(metrics, [])
    if (action.type === 'PREPARE')
      assert.deepEqual(metrics, [{ metric: 'route-scouted', amount: 1 }])
    for (const { metric, amount } of metrics) {
      assert.ok(watched.has(metric), metric + ' is in the book')
      totals[metric] = (totals[metric] ?? 0) + amount
      quests = recordQuestMetric(quests, metric, amount, noon)
    }
    ledger = next
  }
  const outcomes = ledger.current.outcomes as { success: boolean }[]
  assert.equal(totals['card-turned'], outcomes.length)
  assert.equal(totals['card-turned'], 12)
  assert.equal(
    totals['card-won'],
    outcomes.filter((outcome) => outcome.success).length,
  )
  assert.equal(totals['trial-won'], 4, 'four trials passed, one failed')
  assert.equal(totals['route-scouted'], 1, 'one trial scouted')
  assert.equal(totals['mercy-shown'], ledger.current.marks.mercy)
  assert.equal(totals['journey-ended'], undefined)
  // Turning back at a gate ends the journey once.
  let turned = newJourneyLedgerV10(1, ZUZU)
  for (const action of played.slice(0, 6))
    turned = stepJourneyLedgerV10(turned, action)
  const retired = stepJourneyLedgerV10(turned, { type: 'RETREAT' })
  assert.equal(retired.current.journey.phase, 'retired')
  assert.deepEqual(journeyQuestMetrics(turned, retired), [
    { metric: 'journey-ended', amount: 1 },
  ])
  // Restoring or reloading a save is not a played step.
  const restored = restoreJourneyLedgerV10(JSON.parse(JSON.stringify(ledger)))!
  assert.deepEqual(journeyQuestMetrics(restored, restored), [])
  const rows = questBoard(book, quests, noon)
  assert.ok(
    rows.some((row) => row.quest.id === 'ever-first-gate' && row.complete),
  )
  assert.equal(claimQuest(book, quests, 'ever-first-card', noon).stars, 2)

  const store = read('stores/shiftingLandsJourneyStore.ts')
  assert.equal(store.split('journeyQuestMetrics(').length, 2, 'one reporter')
  assert.equal(store.split("'journey-begun'").length, 2, 'one start report')
  assert.ok(
    store.indexOf('reportJourneyQuests(active, next)') >
      store.indexOf('function dispatch('),
  )
  assert.ok(store.indexOf("'journey-begun'") > store.indexOf('function fresh('))
  assert.match(
    read('components/shifting-lands-title.vue'),
    /<kr-quest-board game="zuzu-shifting-lands" \/>/,
  )
  console.log('Zuzu: Shifting Lands quest book: OK')
}

// --- Shifting Desks (Downward Mobility): Performance Objectives
// (shifting-desks/t-060). Every metric comes from one real reducer
// transition, never from loading or restoring a save.
{
  const deskBook = questBookBySlug('shifting-desks')!
  assert.ok(deskBook, 'Shifting Desks registers its quest book')
  assert.ok(deskBook.daily.length >= 4)
  assert.ok(deskBook.weekly.length >= 4)
  assert.ok(deskBook.evergreen.length >= 5)
  const deskEndings = JSON.parse(read('utils/shiftingDesks/endings.json')) as {
    endings: { id: string }[]
  }
  assert.equal(
    deskBook.evergreen.find((quest) => quest.id === 'ever-all-endings')?.target,
    deskEndings.endings.length,
    'the complete-record objective asks for every authored ending',
  )
  const deskSource =
    read('stores/shiftingDesksStore.ts') +
    read('utils/shiftingDesks/questMetrics.ts')
  for (const quest of [
    ...deskBook.daily,
    ...deskBook.weekly,
    ...deskBook.evergreen,
  ])
    assert.ok(
      deskSource.includes("'" + quest.metric + "'"),
      'shifting-desks never reports ' + quest.metric,
    )
  const deskStore = read('stores/shiftingDesksStore.ts')
  assert.match(
    deskStore,
    /reportQuests\(deskChoiceMetrics\(prev, run\.value\)\)/,
  )
  assert.match(
    deskStore,
    /reportQuests\(deskInstantMetrics\(before, run\.value\)\)/,
  )
  assert.match(
    deskStore,
    /reportQuests\(deskDescendMetrics\(before, run\.value\)\)/,
  )
  assert.match(deskStore, /reportQuests\(\['shift-started'\]\)/)
  const deskLoad = deskStore.slice(
    deskStore.indexOf('function load()'),
    deskStore.indexOf('function start('),
  )
  assert.doesNotMatch(
    deskLoad,
    /reportQuests|quests\.record\(/,
    'loading a save never counts as playing',
  )
  assert.match(
    read('components/shifting-desks/shifting-desks-objectives.vue'),
    /<kr-quest-board game="shifting-desks"/,
  )
  const deskPage = read('pages/play/shifting-desks.vue')
  assert.match(deskPage, /<shifting-desks-objectives\b/)
  assert.match(deskPage, /data-testid="shifting-desks-objectives-open"/)
  assert.ok(
    deskPage.indexOf("await gameSaves.prepare('shifting-desks')") <
      deskPage.indexOf('store.load()'),
    'the account save lands before the desk loads',
  )
}

// Emperor of Dust (t-076): the crown's edicts, separate from fortress quests.
{
  const eodBook = questBookBySlug('emperor-of-dust')!
  assert.ok(eodBook.daily.length >= 4)
  assert.ok(eodBook.weekly.length >= 4)
  assert.ok(eodBook.evergreen.length >= 5)
  const store = read('stores/emperorFortressStore.ts')
  for (const metric of new Set(
    [...eodBook.daily, ...eodBook.weekly, ...eodBook.evergreen].map(
      (quest) => quest.metric,
    ),
  )) {
    const reports = store.split("'" + metric + "'").length - 1
    // Buying and selling are two actions that both strike a bargain.
    assert.equal(
      reports,
      metric === 'market-bargain' ? 2 : 1,
      'emperor-of-dust reports ' + metric + ' from one action',
    )
  }
  assert.match(
    store,
    /recordReceipt\(\s*QUEST_GAME,\s*`reign:\$\{dawn\.seed\}`/,
  )
  for (const quest of [
    ...eodBook.daily,
    ...eodBook.weekly,
    ...eodBook.evergreen,
  ])
    assert.doesNotMatch(
      quest.title + ' ' + quest.description,
      /\bquests?\b(?<!fortress quests?)/i,
      quest.id + ' says "fortress quest" when it means the in-world board',
    )
  const splash = read('components/EmperorFortressSplash.vue')
  assert.match(
    splash,
    /<kr-quest-board game="emperor-of-dust" heading="Royal Edicts" \/>/,
  )
  let state = emptyQuestState(noon)
  for (const metric of ['petition-settled', 'day-closed', 'party-sent'])
    state = recordQuestMetric(state, metric, 3, noon)
  const firstOrder = claimQuest(eodBook, state, 'ever-first-party', noon)
  assert.equal(firstOrder.stars, 2)
  assert.equal(
    claimQuest(eodBook, firstOrder.state, 'ever-first-party', noon).stars,
    0,
  )
  console.log('Emperor of Dust shared quest book: OK')
}

// Cthulhuquarium (t-111): Charlotte's Errands. The tank is server-owned, so
// every metric follows a confirmed server response, once per deed.
{
  const cqBook = questBookBySlug('cthulhuquarium')!
  assert.ok(cqBook.daily.length >= 4)
  assert.ok(cqBook.weekly.length >= 4)
  assert.ok(cqBook.evergreen.length >= 5)
  const store = read('stores/cthulhuquariumTankStore.ts')
  for (const metric of new Set(
    [...cqBook.daily, ...cqBook.weekly, ...cqBook.evergreen].map(
      (quest) => quest.metric,
    ),
  ))
    assert.equal(
      store.split("questCount('" + metric + "'").length - 1,
      1,
      'cthulhuquarium reports ' + metric + ' from one action',
    )
  // Loading or settling the tank never counts toward an errand.
  const loadBody = store.slice(
    store.indexOf('async function load(): Promise<void>'),
    store.indexOf('async function loadCatalog(): Promise<void>'),
  )
  assert.doesNotMatch(loadBody, /questCount\(/)
  const game = read('components/cthulhuquarium/cthulhuquarium-game.vue')
  assert.match(
    game,
    /<kr-quest-board\s+game="cthulhuquarium"\s+heading="Charlotte’s Errands"/,
  )
  assert.match(game, /data-testid="cq-errands-open"/)
  assert.ok(
    game.indexOf('await gameSaves.prepare(CTHULHUQUARIUM_QUEST_GAME)') <
      game.indexOf('await tankStore.load()'),
    'the account quest progress lands before the tank loads',
  )
  assert.match(
    read('components/cthulhuquarium/cthulhuquarium-title-card.vue'),
    /data-testid="cq-title-errands"/,
  )
  let state = emptyQuestState(noon)
  state = recordQuestMetric(state, 'floor-opened', 1, noon)
  const opened = claimQuest(cqBook, state, 'ever-floor', noon)
  assert.equal(opened.stars, 3)
  assert.equal(claimQuest(cqBook, opened.state, 'ever-floor', noon).stars, 0)
  console.log('Cthulhuquarium shared quest book: OK')
}
