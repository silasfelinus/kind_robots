/**
 * Superfamous game art is published game art (Silas, 2026-12-11: "Guests
 * should be able to play, so yes, they should be able to see cards. They can
 * be public, it's fine"). Only the game's runtime registry qualifies, only
 * while active and explicitly non-mature, and isPublic is never touched, so
 * galleries keep the owner's choice.
 * Run: npx tsx utils/scripts/verifySuperfamousPublishedArt.test.ts
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SF_ART_IDS } from '../superfamous/art'
import { isPublishedSuperfamousArt } from '../../server/utils/superfamousPublishedArt'

const ids = [...new Set(Object.values(SF_ART_IDS))]
assert.equal(ids.length, 173, 'every delivered Superfamous receipt is listed')

// Every registry image passes when active and explicitly non-mature.
for (const id of ids)
  assert.equal(
    isPublishedSuperfamousArt({ id, isActive: true, isMature: false }),
    true,
    String(id),
  )

// Fail closed: inactive, mature, unknown maturity, and art outside the game.
const sample = ids[0]!
assert.equal(
  isPublishedSuperfamousArt({ id: sample, isActive: false, isMature: false }),
  false,
)
assert.equal(
  isPublishedSuperfamousArt({ id: sample, isActive: null, isMature: false }),
  false,
)
assert.equal(
  isPublishedSuperfamousArt({ id: sample, isActive: true, isMature: true }),
  false,
)
assert.equal(
  isPublishedSuperfamousArt({ id: sample, isActive: true, isMature: null }),
  false,
)
const outside = Math.max(...ids) + 1
assert.equal(
  isPublishedSuperfamousArt({ id: outside, isActive: true, isMature: false }),
  false,
)

const gate = readFileSync('server/utils/superfamousPublishedArt.ts', 'utf8')
assert.doesNotMatch(gate, /isPublic\s*:/, 'gallery visibility is never changed')

// Both file routes serve the same art to logged-out players.
const files = readFileSync('server/routes/images/[...path].get.ts', 'utf8')
assert.match(
  files,
  /if \(image && isPublishedSuperfamousArt\(image\)\) return 'public'/,
)
const inlineFiles = readFileSync(
  'server/api/art/images/[id]/file.get.ts',
  'utf8',
)
assert.match(inlineFiles, /isPublishedSuperfamousArt\(image\) \|\|/)
assert.match(inlineFiles, /publishedGameArt \|\|/)

// The client loader no longer skips guests, and sends a token only when it has one.
const store = readFileSync('stores/superfamousArtStore.ts', 'utf8')
assert.doesNotMatch(store, /if \(!token\) return/)
assert.match(
  store,
  /token \? \{ headers: \{ Authorization: `Bearer \$\{token\}` \} \} : \{\}/,
)

console.log('Superfamous published art verified:', ids.length, 'receipts')
