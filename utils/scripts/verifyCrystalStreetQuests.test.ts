// Crystal Street Dares: the shared daily, weekly and evergreen quest board
// (crystal-street t-027). Every metric comes from one committed move in the
// real engine; the account save carries the quest progress.
//
//   npx tsx utils/scripts/verifyCrystalStreetQuests.test.ts
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  CRYSTAL_QUEST_GAME,
  crystalQuestMetrics,
  type QuestMetricCount,
} from '../crystalStreet/questMetrics'
import {
  emptyStamps,
  mergeCrystalStreetSaves,
  parseCrystalStreetSave,
  emptyScrapbook,
  DEFAULT_SETTINGS,
  type CrystalStreetSave,
} from '../crystalStreet/accountSave'
import {
  ARCHETYPES,
  LOCATIONS,
  VILLAINS,
  activitiesAt,
  awaitingDraw,
  buy,
  choose,
  currentEncounter,
  doActivity,
  drawFrom,
  hashSeed,
  lockReason,
  newRun,
  nextRandom,
  nightfall,
  resolve,
  type RunState,
} from '../crystalStreet/rules'
import type { LocationId, VillainId } from '../crystalStreet/ids'
import {
  claimQuest,
  emptyQuestState,
  questBookProblems,
  recordQuestMetric,
} from '../quests/engine'
import { questBookBySlug } from '../quests/registry'

const read = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')

// --- The book is registered, well formed and in the game's voice.
const book = questBookBySlug(CRYSTAL_QUEST_GAME)!
assert.ok(book, 'Crystal Street registers its quest book')
assert.deepEqual(questBookProblems(book), [])
assert.ok(book.daily.length >= 4)
assert.ok(book.weekly.length >= 4)
assert.ok(book.evergreen.length >= 5)
const watched = new Set(
  [...book.daily, ...book.weekly, ...book.evergreen].map((q) => q.metric),
)
const metricsSource = read('utils/crystalStreet/questMetrics.ts')
for (const metric of watched)
  assert.ok(
    metricsSource.includes("'" + metric + "'"),
    'crystal-street never reports ' + metric,
  )

// --- Pure transitions: starts count once, loads and swaps never play.
const base = newRun({
  seed: 'quest-test',
  name: 'Tester',
  pronouns: 'they/them',
  archetype: ARCHETYPES[0]!.id,
})
const step = (patch: Partial<RunState>): RunState => ({ ...base, ...patch })
const names = (list: QuestMetricCount[]) => list.map((m) => m.metric)
assert.deepEqual(crystalQuestMetrics(null, base), [
  { metric: 'week-started', amount: 1 },
])
assert.deepEqual(
  crystalQuestMetrics({ ...base, seed: 'other' }, base),
  [{ metric: 'week-started', amount: 1 }],
  'a different week is a start, never a pile of wins',
)
assert.deepEqual(crystalQuestMetrics(base, { ...base }), [])
const finished = crystalQuestMetrics(
  base,
  step({ ending: { tier: 'best', at: 1, special: 'final-girl' } }),
)
assert.deepEqual(names(finished), [
  'week-finished',
  'best-ending',
  'final-girl',
])
const ended = step({ ending: { tier: 'best', at: 1 } })
assert.deepEqual(
  crystalQuestMetrics(ended, { ...ended }),
  [],
  'an ending already reached counts nothing new',
)
assert.deepEqual(
  crystalQuestMetrics(base, step({ quarters: base.quarters - 1 })),
  [],
  'losing quarters without an item is not a purchase',
)

// --- Real weeks: summed per-move metrics equal what the week did.
function playWeek(seed: string, villain: VillainId) {
  let rng = hashSeed(`quests:${seed}`)
  const roll = () => {
    const [value, next] = nextRandom(rng)
    rng = next
    return value
  }
  const any = <T>(list: readonly T[]): T =>
    list[Math.floor(roll() * list.length)]!
  const totals: Record<string, number> = {}
  let run: RunState | null = null
  const commit = (next: RunState) => {
    for (const { metric, amount } of crystalQuestMetrics(run, next))
      totals[metric] = (totals[metric] ?? 0) + amount
    run = next
  }
  commit(
    newRun({
      seed,
      name: 'Sim',
      pronouns: 'they/them',
      archetype: any(ARCHETYPES).id,
      villain,
    }),
  )
  for (let guard = 0; guard < 900 && run!.phase !== 'ended'; guard++) {
    const now: RunState = run!
    if (now.current) {
      const open =
        currentEncounter(now)?.choices.filter((c) => !lockReason(now, c)) ?? []
      if (!open.length) break
      commit(choose(now, any(open).id))
      commit(resolve(run!))
    } else if (awaitingDraw(now)) {
      commit(drawFrom(now, roll() < 0.5 ? 'villain' : 'street'))
    } else if (now.phase === 'day') {
      if (now.shopOpen && now.stock.length && roll() < 0.5)
        commit(buy(now, any(now.stock)))
      const location = any(LOCATIONS).id as LocationId
      const options = activitiesAt(run!, location)
      if (run!.actions > 0 && options.length && roll() > 0.15)
        commit(doActivity(run!, location, any(options)))
      else commit(nightfall(run!))
    }
  }
  return { run: run! as RunState, totals }
}

