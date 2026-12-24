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
import {
  COMPANION_DEFAULTS,
  CompanionAvatarConflict,
  loadCompanionAvatars,
  parseCompanionUpdate,
  saveCompanionAvatar,
  type CompanionStorage,
} from './companionAvatar'
import { parseMakeover } from './makeover'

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

const makeover = {
  shape: { height: 3, arms: -10, tone: 10, bust: 0, waist: 2, hips: 0 },
  makeup: 'rose',
  freckles: true,
  tattoo: false,
  jewelry: true,
}

function shelf(): CompanionStorage {
  const rows = new Map<string, { revision: number; payload: string }>()
  return {
    read: async (slugs) =>
      slugs.flatMap((slug) => {
        const row = rows.get(slug)
        return row ? [{ slug, ...row }] : []
      }),
    create: async (slug, revision, payload) => {
      if (rows.has(slug)) return false
      rows.set(slug, { revision, payload })
      return true
    },
    update: async (slug, base, revision, payload) => {
      if (rows.get(slug)?.revision !== base) return false
      rows.set(slug, { revision, payload })
      return true
    },
  }
}

test('a makeover is optional, exact and bounded', () => {
  deepEqual(parseMakeover(makeover), makeover)
  for (const wrong of [
    { ...makeover, makeup: 'https://example.test/face.png' },
    { ...makeover, freckles: 1 },
    { ...makeover, note: 'x' },
    { ...makeover, shape: { ...makeover.shape, height: 11 } },
    { ...makeover, shape: { ...makeover.shape, height: 0.5 } },
    { ...makeover, shape: { height: 1 } },
    null,
  ])
    throws(() =>
      parseAvatarUpdate({
        baseRevision: 0,
        appearance: { ...defaultAppearance(), makeover: wrong },
      }),
    )
})

test('each account keeps its own sisters and starts from the house look', async () => {
  const house = shelf()
  const ann = shelf()
  const bo = shelf()
  const slugs = ['serendipity', 'sabrina'] as const
  const dress = (makeup: string, baseRevision: number) =>
    parseCompanionUpdate({
      baseRevision,
      appearance: {
        ...COMPANION_DEFAULTS.sabrina,
        head: { ...DEFAULT_HEAD_FEATURES, hairstyle: 'victoryrolls' },
        makeover: { ...makeover, makeup },
      },
    })
  const sabrina = async (own: CompanionStorage | null) => {
    const row = (await loadCompanionAvatars(house, slugs, own))[1]!
    return [row.revision, row.appearance.makeover?.makeup, row.editable]
  }
  deepEqual(await sabrina(ann), [0, undefined, true])
  await saveCompanionAvatar(house, 'sabrina', 1, dress('gold', 0))
  deepEqual(await sabrina(null), [1, 'gold', true])
  deepEqual(await sabrina(ann), [0, 'gold', true])

  await saveCompanionAvatar(ann, 'sabrina', 2, dress('neon', 0))
  await saveCompanionAvatar(house, 'sabrina', 1, dress('noir', 1))
  deepEqual(await sabrina(ann), [1, 'neon', true])
  deepEqual(await sabrina(bo), [0, 'noir', true])
  await rejects(
    saveCompanionAvatar(ann, 'sabrina', 2, dress('soft', 0)),
    CompanionAvatarConflict,
  )
})
