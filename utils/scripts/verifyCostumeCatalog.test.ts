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

test('starter inventory exposes only the exact named CC0 clothing nodes', async () => {
  const { readFileSync } = await import('node:fs')
  const source = JSON.parse(
    readFileSync(
      new URL('../../server/utils/starterCostumeSources.json', import.meta.url),
      'utf8',
    ),
  )
  assert.equal(source.entries.length, 64)
  assert.equal(
    new Set(source.entries.map((row: { path: string }) => row.path)).size,
    64,
  )
  for (const slot of ['top', 'bottom', 'footwear'])
    assert.equal(
      source.entries.filter(
        (row: { suggestedSlot: string }) => row.suggestedSlot === slot,
      ).length,
      21,
    )
  for (const entry of source.entries) {
    assert.equal(entry.license, 'CC0-1.0')
    assert.equal(entry.status, 'curation-candidate')
    assert.match(entry.fileSha256, /^[a-f0-9]{64}$/)
    assert.match(entry.rigCompatibilityKey, /^[a-f0-9]{64}$/)
    assert.equal(entry.path.endsWith('#' + entry.node), true)
    assert.ok(!/sword|pistol|head/i.test(entry.node))
  }
})
