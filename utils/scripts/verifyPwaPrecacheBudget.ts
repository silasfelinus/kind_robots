// /utils/scripts/verifyPwaPrecacheBudget.ts
//
// Kind Robots is installable, not a full offline app. Pages are SSR/API-driven,
// so precaching every built JS chunk buys no offline refresh while forcing every
// install/update to download the whole feature graph. Keep Workbox limited to
// stable install chrome unless the product explicitly adopts an offline mode.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  isSlimeCityInstallRoute,
  SLIME_CITY_MANIFEST,
} from '../slimeCity/installIdentity'

const config = await readFile('nuxt.config.ts', 'utf8')
const workbox = config.match(/workbox:\s*\{([\s\S]*?)\n\s*\},\n\s*\},/m)?.[1] ?? ''

assert.ok(workbox, 'nuxt.config.ts must keep an explicit Workbox configuration')
assert.doesNotMatch(
  workbox,
  /\*\.\{[^}]*\b(?:js|css)\b[^}]*\}|\*\.js|\*\.css/,
  'PWA precache must not glob built JS/CSS; route-local bundles load on demand',
)
assert.match(workbox, /icon-192x192\.png/)
assert.match(workbox, /icon-512x512\.png/)
assert.match(workbox, /apple-touch-icon\.png/)
assert.match(workbox, /navigateFallback:\s*null/)

console.log(
  'PWA precache budget verified: install chrome only; no whole-product JS/CSS precache.',
)

const slimeManifest = JSON.parse(
  await readFile('public' + SLIME_CITY_MANIFEST, 'utf8'),
)
assert.equal(slimeManifest.id, '/slime-city')
assert.equal(slimeManifest.start_url, '/play/slime-city')
assert.equal(slimeManifest.scope, '/play/slime-city')
assert.equal(slimeManifest.display, 'standalone')
assert.deepEqual(
  slimeManifest.icons.map((icon: { sizes: string }) => icon.sizes),
  ['192x192', '512x512'],
)
for (const icon of slimeManifest.icons) {
  assert.equal(icon.type, 'image/png')
  assert.match(icon.src, /\\/slime-city\\/link-preview\\.webp$/)
}
await readFile('public/slime-city/link-preview.webp')
for (const path of ['/play/slime-city', '/play/slime-city-pvp', '/play/slime-city/']) {
  assert.equal(isSlimeCityInstallRoute(path), true)
}
for (const path of ['/', '/admin/slime-city', '/play/chessweeper', '/play/slime-city-other']) {
  assert.equal(isSlimeCityInstallRoute(path), false)
}
const shell = await readFile('app.vue', 'utf8')
assert.match(shell, /<VitePwaManifest v-if="!slimeCityInstallRoute"/)
assert.match(shell, /rel: 'manifest', href: SLIME_CITY_MANIFEST/)
console.log('Slime City install identity contract verified.')
