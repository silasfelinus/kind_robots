import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MALARIA_STAGES } from '../utils/malariaProgressRules'
import {
  canDiscoverClub,
  nextClubState,
  normalizeClubName,
} from '../server/utils/rainbowClubRules'

test('one missing regular pitch cannot be replaced by duplicates or an old unlock', () => {
  const all = MALARIA_STAGES.flat()
  assert.equal(canDiscoverClub(all), true)
  assert.equal(
    canDiscoverClub([...all.slice(1), all[1], 'legacy-secret']),
    false,
  )
  assert.equal(canDiscoverClub({ visited: all }), false)
})

test('normalized correct names invite without joining; join is explicit and monotonic', () => {
  assert.equal(normalizeClubName('  Night    Heron  '), 'night heron')
  assert.equal(nextClubState(undefined, 'guess', false), null)
  assert.equal(nextClubState(undefined, 'join', false), null)
  assert.equal(nextClubState(undefined, 'guess', true), 'invited')
  assert.equal(nextClubState('invited', 'join', false), 'joined')
  assert.equal(nextClubState('joined', 'guess', true), 'joined')
  assert.equal(nextClubState('joined', 'join', false), 'joined')
})
