import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MALARIA_STAGES,
  malariaProgressComplete,
  malariaStage,
  malariaUnlockedStage,
} from '../utils/malariaProgressRules'

test('regular Malaria pitches occupy fixed disjoint stages', () => {
  const all = MALARIA_STAGES.flat()
  assert.deepEqual(
    MALARIA_STAGES.map((group) => group.length),
    [26, 47, 47],
  )
  assert.equal(new Set(all).size, all.length)
  assert.equal(malariaStage('not-a-pitch'), -1)
  assert.equal(malariaProgressComplete(all), true)
  assert.equal(malariaProgressComplete(all.slice(1)), false)
})

test('duplicates, unknown entries and already-accessible later pitches never satisfy earlier stages', () => {
  const [first = [], second = [], third = []] = MALARIA_STAGES
  assert.equal(
    malariaUnlockedStage([...first.slice(1), ...second, ...third]),
    0,
  )
  assert.equal(
    malariaUnlockedStage([...Array(26).fill(first[0]), 'unknown']),
    0,
  )
  assert.equal(malariaUnlockedStage(first), 1)
  assert.equal(
    malariaUnlockedStage([...first, ...second.slice(1), ...third]),
    1,
  )
  assert.equal(malariaUnlockedStage([...first, ...second]), 2)
  assert.equal(malariaProgressComplete([...first, ...second]), false)
})
