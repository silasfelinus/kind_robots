import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dockButtonVisible } from '../utils/chatFriendDock'

const visible = (path: string) =>
  dockButtonVisible({
    allowed: true,
    enabled: true,
    showChatButton: true,
    path,
  })

test('Play pages do not show the floating messaging launcher', () => {
  for (const path of [
    '/play/slime-city',
    '/play/slime-city/?app=1#battle',
    '/play/memory-dungeon',
    '/play/arcade/lantern-swarm',
  ]) {
    assert.equal(visible(path), false, path)
  }
})

test('leaving a game restores the launcher only where already allowed', () => {
  for (const path of ['/play', '/play/?tab=games', '/dashboard']) {
    assert.equal(visible(path), true, path)
  }
  assert.equal(visible('/admin/serendipity?chat=3'), false)
  assert.equal(
    dockButtonVisible({
      allowed: true,
      enabled: true,
      showChatButton: false,
      path: '/dashboard',
    }),
    false,
  )
})

test('Art Queue stays clear of the floating Messages launcher', () => {
  for (const path of ['/artjob', '/artjob/?jobId=44', '/admin/artjob']) {
    assert.equal(visible(path), false, path)
  }
  assert.equal(visible('/admin/art-review'), true)
})
