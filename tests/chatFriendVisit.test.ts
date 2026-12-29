import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  openerRequest,
  sceneInstruction,
  visitLine,
  visitorName,
  type ChatScene,
} from '../utils/chatFriendEncounter'

const scene: ChatScene = {
  location: { title: 'a pier', blurb: '', imagePath: null },
  vibe: { title: 'cozy', blurb: '', imagePath: null },
  hook: '',
  host: null,
  guest: null,
  handoff: {
    fromName: 'Sabrina Casanova',
    fromThreadId: 12,
    topic: 'boats',
    lines: ['Silas: I like boats'],
  },
}

test('a visit note names the visitor, in old notes too', () => {
  assert.equal(visitorName(visitLine('Tarn')), 'Tarn')
  assert.equal(visitorName(visitLine('Dr. Mora Vale')), 'Dr. Mora Vale')
  assert.equal(
    visitorName('Tarn walked in. Sabrina Casanova stepped away.'),
    'Tarn',
  )
  assert.equal(visitorName('something else'), 'Someone new')
})

test('a visitor is told that the first partner is still there', () => {
  for (const text of [
    sceneInstruction(scene, 'Silas'),
    openerRequest(scene, 'Silas', { host: 'Tarn' }),
  ]) {
    assert.match(text, /Sabrina Casanova is still there/)
    assert.doesNotMatch(text, /has stepped away/)
  }
})
