// Shifting Desks Performance Objectives (shifting-desks/t-060): the quest
// metrics come from real reducer transitions, each counted once per action.
import assert from 'node:assert/strict'
import {
  advance,
  choose,
  currentCard,
  descend,
  favorAppliesTo,
  instantAvailable,
  lockReason,
  mutationAppliesTo,
  newRun,
  useInstant,
  JOB_TITLES,
  type RunState,
} from '../shiftingDesks/rules'
import { dailySeed } from '../shiftingDesks/daily'
import {
  deskChoiceMetrics,
  deskDescendMetrics,
  deskEndingReceipt,
  deskInstantMetrics,
} from '../shiftingDesks/questMetrics'
import { SHIFTING_DESKS_QUESTS } from '../quests/books/shiftingDesks'
import {
  claimQuest,
  emptyQuestState,
  questBoard,
  questBookProblems,
  recordEvergreenReceipt,
  recordQuestMetric,
} from '../quests/engine'

assert.deepEqual(questBookProblems(SHIFTING_DESKS_QUESTS), [])
const watched = new Set(
  [
    ...SHIFTING_DESKS_QUESTS.daily,
    ...SHIFTING_DESKS_QUESTS.weekly,
    ...SHIFTING_DESKS_QUESTS.evergreen,
  ].map((quest) => quest.metric),
)

type Tally = Record<string, number>
const bump = (tally: Tally, metrics: string[]) => {
  for (const metric of metrics) tally[metric] = (tally[metric] ?? 0) + 1
}

/** Plays a whole run through the real reducers, tallying quest metrics. */
function playThrough(seed: string, jobId: string, useAids: boolean) {
  const tally: Tally = {}
  let run: RunState = newRun(seed, jobId)
  let checks = 0
  let decisions = 0
  let guard = 0
  while (
    (run.status === 'playing' || run.status === 'department-complete') &&
    guard++ < 200
  ) {
    if (run.status === 'department-complete' && !run.pending) {
      const before = run
      run = descend(run)
      const metrics = deskDescendMetrics(before, run)
      // Re-running the same transition reports nothing new.
      assert.deepEqual(deskDescendMetrics(run, run), [])
      bump(tally, metrics)
      continue
    }
    const view = currentCard(run)
    if (!view) break
    const open = view.card.choices.filter((c) => !lockReason(run, c))
    const choice = open[guard % open.length]!
    const before = run
    run = choose(run, choice.id, {
      useFavor: useAids && favorAppliesTo(run, choice),
      useMutation: useAids && mutationAppliesTo(run, choice),
    })
    if (run.log.length > before.log.length) {
      decisions += 1
      const entry = run.log[run.log.length - 1]!
      if (entry.dice && entry.success) checks += 1
    }
    bump(tally, deskChoiceMetrics(before, run))
    assert.deepEqual(
      deskChoiceMetrics(run, run),
      [],
      'a refused or repeated choice reports nothing',
    )
    if (useAids && instantAvailable(run, 'mutation') && !run.pending) {
      const prior = run
      run = useInstant(run, 'mutation')
      bump(tally, deskInstantMetrics(prior, run))
    }
    run = advance(run)
  }
  return { run, tally, checks, decisions }
}

let boards = 0
let eliminated = 0
let subLevel = 0
for (let i = 0; i < 60; i++) {
  const job = JOB_TITLES[i % JOB_TITLES.length]!
  const { run, tally, checks, decisions } = playThrough(
    'quest-' + i,
    job.id,
    i % 2 === 0,
  )
  assert.ok(
    run.status === 'complete' || run.status === 'eliminated',
    'seed quest-' + i + ' finishes',
  )
  for (const metric of Object.keys(tally))
    assert.ok(
      watched.has(metric) || metric === 'shift-started',
      metric + ' is watched by a quest',
    )
  assert.equal(tally['decision-filed'] ?? 0, decisions)
  assert.equal(tally['check-passed'] ?? 0, checks)
  assert.equal(tally['run-finished'], 1, 'a run finishes exactly once')
  assert.equal(tally['daily-memo-filed'], undefined, 'not a Daily Memo seed')
  assert.ok((tally['favor-called'] ?? 0) <= 1, 'one favor per dossier')
  if (run.status === 'complete') {
    boards += 1
    assert.equal(tally['board-faced'], 1)
    assert.equal(tally['department-cleared'], 5, 'five floors cleared')
    assert.equal(tally['sub-level-zero-reached'], 1)
  } else {
    eliminated += 1
    assert.equal(tally['board-faced'], undefined)
  }
  if (tally['sub-level-zero-reached']) subLevel += 1
  assert.equal(
    run.generation,
    tally['successor-sworn-in'] ?? 0,
    'each Successor sworn in counts once',
  )
}
assert.ok(boards > 0, 'some seeded runs reach the Board')
assert.ok(eliminated > 0, 'some seeded runs are eliminated')
assert.ok(subLevel >= boards)

// A Daily Memo run files the daily objective once, at its end.
{
  const { tally } = playThrough(dailySeed(new Date()), 'temp', true)
  assert.equal(tally['daily-memo-filed'], 1)
}

// Opening the envelope's favor early counts as calling it in, once.
{
  let run = newRun('quest-instant', 'temp')
  for (let i = 0; i < 40 && !instantAvailable(run, 'favor'); i++) {
    const view = currentCard(run)
    if (!view) break
    const open = view.card.choices.filter((c) => !lockReason(run, c))
    run = advance(choose(run, open[0]!.id))
  }
  if (instantAvailable(run, 'favor')) {
    const used = useInstant(run, 'favor')
    assert.deepEqual(deskInstantMetrics(run, used), ['favor-called'])
    assert.deepEqual(deskInstantMetrics(used, useInstant(used, 'favor')), [])
  }
}

// Endings are filed by durable receipt: the same ending never pays twice,
// and every receipt passes the engine's receipt rules.
{
  const now = new Date('2026-12-10T20:00:00Z')
  let state = emptyQuestState(now)
  for (const id of ['employee-of-the-month', 'whistleblower']) {
    state = recordEvergreenReceipt(
      state,
      deskEndingReceipt(id),
      ['ending-filed'],
      now,
    )
    state = recordEvergreenReceipt(
      state,
      deskEndingReceipt(id),
      ['ending-filed'],
      now,
    )
  }
  assert.equal(state.evergreen.counts['ending-filed'], 2)
  for (let i = 0; i < 10; i++)
    state = recordQuestMetric(state, 'decision-filed', 1, now)
  state = recordQuestMetric(state, 'run-finished', 1, now)
  const first = questBoard(SHIFTING_DESKS_QUESTS, state, now).find(
    (row) => row.quest.id === 'ever-first-file',
  )!
  assert.equal(first.complete, true)
  const claimed = claimQuest(
    SHIFTING_DESKS_QUESTS,
    state,
    'ever-first-file',
    now,
  )
  assert.equal(claimed.stars, 2)
  assert.equal(
    claimQuest(SHIFTING_DESKS_QUESTS, claimed.state, 'ever-first-file', now)
      .stars,
    0,
  )
}

console.log(
  `Shifting Desks quests verified: ${boards} Board runs, ${eliminated} eliminations.`,
)
