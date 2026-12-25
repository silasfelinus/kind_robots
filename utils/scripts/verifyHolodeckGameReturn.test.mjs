import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canReturnToHolodeckHistory,
  HOLODECK_GAME_RETURN,
  showHolodeckGameReturn,
} from '../holodeckGameReturn.ts'

test('only exact handoff marker on real game routes shows the link', () => {
  assert.ok(showHolodeckGameReturn('/play/arcade', 'holodeck'))
  assert.ok(showHolodeckGameReturn('/play/slime-city/', 'holodeck'))
  assert.ok(showHolodeckGameReturn('/play/game-of-captains', 'holodeck'))
  assert.equal(
    showHolodeckGameReturn('/play/arcade', ['holodeck', 'other']),
    false,
  )
  assert.equal(showHolodeckGameReturn('/play/arcade', null), false)
  for (const path of [
    '/play',
    '/play/holodeck',
    '/play/holodeck/gallery',
    '/play/slime-city/else',
    '/play/video-generator',
    '/play/mandarin',
    '/play/hybridizer',
    '/art',
    '/admin/holodeck',
  ])
    assert.equal(showHolodeckGameReturn(path, 'holodeck'), false, path)
})

test('browser back only targets the immediate verified Holodeck handoff', () => {
  assert.ok(
    canReturnToHolodeckHistory('https://holodeck.kindrobots.org/', null, 2),
  )
  assert.equal(
    canReturnToHolodeckHistory(
      'https://holodeck.kindrobots.org/',
      '/play/arcade',
      3,
    ),
    false,
  )
  assert.equal(
    canReturnToHolodeckHistory('https://holodeck.kindrobots.org/', null, 1),
    false,
  )
  for (const referrer of [
    '',
    'http://holodeck.kindrobots.org/',
    'https://holodeck.kindrobots.org.evil.test/',
    'https://evil.test/@holodeck.kindrobots.org/',
    'https://guest@holodeck.kindrobots.org/',
  ])
    assert.equal(canReturnToHolodeckHistory(referrer, null, 6), false, referrer)
  assert.equal(
    HOLODECK_GAME_RETURN,
    'https://holodeck.kindrobots.org/?resume=game',
  )
})
