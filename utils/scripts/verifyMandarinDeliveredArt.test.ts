// /utils/scripts/verifyMandarinDeliveredArt.test.ts
//
// mandarin-tutor/t-032: the tutor must not request v2 card art that was never
// delivered, and must not call the signed-in points endpoint for a guest.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import {
  MANDARIN_DELIVERED_V2_CARD_TOKENS,
  isMandarinV2CardDelivered,
} from '../../server/utils/mandarinDeliveredArt.js'

// The HSK1 的 card the 2026-12-06 audit caught 404ing is not delivered.
assert.equal(isMandarinV2CardDelivered('1f4435266e40f0d51afd89c2'), false)

// Membership is by normalized token, and an explicit registry is honoured.
const delivered = new Set(['abc123'])
assert.equal(isMandarinV2CardDelivered(' ABC123 ', delivered), true)
assert.equal(isMandarinV2CardDelivered('abc124', delivered), false)

// Registry entries are 24-char lowercase hex tokens (sha256(cardKey)[:24]).
for (const token of MANDARIN_DELIVERED_V2_CARD_TOKENS) {
  assert.match(token, /^[0-9a-f]{24}$/, `bad delivered token ${token}`)
}

// The manifest exposes the flag, and the store only probes delivered entries
// and skips the points call without a session.
const manifestSource = readFileSync(
  'server/utils/mandarinIllustrationManifest.ts',
  'utf8',
)
assert.match(
  manifestSource,
  /delivered: decision\.strategy === 'illustrate' && isMandarinV2CardDelivered\(token\)/,
)

const storeSource = readFileSync('stores/mandarinTutorStore.ts', 'utf8')
assert.match(
  storeSource,
  /if \(entry\.delivered === true\) urls\[key\] = imageUrl/,
)
const loadPoints = storeSource.slice(
  storeSource.indexOf('async function loadPoints()'),
  storeSource.indexOf("'/api/mandarin/points'"),
)
assert.match(
  loadPoints,
  /if \(!userStore\.token && !userStore\.user\?\.token\) return/,
)

console.log('mandarin delivered-art and guest points guards: ok')
