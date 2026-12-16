import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  AvatarConflict,
  defaultAppearance,
  defaultAvatar,
  parseAvatar,
  parseAvatarUpdate,
  loadPlayerAvatar,
  savePlayerAvatar,
  type AvatarStorage,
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
    assert.throws(() =>
      parseAvatarUpdate({ baseRevision: 0, appearance: invalid }),
    )
  }
  assert.throws(() => parseAvatarUpdate({ baseRevision: 0.5, appearance }))
  assert.throws(() =>
    parseAvatarUpdate({ baseRevision: 0, appearance, userId: 8 }),
  )
})

test('account storage isolates users, rejects stale writes and resets without losing revision', async () => {
  const rows = new Map<number, { revision: number; payload: string }>()
  const storage: AvatarStorage = {
    async read(id) {
      return rows.get(id) ?? null
    },
    async create(id, revision, payload) {
      if (rows.has(id)) return false
      rows.set(id, { revision, payload })
      return true
    },
    async update(id, baseRevision, revision, payload) {
      if (rows.get(id)?.revision !== baseRevision) return false
      rows.set(id, { revision, payload })
      return true
    },
  }
  const appearance = { ...defaultAppearance(), hair: '#123456' }
  const update = parseAvatarUpdate({ baseRevision: 0, appearance })
  assert.deepEqual(await loadPlayerAvatar(storage, 1), defaultAvatar())
  const saved = await savePlayerAvatar(storage, 1, update)
  assert.equal(saved.revision, 1)
  assert.deepEqual(await loadPlayerAvatar(storage, 1), saved)
  assert.deepEqual(await loadPlayerAvatar(storage, 2), defaultAvatar())
  await assert.rejects(savePlayerAvatar(storage, 1, update), AvatarConflict)
  const reset = await savePlayerAvatar(
    storage,
    1,
    parseAvatarUpdate({ baseRevision: 1, appearance: null }),
  )
  assert.equal(reset.revision, 2)
  assert.deepEqual(reset.appearance, defaultAppearance())
  await assert.rejects(
    savePlayerAvatar(
      storage,
      1,
      parseAvatarUpdate({ baseRevision: 1, appearance }),
    ),
    AvatarConflict,
  )
  assert.deepEqual(await loadPlayerAvatar(storage, 1), reset)
  assert.equal((await savePlayerAvatar(storage, 2, update)).revision, 1)
})
