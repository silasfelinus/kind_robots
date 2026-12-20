import test from 'node:test'
import assert from 'node:assert/strict'
import {
  suggestCostumeSlot,
  readCostumeSelection,
} from '../holodeck/costumeCatalog.ts'
import { parseAppearance, defaultAppearance } from '../holodeck/playerAvatar.ts'
import { DEFAULT_STARTER_PIECES } from '../holodeck/starterCostume.ts'

test('suggests unambiguous wearable slots and does not classify scenery', () => {
  assert.equal(suggestCostumeSlot('cult_shoes_nike_sneakers'), 'footwear')
  assert.equal(suggestCostumeSlot('velvet_jacket'), 'top')
  assert.equal(suggestCostumeSlot('computer rack'), null)
  assert.equal(suggestCostumeSlot('shirt and boots'), null)
})

test('rotation curation is bound to the exact runtime digest', () => {
  const digest = 'a'.repeat(64)
  const row = {
    slot: 'headwear',
    runtimeSha256: digest,
    selectedBy: 1,
    selectedAt: '2026-12-20T00:00:00Z',
  }
  assert.deepEqual(readCostumeSelection(row, digest), row)
  assert.equal(readCostumeSelection(row, 'b'.repeat(64)), null)
  assert.equal(readCostumeSelection({ ...row, slot: 'room' }, digest), null)
})

test('old palettes still parse; only known independent starter pieces persist', () => {
  assert.deepEqual(parseAppearance(defaultAppearance()), defaultAppearance())
  const appearance = {
    ...defaultAppearance(),
    pieces: { ...DEFAULT_STARTER_PIECES, headwear: 'beret' },
  }
  assert.deepEqual(parseAppearance(appearance), appearance)
  assert.throws(() =>
    parseAppearance({
      ...appearance,
      pieces: { ...appearance.pieces, top: 'https://example.com' },
    }),
  )
  assert.throws(() =>
    parseAppearance({
      ...appearance,
      pieces: { ...appearance.pieces, unknown: 'x' },
    }),
  )
})
