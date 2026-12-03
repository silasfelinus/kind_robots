import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const curation = JSON.parse(
  readFileSync(
    new URL('../slimeCity/anarkissArtCuration.json', import.meta.url),
    'utf8',
  ),
)
const manifest = readFileSync(
  new URL('../slimeCity/artManifest.ts', import.meta.url),
  'utf8',
)
// The 2026-12-02 PT design pass (designPassArt.json) repaints some slots with
// reviewed named-character art; such a slot must carry that painting instead.
const designPass = JSON.parse(
  readFileSync(
    new URL('../slimeCity/designPassArt.json', import.meta.url),
    'utf8',
  ),
).supersedes
const wiredAt = (asset, id) => {
  const key = asset.split('/').at(-1)
  return (
    manifest.includes("'" + key + "': " + id + ',') ||
    manifest.includes(' ' + key + ': ' + id + ',')
  )
}
// The 2026-12-03 PT round-three goth cirque redesign (slime-city/t-075)
// repaints the slots whose verdict is adopt.
const roundThree = curation.roundThree.entries
const redesigned = new Map(
  roundThree
    .filter((e) => e.verdict === 'adopt')
    .map((e) => [e.asset, e.imageId]),
)
const superseded = (asset) => {
  const id = designPass[asset] ?? redesigned.get(asset)
  return Boolean(id) && wiredAt(asset, id)
}

// slime-city/t-052: every ANARKISS-CARDS-ROUND-2 render carries a reviewed
// verdict, and the manifest ships exactly the keepers at their own slot.
test('ANARKISS round 2 art is contact-sheet curated, one verdict per render', () => {
  const entries = curation.entries
  assert.equal(entries.length, 102)
  assert.equal(
    entries.filter((e) => e.asset.startsWith('slime-city/cards/')).length,
    40,
  )
  assert.equal(
    entries.filter((e) => e.asset.startsWith('slime-city/evolutions/')).length,
    62,
  )
  assert.equal(new Set(entries.map((e) => e.asset)).size, entries.length)
  assert.deepEqual(
    entries.map((e) => e.imageId).sort((a, b) => a - b),
    Array.from({ length: 102 }, (_, i) => 269690 + i),
  )
  for (const entry of entries) {
    assert.ok(['keep', 'redo'].includes(entry.verdict), entry.asset)
    const key = entry.asset.split('/').at(-1)
    const quoted = /^[a-z]\w*$/.test(key) ? key : "'" + key + "'"
    const slot = quoted + ': ' + entry.imageId + ','
    if (entry.verdict === 'keep') {
      assert.ok(
        manifest.includes(slot) || superseded(entry.asset),
        entry.asset + ' keeper must be wired',
      )
    } else {
      assert.ok(
        !manifest.includes(': ' + entry.imageId + ','),
        entry.asset + ' must not ship rejected art ' + entry.imageId,
      )
    }
  }
})

// slime-city/t-075: every ANARKISS-REDESIGN-ROUND-3 render is compared with
// the painting it would replace. An adopted redesign ships at its own slot; a
// kept slot still ships its current painting and never the redesign.
test('ANARKISS round 3 redesign is curated per slot against the current art', () => {
  assert.equal(roundThree.length, 122)
  assert.equal(
    roundThree.filter((e) => e.asset.startsWith('slime-city/cards/')).length,
    40,
  )
  assert.equal(new Set(roundThree.map((e) => e.asset)).size, 122)
  assert.equal(new Set(roundThree.map((e) => e.imageId)).size, 122)
  assert.equal(roundThree.filter((e) => e.verdict === 'adopt').length, 88)
  for (const entry of roundThree) {
    assert.ok(['adopt', 'keep-current'].includes(entry.verdict), entry.asset)
    if (entry.verdict === 'adopt') {
      assert.ok(
        wiredAt(entry.asset, entry.imageId),
        entry.asset + ' redesign must be wired',
      )
    } else {
      assert.ok(entry.reason, entry.asset + ' keeps current art for a reason')
      assert.ok(
        wiredAt(entry.asset, entry.currentImageId),
        entry.asset + ' must keep its current painting',
      )
      assert.ok(
        !manifest.includes(': ' + entry.imageId + ','),
        entry.asset + ' must not ship the unpicked redesign ' + entry.imageId,
      )
    }
  }
})