let weeksEnded = 0
for (const v of VILLAINS) {
  const { run, totals } = playWeek(`q-${v.id}`, v.id as VillainId)
  assert.equal(totals['week-started'], 1, v.id + ' starts once')
  assert.equal(totals['night-won'] ?? 0, run.wins, v.id + ' night wins')
  assert.equal(totals['clue-found'] ?? 0, run.clues.length, v.id + ' clues')
  assert.equal(totals['skill-trained'] ?? 0, run.trained, v.id + ' training')
  assert.equal(
    totals['friend-made'] ?? 0,
    run.flags.filter((f) => f.startsWith('recruit:')).length,
    v.id + ' friends',
  )
  assert.ok((totals['dawn-reached'] ?? 0) <= run.day - 1, v.id + ' dawns')
  if (run.ending) {
    weeksEnded++
    assert.equal(totals['week-finished'], 1, v.id + ' finishes once')
  }
  for (const metric of Object.keys(totals))
    assert.ok(watched.has(metric), 'unwatched metric ' + metric)
}
assert.ok(weeksEnded > 0, 'random weeks reach Halloween')

// --- The account save carries quest progress, and old saves still load.
const noon = new Date()
const progress = recordQuestMetric(emptyQuestState(noon), 'night-won', 4, noon)
const save: CrystalStreetSave = {
  version: 1,
  stamps: { ...emptyStamps(), quests: 5 },
  run: null,
  scrapbook: emptyScrapbook(),
  settings: { ...DEFAULT_SETTINGS },
  tips: [],
  quests: progress,
}
const roundTrip = parseCrystalStreetSave(JSON.stringify(save))
assert.equal(roundTrip.quests?.evergreen.counts['night-won'], 4)
assert.equal(roundTrip.stamps.quests, 5)
const legacy = JSON.parse(JSON.stringify(save)) as Record<string, unknown>
delete legacy.quests
delete (legacy.stamps as Record<string, unknown>).quests
const old = parseCrystalStreetSave(JSON.stringify(legacy))
assert.equal(old.quests, null, 'a save from before Dares still loads')
assert.equal(old.stamps.quests, 0)
const foreign = parseCrystalStreetSave(
  JSON.stringify({
    ...save,
    quests: recordQuestMetric(progress, 'not-a-crystal-metric', 9, noon),
  }),
)
assert.equal(
  foreign.quests?.evergreen.counts['not-a-crystal-metric'],
  undefined,
  'only this book’s metrics survive the account save',
)
const merged = mergeCrystalStreetSaves(old, roundTrip)
assert.equal(merged.quests?.evergreen.counts['night-won'], 4)
assert.equal(
  mergeCrystalStreetSaves(roundTrip, old).quests?.evergreen.counts['night-won'],
  4,
  'the newer quest stamp wins on either side',
)
const claimed = claimQuest(book, progress, 'daily-night-wins', noon)
assert.equal(claimed.stars, 2)

// --- The store reports from commit only, carries quests in its save and the
// board is reachable from the title menu and the dial.
const store = read('stores/crystalStreetStore.ts')
assert.match(store, /crystalQuestMetrics\(before, next\)/)
assert.match(store, /quests\.snapshot\(CRYSTAL_QUEST_GAME\)/)
assert.match(store, /quests\.restore\(CRYSTAL_QUEST_GAME, save\.quests\)/)
const loadScope = store.slice(
  store.indexOf('function loadScope()'),
  store.indexOf('function retryAccount()'),
)
assert.doesNotMatch(
  loadScope,
  /quests\.record\(/,
  'loading a save never counts as playing',
)
assert.equal(store.split('quests.record(').length - 1, 1)
assert.match(
  read('components/crystal-street/crystal-street-quests.vue'),
  /<kr-quest-board[\s\S]*?game="crystal-street"/,
)
const page = read('pages/play/crystal-street.vue')
assert.match(page, /<crystal-street-quests v-else-if="view === 'quests'"/)
assert.match(page, /id: 'quests'/)
assert.match(
  read('components/crystal-street/crystal-street-title.vue'),
  /view: 'quests'/,
)

console.log('Crystal Street Dares: OK')
