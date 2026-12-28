import assert from 'node:assert/strict'
import test from 'node:test'
import {
  claimQuest,
  emptyQuestState,
  offeredQuests,
  questBookProblems,
  recordQuestMetric,
} from '../utils/quests/engine'
import { questBookBySlug } from '../utils/quests/registry'
import { validZuzuAccountSave } from '../utils/zuzuGamebook/accountSave'
import {
  fight,
  lockReason,
  resolveLoot,
  scene,
  startRun,
  takeChoice,
  visibleChoices,
} from '../utils/zuzuGamebook/adventure'
import {
  mergeZuzuQuestProgress,
  validZuzuQuestProgress,
  zuzuQuestMetrics,
} from '../utils/zuzuGamebook/quests'
import { encodeSaveCode, decodeSaveCode } from '../utils/zuzuGamebook/saveCode'

const game = 'zuzu-gamebook'
const now = new Date('2026-12-28T07:00:00Z')
const book = questBookBySlug(game)!

test('Zuzu registers every cadence and books use valid shared definitions', () => {
  assert.deepEqual(questBookProblems(book), [])
  assert.equal(book.daily.length, 4)
  assert.equal(book.weekly.length, 4)
  assert.equal(book.evergreen.length, 5)
})

test('actual Book One transitions count once while invalid moves and reading an imported code earn nothing', () => {
  let page = startRun(1)
  const initial = page
  const achieved = new Set<string>()
  for (let seed = 1; seed <= 15; seed++) {
    page = startRun(seed)
    for (let i = 0; i < 90 && !scene(page.sceneId).ending; i++) {
      if (page.pendingLoot.length) {
        page = resolveLoot(page, null)
        continue
      }
      const kind = page.battle ? 'battle' : 'choice'
      const choices = visibleChoices(page, scene(page.sceneId)).filter(
        (c) => !lockReason(page, c),
      )
      const choice = choices[(seed + i * 2) % choices.length]
      const next =
        kind === 'battle'
          ? fight(page, 'strike')
          : choice
            ? takeChoice(page, choice.id)
            : page
      const metrics = zuzuQuestMetrics(page, next, kind)
      assert.equal(new Set(metrics).size, metrics.length)
      for (const metric of metrics) achieved.add(metric)
      if (next === page) break
      page = next
    }
  }
  assert.deepEqual([...achieved].sort(), [
    'checks',
    'choices',
    'endings',
    'rounds',
    'wins',
  ])
  assert.deepEqual(
    zuzuQuestMetrics(initial, takeChoice(initial, 'missing'), 'choice'),
    [],
  )
  assert.deepEqual(
    zuzuQuestMetrics(initial, fight(initial, 'strike'), 'battle'),
    [],
  )
  const loaded = decodeSaveCode(encodeSaveCode(page))!
  assert.deepEqual(zuzuQuestMetrics(loaded, loaded, 'choice'), [])
})

test('legacy v1 saves are valid and account progress round trips without double-counting a duplicate reward', () => {
  const story = {
    version: 1,
    run: startRun(1),
    recoverable: null,
    endings: [],
    played: [],
    cast: [],
    scrapbook: [],
  }
  assert.ok(validZuzuAccountSave(story))
  const daily = offeredQuests(book, 'daily', now)[0]!
  const weekly = offeredQuests(book, 'weekly', now)[0]!
  let state = recordQuestMetric(
    emptyQuestState(now),
    daily.metric,
    daily.target,
    now,
  )
  state = recordQuestMetric(state, weekly.metric, weekly.target, now)
  const first = claimQuest(book, state, daily.id, now).state
  const second = claimQuest(book, state, weekly.id, now).state
  const result = mergeZuzuQuestProgress(first, second, now)
  assert.equal(result.stars, daily.stars + weekly.stars)
  assert.equal(mergeZuzuQuestProgress(result, result, now).stars, result.stars)
  assert.equal(claimQuest(book, result, daily.id, now).stars, 0)
  assert.equal(
    result.daily.counts[daily.metric],
    first.daily.counts[daily.metric],
  )
  assert.ok(
    validZuzuAccountSave(
      JSON.parse(JSON.stringify({ ...story, quests: result })),
    ),
  )
  assert.ok(validZuzuQuestProgress(result))
  assert.ok(
    !validZuzuAccountSave({ ...story, quests: { ...result, stars: -1 } }),
  )
  assert.ok(
    !validZuzuAccountSave({
      ...story,
      quests: {
        ...result,
        daily: { ...result.daily, claimed: ['invalid-id'] },
      },
    }),
  )
  const monday = mergeZuzuQuestProgress(
    result,
    null,
    new Date('2026-12-28T08:01:00Z'),
  )
  assert.deepEqual(monday.daily.claimed, [])
  assert.deepEqual(monday.weekly.claimed, [])
  assert.equal(monday.stars, result.stars)
})
