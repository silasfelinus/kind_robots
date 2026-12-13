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
// The 2026-12-13 dossier repaint (dossierArt.json, Silas: "Repaint all 201")
// supersedes earlier keepers at a slot with a contact-sheet kept repaint.
const dossier = JSON.parse(
  readFileSync(
    new URL('../slimeCity/dossierArt.json', import.meta.url),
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
// The 2026-12-07 PT round-five per-card palettes repaint the round three
// slots whose verdict is adopt.
const roundFive = curation.roundFive.entries
const repainted = new Map(
  roundFive
    .filter((e) => e.verdict === 'adopt')
    .map((e) => [e.asset, e.imageId]),
)
const superseded = (asset) => {
  const ids = [
    designPass[asset],
    redesigned.get(asset),
    repainted.get(asset),
    dossier[asset],
  ]
  return ids.some((id) => Boolean(id) && wiredAt(asset, id))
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
        wiredAt(entry.asset, entry.imageId) ||
          wiredAt(entry.asset, repainted.get(entry.asset)) ||
          wiredAt(entry.asset, dossier[entry.asset]),
        entry.asset + ' redesign (or its round five palette) must be wired',
      )
    } else {
      assert.ok(entry.reason, entry.asset + ' keeps current art for a reason')
      assert.ok(
        wiredAt(entry.asset, entry.currentImageId) ||
          wiredAt(entry.asset, designPass[entry.asset]) ||
          wiredAt(entry.asset, dossier[entry.asset]),
        entry.asset +
          ' must keep its current painting (or its design-pass repaint)',
      )
      assert.ok(
        !manifest.includes(': ' + entry.imageId + ','),
        entry.asset + ' must not ship the unpicked redesign ' + entry.imageId,
      )
    }
  }
})

// Silas, 2026-12-07 PT: "They can't all look like they're from the same five
// minute dance number." Every ANARKISS-PALETTE-ROUND-5 render is compared with
// the painting live at its slot: an adopted palette ships there, a kept slot
// keeps its live painting and never ships the round five render.
test('ANARKISS round 5 palettes are curated per slot against the live art', () => {
  assert.equal(roundFive.length, 122)
  assert.equal(new Set(roundFive.map((e) => e.asset)).size, 122)
  assert.equal(new Set(roundFive.map((e) => e.imageId)).size, 122)
  const byAsset = new Map(roundThree.map((e) => [e.asset, e]))
  for (const entry of roundFive) {
    assert.ok(byAsset.has(entry.asset), entry.asset + ' is a round three slot')
    assert.ok(['adopt', 'keep-current'].includes(entry.verdict), entry.asset)
    assert.ok(entry.reason, entry.asset + ' needs a review reason')
    if (entry.verdict === 'adopt') {
      assert.equal(byAsset.get(entry.asset).verdict, 'adopt', entry.asset)
      assert.ok(
        wiredAt(entry.asset, entry.imageId) ||
          wiredAt(entry.asset, dossier[entry.asset]),
        entry.asset + ' wired',
      )
    } else {
      assert.ok(
        wiredAt(entry.asset, entry.currentImageId) ||
          wiredAt(entry.asset, designPass[entry.asset]) ||
          wiredAt(entry.asset, dossier[entry.asset]),
        entry.asset +
          ' must keep its live painting (or its design-pass repaint)',
      )
      assert.ok(
        !manifest.includes(': ' + entry.imageId + ','),
        entry.asset + ' must not ship the unpicked palette ' + entry.imageId,
      )
    }
  }
  // Variety: the adopted cards span many palettes, the crew violet a few.
  const palettes = new Set(
    roundFive.filter((e) => e.verdict === 'adopt').map((e) => e.palette),
  )
  assert.ok(palettes.size >= 10, 'palettes: ' + [...palettes].join(', '))
})
