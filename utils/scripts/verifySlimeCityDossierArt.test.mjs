import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// Silas, 2026-12-13: "Repaint all 201". Repaints of the character dossiers
// (conductor CHARACTER-DOSSIERS-ROUND-1.yaml) ship only once a contact sheet
// keeps them; dossierArt.json lists each kept repaint and the art it replaced.
const dossierArt = JSON.parse(
  readFileSync(
    new URL('../slimeCity/dossierArt.json', import.meta.url),
    'utf8',
  ),
)
const manifest = readFileSync(
  new URL('../slimeCity/artManifest.ts', import.meta.url),
  'utf8',
)
const slot = (asset, id) => {
  const key = asset.split('/').at(-1)
  const quoted = /^[a-z]\w*$/.test(key) ? key : "'" + key + "'"
  return '\n    ' + quoted + ': ' + id + ','
}

test('every kept dossier repaint is wired at its own card or stage slot', () => {
  const entries = Object.entries(dossierArt.supersedes)
  assert.ok(entries.length > 0)
  assert.ok(entries.length <= 603)
  assert.equal(new Set(entries.map(([, id]) => id)).size, entries.length)
  for (const [asset, id] of entries) {
    assert.match(
      asset,
      /^slime-city\/(cards\/[\w-]+|evolutions\/[\w-]+@\d\w?)$/,
    )
    assert.ok(Number.isInteger(id) && id > 0, asset)
    assert.ok(manifest.includes(slot(asset, id)), asset + ' must ship ' + id)
  }
})

test('a wired repaint replaces the old painting rather than adding beside it', () => {
  for (const [asset, id] of Object.entries(dossierArt.supersedes)) {
    const previous = dossierArt.previous[asset]
    assert.ok(
      Number.isInteger(previous),
      asset + ' records the art it replaced',
    )
    assert.notEqual(previous, id, asset)
    assert.ok(
      !manifest.includes(slot(asset, previous)),
      asset + ' must not still ship ' + previous,
    )
  }
})
