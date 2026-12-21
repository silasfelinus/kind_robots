import { deepEqual, rejects, throws } from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_HEAD_FEATURES, parseHeadFeatures } from './headFeatures'
import {
  AvatarConflict,
  defaultAppearance,
  loadPlayerAvatar,
  parseAvatarUpdate,
  savePlayerAvatar,
  type AvatarStorage,
} from './playerAvatar'
import { parseCompanionUpdate } from './companionAvatar'

test('head choices round trip through the existing revisioned avatar store', async () => {
  let row: { revision: number; payload: string } | null = null
  const storage: AvatarStorage = {
    read: async (id) => (id === 1 ? row : null),
    create: async (id, revision, payload) => {
      if (id !== 1 || row) return false
      row = { revision, payload }
      return true
    },
    update: async (id, base, revision, payload) => {
      if (id !== 1 || row?.revision !== base) return false
      row = { revision, payload }
      return true
    },
  }
  const head = parseHeadFeatures({
    ...DEFAULT_HEAD_FEATURES,
    hairstyle: 'curls',
    eyes: 'round',
    beard: 'goatee',
    iris: 'green',
  })
  const appearance = { ...defaultAppearance(), head }
  const update = parseAvatarUpdate({ baseRevision: 0, appearance })
  await savePlayerAvatar(storage, 1, update)
  deepEqual((await loadPlayerAvatar(storage, 1)).appearance, appearance)
  deepEqual(
    (await loadPlayerAvatar(storage, 2)).appearance,
    defaultAppearance(),
  )
  await rejects(savePlayerAvatar(storage, 1, update), AvatarConflict)
  const reset = parseAvatarUpdate({ baseRevision: 1, appearance: null })
  deepEqual(
    (await savePlayerAvatar(storage, 1, reset)).appearance,
    defaultAppearance(),
  )
  deepEqual(
    parseCompanionUpdate({ baseRevision: 1, appearance }).appearance,
    appearance,
  )
})

test('head slots are optional, exact and allowlisted', () => {
  const appearance = defaultAppearance()
  deepEqual(
    parseAvatarUpdate({ baseRevision: 0, appearance }).appearance,
    appearance,
  )
  for (const head of [
    { ...DEFAULT_HEAD_FEATURES, hairstyle: 'https://example.test/model' },
    { ...DEFAULT_HEAD_FEATURES, iris: 'unknown' },
    { ...DEFAULT_HEAD_FEATURES, privateId: 1 },
    { hairstyle: 'curls' },
  ]) {
    throws(() =>
      parseAvatarUpdate({
        baseRevision: 0,
        appearance: { ...appearance, head },
      }),
    )
  }
})
