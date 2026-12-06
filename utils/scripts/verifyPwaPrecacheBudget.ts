// /utils/scripts/verifyPwaPrecacheBudget.ts
//
// Kind Robots is installable, not a full offline app. Pages are SSR/API-driven,
// so precaching every built JS chunk buys no offline refresh while forcing every
// install/update to download the whole feature graph. Keep Workbox limited to
// stable install chrome unless the product explicitly adopts an offline mode.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  isSlimeCityAppLaunch,
  isSlimeCityInstallRoute,
  isSlimeCityNotificationLink,
  slimeCityLoginTarget,
  SLIME_CITY_APP_LAUNCH,
  SLIME_CITY_MANIFEST,
  SLIME_CITY_TOUCH_ICON,
} from '../slimeCity/installIdentity'

const config = await readFile('nuxt.config.ts', 'utf8')
const workbox =
  config.match(/workbox:\s*\{([\s\S]*?)\n\s*\},\n\s*\},/m)?.[1] ?? ''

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
assert.equal(slimeManifest.start_url, SLIME_CITY_APP_LAUNCH)
assert.equal(slimeManifest.scope, '/play/slime-city')
assert.equal(slimeManifest.display, 'standalone')
assert.deepEqual(
  slimeManifest.icons.map(
    (icon: { sizes: string; purpose: string }) =>
      `${icon.sizes}:${icon.purpose}`,
  ),
  ['192x192:any', '512x512:any', '512x512:maskable'],
)
function pngSize(bytes: Buffer): string {
  assert.equal(bytes.subarray(1, 4).toString('ascii'), 'PNG')
  return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`
}
for (const icon of slimeManifest.icons) {
  assert.equal(icon.type, 'image/png')
  assert.ok(icon.src.startsWith('/slime-city/icons/'))
  assert.equal(pngSize(await readFile('public' + icon.src)), icon.sizes)
}
assert.equal(
  pngSize(await readFile('public' + SLIME_CITY_TOUCH_ICON)),
  '180x180',
)
for (const path of [
  '/play/slime-city',
  '/play/slime-city-pvp',
  '/play/slime-city/',
]) {
  assert.equal(isSlimeCityInstallRoute(path), true)
}
for (const path of [
  '/',
  '/admin/slime-city',
  '/play/chessweeper',
  '/play/slime-city-other',
]) {
  assert.equal(isSlimeCityInstallRoute(path), false)
}
const shell = await readFile('app.vue', 'utf8')
assert.match(shell, /<VitePwaManifest v-if="!slimeCityInstallRoute"/)
assert.match(shell, /rel: 'manifest', href: SLIME_CITY_MANIFEST/)
console.log('Slime City install identity contract verified.')

assert.equal(isSlimeCityAppLaunch('/play/slime-city', 'slime-city'), true)
assert.equal(isSlimeCityAppLaunch('/play/slime-city', undefined), false)
assert.equal(isSlimeCityAppLaunch('/admin/slime-city', 'slime-city'), false)
assert.equal(isSlimeCityNotificationLink('/play/slime-city-pvp?duel=123'), true)
assert.equal(isSlimeCityNotificationLink('/admin/slime-city'), false)
assert.equal(
  isSlimeCityNotificationLink('//evil.example/play/slime-city'),
  false,
)
const login = new URL(
  slimeCityLoginTarget('/play/slime-city-pvp?duel=abc#board'),
  'https://kindrobots.invalid',
)
assert.equal(login.pathname, '/login')
assert.equal(
  login.searchParams.get('returnTo'),
  '/play/slime-city-pvp?duel=abc&app=slime-city#board',
)
assert.equal(
  new URL(
    slimeCityLoginTarget('//evil.example'),
    'https://kindrobots.invalid',
  ).searchParams.get('returnTo'),
  SLIME_CITY_APP_LAUNCH,
)
assert.match(shell, /:slime-city-standalone="slimeCityStandalone"/)
assert.match(shell, /handOpen.value && !slimeCityStandalone.value/)
const header = await readFile(
  'components/navigation/workspace-header.vue',
  'utf8',
)
assert.match(header, /v-if="gameShortcuts.length && !slimeCityStandalone"/)
assert.match(header, /id="kr-header-page-bar"/)
assert.match(header, /<account-hub/)
const account = await readFile('components/navigation/account-hub.vue', 'utf8')
assert.match(account, /slimeCityLoginTarget\(route.fullPath\)/)
assert.match(account, /isSlimeCityNotificationLink\(item.linkPath\)/)
console.log('Slime City focused launch and account return contract verified.')
