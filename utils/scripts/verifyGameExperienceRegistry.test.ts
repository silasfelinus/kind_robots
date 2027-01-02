// /utils/scripts/verifyGameExperienceRegistry.test.ts
//
// Self-test for utils/gameExperience/registry.ts: which routes count as a
// game arrival (so the generic site welcome stays away), how the per-game
// skip cookie is read on both the server and the client, and that every How
// to Play guide can be shown in the shared dialog with its pictures present.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import {
  GAME_EXPERIENCES,
  gameExperienceForPath,
  isGameRoute,
  parseSkippedGameKeys,
} from '../gameExperience/registry.js'

// `/images/...` is the media mount, which is not in the repository.
const pictureIsMissing = (path: string): boolean =>
  !path.startsWith('/images/') &&
  !existsSync(fileURLToPath(new URL(`../../public${path}`, import.meta.url)))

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

  for (const { key, guide } of GAME_EXPERIENCES) {
    if (!guide) continue
    const { steps, welcome } = guide
    assert.ok(steps.length >= 3 && steps.length <= 7, `${key} guide length`)
    assert.equal(
      new Set(steps.map((step) => step.key)).size,
      steps.length,
      `${key} guide step keys must be unique`,
    )
    for (const step of steps) {
      const label = `${key}/${step.key}`
      assert.ok(step.image || step.icon, `${label} needs a picture or icon`)
      if (!step.image) continue
      assert.ok(step.imageAlt, `${label} needs alt text`)
      assert.ok(!pictureIsMissing(step.image), `${label} picture missing`)
    }
    if (welcome?.portrait)
      assert.ok(!pictureIsMissing(welcome.portrait), `${key} portrait missing`)
  }

  console.log('game experience registry: ok')
}

run()
