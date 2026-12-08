/**
 * Curated Space Couch art is published game art (Silas, 2026-12-08: "yes,
 * serve curated Space Couch art to all players"). Only the game's curated
 * runtime maps qualify, only while active and explicitly non-mature, and
 * isPublic is never touched, so galleries keep the owner's choice.
 * Run: npx tsx utils/scripts/verifySpaceCouchPublishedArt.test.ts
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { COUCH_PAINTED_ART_IDS } from '../gameOfCaptains/paintedArt'
import { COUCH_TRIO_ART_IDS } from '../gameOfCaptains/trioPaintings'
import { COUCH_CONSEQUENCE_ART_IDS } from '../gameOfCaptains/consequencePaintings'
import { COUCH_EXPEDITION_ART_IDS } from '../gameOfCaptains/multiplayer/expeditionPaintings'

const gate = readFileSync('server/utils/spaceCouchPublishedArt.ts', 'utf8')
assert.match(gate, /image\.isActive !== true \|\| image\.isMature !== false/)
assert.match(gate, /Object\.values\(COUCH_PAINTED_ART_IDS\)/)
assert.match(gate, /Object\.values\(COUCH_TRIO_ART_IDS\)/)
assert.match(gate, /resolveCouchAlienArtEntries\(\)/)
assert.match(gate, /isActive: true,\s*isMature: false/)
assert.doesNotMatch(gate, /isPublic\s*:/, 'gallery visibility is never changed')

// Every painted map reaches the published manifest.
for (const [key, id] of Object.entries({
  ...COUCH_CONSEQUENCE_ART_IDS,
  ...COUCH_EXPEDITION_ART_IDS,
}))
  assert.equal(COUCH_PAINTED_ART_IDS[key], id, key)
assert.ok(Object.keys(COUCH_PAINTED_ART_IDS).length > 1000)
assert.ok(Object.keys(COUCH_TRIO_ART_IDS).length > 0)

// The routes keep the viewer rule and add only the published game-art rule.
for (const route of [
  'server/api/game-of-captains/onboarding-art.get.ts',
  'server/api/game-of-captains/alien-art.get.ts',
  'server/api/game-of-captains/trio-art.get.ts',
]) {
  const text = readFileSync(route, 'utf8')
  assert.match(
    text,
    /\{ OR: \[buildArtImageWhere\(access\), PUBLISHED_COUCH_ART_WHERE\] \}/,
    route,
  )
  assert.match(text, /\{ id: \{ in: /, route + ' stays limited to its own map')
}

// The file gate serves the same art to logged-out players.
const files = readFileSync('server/routes/images/[...path].get.ts', 'utf8')
assert.match(
  files,
  /if \(image && \(await isPublishedSpaceCouchArt\(image\)\)\) return 'public'/,
)

const inlineFiles = readFileSync(
  'server/api/art/images/[id]/file.get.ts',
  'utf8',
)
assert.match(inlineFiles, /await isPublishedSpaceCouchArt\(image\)/)
assert.match(inlineFiles, /publishedGameArt \|\|/)

console.log(
  'Space Couch published art verified:',
  Object.keys(COUCH_PAINTED_ART_IDS).length,
  'painted keys,',
  Object.keys(COUCH_TRIO_ART_IDS).length,
  'trio keys',
)
