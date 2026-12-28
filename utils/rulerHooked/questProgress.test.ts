import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RULER_HOOKED_QUESTS } from '../quests/books/rulerHooked'
import {
  claimQuest,
  emptyQuestState,
  questBookProblems,
  recordQuestMetric,
} from '../quests/engine'
import { questBookBySlug } from '../quests/registry'
import {
  mergeRoyalBackups,
  parseRoyalBackup,
  royalBackup,
} from './accountBackup'
import { mergeRoyalQuestProgress } from './questProgress'

const now = new Date('2026-12-28T10:00:00Z')

test('Ruler registers four daily, four weekly, and five evergreen quests', () => {
  assert.equal(questBookBySlug('ruler-hooked'), RULER_HOOKED_QUESTS)
  assert.deepEqual(questBookProblems(RULER_HOOKED_QUESTS), [])
  assert.deepEqual(
    Object.values(RULER_HOOKED_QUESTS)
      .filter(Array.isArray)
      .map((x) => x.length),
    [4, 4, 5],
  )
})

test('legacy archives load, and the same claim cannot award stars twice across devices', () => {
  const legacy = royalBackup([], {})
  assert.deepEqual(parseRoyalBackup(JSON.stringify(legacy)), legacy)
  let state = recordQuestMetric(emptyQuestState(now), 'reign-ended', 1, now)
  state = claimQuest(RULER_HOOKED_QUESTS, state, 'evergreen-ending', now).state
  const merged = mergeRoyalQuestProgress(state, state, now)!
  assert.equal(merged.stars, 5)
  assert.deepEqual(merged.evergreen.claimed, ['evergreen-ending'])
  assert.equal(
    claimQuest(RULER_HOOKED_QUESTS, merged, 'evergreen-ending', now).stars,
    0,
  )
  const local = { ...legacy, questProgress: merged }
  const parsed = parseRoyalBackup(JSON.stringify(local))
  assert.equal(mergeRoyalBackups(legacy, parsed).questProgress?.stars, 5)
})

test('union preserves distinct claims but does not add overlapping activity totals', () => {
  const empty = emptyQuestState(now)
  let a = recordQuestMetric(empty, 'reign-ended', 1, now)
  a = claimQuest(RULER_HOOKED_QUESTS, a, 'evergreen-ending', now).state
  let b = recordQuestMetric(empty, 'cast-finished', 60, now)
  b = claimQuest(RULER_HOOKED_QUESTS, b, 'evergreen-cast', now).state
  const merged = mergeRoyalQuestProgress(a, b, now)!
  assert.equal(merged.stars, 10)
  assert.equal(merged.evergreen.counts['cast-finished'], 60)
  assert.deepEqual(mergeRoyalQuestProgress(merged, b, now), merged)
})

test('expired local windows reset without erasing evergreen progress', () => {
  const a = recordQuestMetric(emptyQuestState(now), 'fish-landed', 2, now)
  const followingWeek = new Date('2027-01-04T10:00:00Z')
  const merged = mergeRoyalQuestProgress(a, undefined, followingWeek)!
  assert.deepEqual(merged.daily.counts, {})
  assert.deepEqual(merged.weekly.counts, {})
  assert.equal(merged.evergreen.counts['fish-landed'], 2)
})
