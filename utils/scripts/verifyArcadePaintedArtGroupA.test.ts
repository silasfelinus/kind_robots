// Painted gameplay art, cabinet group A (conductor kr-arcade t-192): the painted paths the code
// reads are exactly the ones requested in conductor's projects/kr-arcade/art/CABINET-PAINTED-A.yaml,
// so every request is wired and nothing is drawn that was never requested. The expected list below
// mirrors the ledger; when the ledger is reachable (CABINET_PAINTED_A_LEDGER, or a sibling conductor
// checkout) its image_path rows are read and compared too. Also checks the trimmed-sprite helper.
//
//   npx tsx utils/scripts/verifyArcadePaintedArtGroupA.test.ts
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'
import { PAINTED_ART as BLASTER } from '../arcade/butterflyBlaster/paintedArt'
import { PAINTED_ART as JOUST } from '../arcade/butterflyJoust/paintedArt'
import { PAINTED_ART as CRATES } from '../arcade/games/crateStackShuffle'
import { PAINTED_ART as DUNES } from '../arcade/games/duneDiggerDash'
import { PAINTED_ART as LAMPS } from '../arcade/games/lampLighterRun'
import { PAINTED_ART as QUILT } from '../arcade/games/quiltQuest'
import { PAINTED_ART as PRIZE } from '../arcade/prizeShow/paintedArt'
import { PAINTED_ART as SUDS } from '../arcade/sinkSuds/paintedArt'
import { arcadeArt, opaqueBounds, pixelSpriteBox } from '../arcade/paintedArt'

import { pixelSprite } from '../arcade/snes'

const EXPECTED: Record<string, readonly string[]> = {
  'prize-show-panic': [
    'floor-studio',
    'floor-kitchen',
    'floor-concert',
    'sparkle',
    'crasher-grabber',
    'crasher-conga',
    'crasher-bouncer',
    'prize-toaster',
    'prize-cash',
    'prize-car',
  ],
  'sink-suds': [
    'counter-kitchen',
    'counter-bath',
    'counter-laundry',
    'pest-mite',
    'pest-brush',
    'pest-gremlin',
    'soap-bar',
    'rubber-duck',
  ],
  'butterfly-blaster': [
    'night-savanna',
    'night-terraces',
    'night-delta',
    'butterfly',
    'mosquito',
    'malaria-cloud',
    'bed-net',
    'ami',
  ],
  'butterfly-joust': [
    'sky-sunset',
    'sky-meadow',
    'sky-orchard',
    'rider',
    'moth-rider',
    'cocoon',
    'frog',
  ],
  'quilt-quest': [
    'cloth-midnight',
    'cloth-sky',
    'cloth-teal',
    'needle-bot',
    'tangle',
    'thimble',
    'spool',
    'pin',
    'magnet',
    'treadle',
  ],
  'crate-stack-shuffle': ['bay-night', 'bay-dock', 'bay-freight', 'stacker'],
  'dune-digger-dash': [
    'dune-gold',
    'dune-rose',
    'dune-moon',
    'digger',
    'sand-sprite',
    'boulder',
  ],
  'lamp-lighter-run': [
    'street-midnight',
    'street-harbour',
    'street-ember',
    'wick',
    'gloom-ball',
    'lamp',
  ],
}

/** Every string leaf of a manifest object. */
function paths(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (value && typeof value === 'object')
    return Object.values(value).flatMap(paths)
  return []
}

const manifests: Record<string, unknown> = {
  'prize-show-panic': PRIZE,
  'sink-suds': SUDS,
  'butterfly-blaster': BLASTER,
  'butterfly-joust': JOUST,
  'quilt-quest': QUILT,
  'crate-stack-shuffle': CRATES,
  'dune-digger-dash': DUNES,
  'lamp-lighter-run': LAMPS,
}

const expectedAll: string[] = []
for (const [cabinet, names] of Object.entries(EXPECTED)) {
  const expected = names.map((n) => arcadeArt(cabinet, n)).sort()
  expectedAll.push(...expected)
  const used = paths(manifests[cabinet])
  assert.equal(
    new Set(used).size,
    used.length,
    `${cabinet}: a painted path is listed twice`,
  )
  assert.deepEqual(
    [...used].sort(),
    expected,
    `${cabinet}: painted paths in code differ from the requested art`,
  )
  for (const p of used)
    assert.match(p, new RegExp(`^/images/arcade/${cabinet}/[a-z0-9-]+\\.webp$`))
}
assert.equal(expectedAll.length, 59)

// The conductor ledger, when this checkout sits next to one.
const ledgerPath =
  process.env.CABINET_PAINTED_A_LEDGER ||
  path.resolve(
    process.cwd(),
    '../conductor/projects/kr-arcade/art/CABINET-PAINTED-A.yaml',
  )
if (existsSync(ledgerPath)) {
  const ledger = parse(readFileSync(ledgerPath, 'utf8')) as {
    requests?: Array<{ image_path?: string; status?: string }>
  }
  // Rows rejected in review are not wired; their cabinets keep the code-drawn art.
  const requested = (ledger.requests ?? [])
    .filter((r) => r.status !== 'rejected')
    .map((r) => String(r.image_path ?? '').replace(/^public/, ''))
    .sort()
  assert.deepEqual(
    requested,
    [...expectedAll].sort(),
    'CABINET-PAINTED-A.yaml requests differ from the paths the cabinets read',
  )
  console.log(`ledger cross-check: ${requested.length} requests match`)
} else {
  console.log('ledger cross-check skipped (no CABINET-PAINTED-A.yaml found)')
}

// The trimmed stand-in: drawSprite's box, and the opaque bounds of a keyed sprite.
const sprite = pixelSprite(['.XX.', 'XXXX', '.XX.'], { X: '#ffffff' })
const sw = sprite.width
const sh = sprite.height
assert.deepEqual(pixelSpriteBox(sprite, 10, 20, { anchor: 'feet', scale: 2 }), {
  x: 10 - sw,
  y: 20 - sh * 2,
  w: sw * 2,
  h: sh * 2,
})
assert.deepEqual(pixelSpriteBox(sprite, 10, 20, { anchor: 'topleft' }), {
  x: 10,
  y: 20,
  w: sw,
  h: sh,
})
const data = new Uint8ClampedArray(6 * 5 * 4)
for (const [x, y] of [
  [2, 1],
  [4, 3],
])
  data[(y! * 6 + x!) * 4 + 3] = 255
assert.deepEqual(opaqueBounds(data, 6, 5), { x: 2, y: 1, w: 3, h: 3 })
assert.deepEqual(opaqueBounds(new Uint8ClampedArray(16), 2, 2), {
  x: 0,
  y: 0,
  w: 2,
  h: 2,
})

console.log('verifyArcadePaintedArtGroupA: ok')
