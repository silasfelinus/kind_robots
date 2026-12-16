import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  defaultAppearance,
  defaultAvatar,
  parseAvatar,
  parseAvatarUpdate,
} from '../holodeck/playerAvatar'

test('avatar defaults are fresh and reset preserves the requested revision', () => {
  const first = defaultAvatar()
  first.appearance.hair = '#ffffff'
  assert.notEqual(defaultAvatar().appearance.hair, first.appearance.hair)
  assert.deepEqual(parseAvatarUpdate({ baseRevision: 7, appearance: null }), {
    baseRevision: 7,
    appearance: defaultAppearance(),
  })
})

test('avatar wire data is versioned, normalized and contains no profile identity', () => {
  const avatar = defaultAvatar()
  avatar.appearance.skin = '#AABBCC'
  assert.equal(parseAvatar(avatar).appearance.skin, '#aabbcc')
  assert.throws(() => parseAvatar({ ...avatar, userId: 8 }))
  assert.throws(() => parseAvatar({ ...avatar, version: 2 }))
  assert.throws(() => parseAvatar({ ...avatar, revision: -1 }))
})

test('rejects arbitrary body references, malformed colors and unexpected fields', () => {
  const appearance = defaultAppearance()
  for (const invalid of [
    { ...appearance, body: 'https://example.test/model.glb' },
    { ...appearance, outfit: 'red' },
    { ...appearance, gloves: '#12345678' },
    { ...appearance, assetId: 'unknown' },
  ]) {
    assert.throws(() => parseAvatarUpdate({ baseRevision: 0, appearance: invalid }))
  }
  assert.throws(() => parseAvatarUpdate({ baseRevision: 0.5, appearance }))
  assert.throws(() => parseAvatarUpdate({ baseRevision: 0, appearance, userId: 8 }))
})
