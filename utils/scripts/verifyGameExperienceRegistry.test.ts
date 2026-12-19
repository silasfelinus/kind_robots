// /utils/scripts/verifyGameExperienceRegistry.test.ts
//
// Self-test for utils/gameExperience/registry.ts: which routes count as a
// game arrival (so the generic site welcome stays away) and how the per-game
// skip cookie is read on both the server and the client.
import assert from 'node:assert/strict'

import {
  GAME_EXPERIENCES,
  gameExperienceForPath,
  isGameRoute,
  parseSkippedGameKeys,
} from '../gameExperience/registry.js'

function run(): void {
  assert.equal(gameExperienceForPath('/play/slime-city')?.key, 'slime-city')
  assert.equal(gameExperienceForPath('/play/slime-city/')?.key, 'slime-city')
  assert.equal(
    gameExperienceForPath('/play/slime-city?app=1#deck')?.key,
    'slime-city',
  )
  assert.equal(
    gameExperienceForPath('/play/slime-city/battle')?.key,
    'slime-city',
  )
  assert.equal(gameExperienceForPath('/play/slime-city-pvp'), null)
  assert.equal(gameExperienceForPath('/play/memory')?.key, 'memory-dungeon')
  assert.equal(isGameRoute('/'), false)
  assert.equal(isGameRoute('/dashboard'), false)
  assert.equal(isGameRoute(''), false)

  assert.deepEqual(parseSkippedGameKeys('["slime-city","nope"]'), [
    'slime-city',
  ])
  assert.deepEqual(parseSkippedGameKeys(['memory-dungeon', 'memory-dungeon']), [
    'memory-dungeon',
  ])
  assert.deepEqual(parseSkippedGameKeys('slime-city, memory-dungeon'), [
    'slime-city',
    'memory-dungeon',
  ])
  assert.deepEqual(parseSkippedGameKeys(undefined), [])
  assert.deepEqual(parseSkippedGameKeys('true'), [])

  const keys = GAME_EXPERIENCES.map((game) => game.key)
  assert.equal(new Set(keys).size, keys.length, 'game keys must be unique')
  for (const game of GAME_EXPERIENCES) {
    assert.ok(game.loading.messages.length >= 8, `${game.key} needs a deck`)
  }

  console.log('game experience registry: ok')
}

run()
